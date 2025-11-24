import { traceable } from "langsmith/traceable";
import { callOpenAI } from "./utils.js";
import { formatDishText } from "./utils.js";
import { processInBatches } from "./utils.js";
import { MAX_CONCURRENT_REQUESTS } from "./client.js";
import { DISH_CLASSIFICATION_SCHEMA } from "./schemas.js";
import { getDishIngredients } from "./ingredients.js";
import { vectorIndex } from "../vector/index.js";

/**
 * Classify a single dish as vegetarian or not using LLM
 * @param {Object} dish - Dish object with name, description, and price
 * @param {string} [ingredients] - Optional ingredients description from previous LLM call
 * @param {Object} [vectorHint] - Optional vector search hint from vector index
 * @returns {Promise<Object>} - Classification result with label and reason
 */
const classifySingleDish = traceable(
  async function classifySingleDish(dish, ingredients = null, vectorHint = null) {
    const dishText = formatDishText(dish, ingredients);

    // Build context from vector search if available (only if no confident match was found)
    let vectorContext = "";
    if (vectorHint && vectorHint.label && vectorHint.similarDish) {
      vectorContext = `\n\nVector Index Context:\nSimilar ${vectorHint.label === "VEG" ? "vegetarian" : "non-vegetarian"} dish found: ${vectorHint.similarDish} (${(vectorHint.confidence * 100).toFixed(1)}% similarity)`;
    }

    const messages = [
      {
        role: "user",
        content: `Classify the dish below as "VEG", "NON_VEG", or "UNKNOWN".

Rules:
- VEG: Contains only vegetarian ingredients (dairy and eggs allowed).
- NON_VEG: Contains meat, poultry, fish, seafood, or any ingredient derived from them.
- UNKNOWN: The description is missing, ambiguous, or could reasonably be either veg or non-veg.
${vectorContext}

Output format:
{
  "label": "VEG | NON_VEG | UNKNOWN",
  "reason": "short explanation"
}

Dish: ${dishText}`,
      },
    ];

    return await callOpenAI(messages, DISH_CLASSIFICATION_SCHEMA, "dish_classification");
  },
  {
    name: "classifySingleDish",
    project_name: process.env.LANGSMITH_PROJECT || "veggie-identification-mcp",
  }
);

/**
 * Process a single dish through the classification pipeline
 * @param {Object} dish - Dish object with name, description, and price
 * @returns {Promise<Object>} - Dish with classification
 */
const processDishClassification = traceable(
  async function processDishClassification(dish) {
    // Step 0: Get vector index hint first (searches for 1 closest item with similarity > 0.85)
    const dishText = formatDishText(dish);
    const vectorHint = await traceable(
      async (text) => vectorIndex.getClassificationHint(text),
      {
        name: "vectorIndex.getClassificationHint",
        project_name: process.env.LANGSMITH_PROJECT || "veggie-identification-mcp",
      }
    )(dishText);

    // If vector index found a confident match (>0.85), use it directly and skip LLM
    if (vectorHint.label && vectorHint.confidence > 0.85) {
      // For NON_VEG dishes, we still want to filter them out, so return early
      if (vectorHint.label === "NON_VEG") {
        return {
          ...dish,
          classification: {
            label: "NON_VEG",
            reason: `Vector index match: ${vectorHint.reason}`,
          },
        };
      }
      // For VEG dishes, return the classification
      return {
        ...dish,
        classification: {
          label: vectorHint.label,
          reason: `Vector index match: ${vectorHint.reason}`,
        },
      };
    }

    // If no confident vector match, continue with normal LLM classification flow
    // If dish has a description, skip ingredients check and classify directly
    if (dish.description) {
      const classification = await classifySingleDish(dish, null, vectorHint);
      return {
        ...dish,
        classification: {
          label: classification.label,
          reason: classification.reason,
        },
      };
    }

    // Step 1: Check if dish is known and get ingredients (only if no description)
    const ingredientsInfo = await getDishIngredients(dish);

    // If dish is unknown and has no description, mark as UNKNOWN
    if (ingredientsInfo.isUnknown) {
      return {
        ...dish,
        classification: {
          label: "UNKNOWN",
          reason: "Dish name is not recognized and no description is provided",
        },
      };
    }

    // Step 2: Classify dish using ingredients (if available)
    const ingredients =
      ingredientsInfo.isKnown && ingredientsInfo.ingredients
        ? ingredientsInfo.ingredients
        : null;

    const classification = await classifySingleDish(dish, ingredients, vectorHint);

    return {
      ...dish,
      classification: {
        label: classification.label,
        reason: classification.reason,
      },
    };
  },
  {
    name: "processDishClassification",
    project_name: process.env.LANGSMITH_PROJECT || "veggie-identification-mcp",
  }
);

/**
 * Classify dishes as vegetarian or not using LLM (one query per dish)
 * First checks if dish is known and gets ingredients, then classifies
 * Processes dishes in parallel batches (max 5 concurrent requests)
 * @param {Array} dishes - Array of dish objects with name, description, and price
 * @returns {Promise<Array>} - Array of dishes with classification, includes VEG and UNKNOWN dishes
 */
export async function classifyVeggieDishes(dishes) {
  if (!dishes || dishes.length === 0) {
    return [];
  }

  // Process dishes in batches with concurrency limit
  const classifiedDishes = await processInBatches(
    dishes,
    processDishClassification,
    MAX_CONCURRENT_REQUESTS
  );

  // Filter to keep VEG and UNKNOWN dishes (exclude NON_VEG)
  return classifiedDishes.filter(
    (dish) =>
      dish.classification.label === "VEG" ||
      dish.classification.label === "UNKNOWN"
  );
}

