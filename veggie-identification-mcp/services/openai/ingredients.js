import { traceable } from "langsmith/traceable";
import { callOpenAI } from "./utils.js";
import { formatDishText } from "./utils.js";
import { DISH_INGREDIENTS_SCHEMA } from "./schemas.js";

/**
 * Check if LLM knows the dish and get its ingredients
 * @param {Object} dish - Dish object with name, description, and price
 * @returns {Promise<Object>} - Result with isKnown flag and ingredients/description
 */
export const getDishIngredients = traceable(
  async function getDishIngredients(dish) {
    const dishText = formatDishText(dish);

    const messages = [
      {
        role: "user",
        content: `Analyze the dish below. If you know this dish (without hallucinations), describe its typical ingredients. If you don't know this dish name and there is NO description provided, respond with UNKNOWN.

Output format:
{
  "isKnown": true | false,
  "ingredients": "description of typical ingredients" | null,
  "isUnknown": true | false
}

Rules:
- isKnown: true only if you are certain about this dish and its typical ingredients
- ingredients: Describe the typical ingredients if dish is known, null otherwise
- isUnknown: true if dish name is not recognized AND no description is provided

Dish: ${dishText}`,
      },
    ];

    return await callOpenAI(messages, DISH_INGREDIENTS_SCHEMA, "dish_ingredients");
  },
  {
    name: "getDishIngredients",
    project_name: process.env.LANGSMITH_PROJECT || "veggie-identification-mcp",
  }
);

