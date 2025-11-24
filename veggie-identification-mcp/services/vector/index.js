import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { traceable } from "langsmith/traceable";
import { getEmbedding, getEmbeddings } from "./embeddings.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Calculate cosine similarity between two vectors
 * @param {Array<number>} vecA - First vector
 * @param {Array<number>} vecB - Second vector
 * @returns {number} - Cosine similarity (0-1)
 */
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) {
    return 0;
  }

  return dotProduct / denominator;
}

/**
 * Vector Index for dish classification
 * Stores embeddings of known vegetarian and non-vegetarian dishes
 */
class VectorIndex {
  constructor() {
    this.vegetarianDishes = []; // Array of {text: string, embedding: Array<number>}
    this.nonVegetarianDishes = []; // Array of {text: string, embedding: Array<number>}
    this.initialized = false;
  }

  /**
   * Initialize the vector index with known dishes
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) {
      return;
    }

    console.log("[Vector Index] Initializing with known dishes...");

    // Load known dishes from JSON file
    const dataPath = join(__dirname, "../../data/knownDishes.json");
    const knownDishes = JSON.parse(readFileSync(dataPath, "utf-8"));

    // Generate embeddings for vegetarian dishes
    const vegTexts = knownDishes.vegetarian;
    const vegEmbeddings = await getEmbeddings(vegTexts);
    this.vegetarianDishes = vegTexts.map((text, index) => ({
      text,
      embedding: vegEmbeddings[index],
    }));

    // Generate embeddings for non-vegetarian dishes
    const nonVegTexts = knownDishes.non_vegetarian;
    const nonVegEmbeddings = await getEmbeddings(nonVegTexts);
    this.nonVegetarianDishes = nonVegTexts.map((text, index) => ({
      text,
      embedding: nonVegEmbeddings[index],
    }));

    this.initialized = true;
    console.log(
      `[Vector Index] Initialized with ${this.vegetarianDishes.length} vegetarian and ${this.nonVegetarianDishes.length} non-vegetarian dishes`
    );
  }

  /**
   * Search for similar dishes in the vector index
   * @param {string} dishText - Dish text to search for
   * @param {number} topK - Number of similar dishes to return (default: 3)
   * @param {number} minSimilarity - Minimum similarity threshold (default: 0.7)
   * @returns {Promise<Object>} - Object with vegetarian and non-vegetarian matches
   */
  async search(dishText, topK = 3, minSimilarity = 0.7) {
    if (!this.initialized) {
      await this.initialize();
    }

    // Generate embedding for the query dish
    const queryEmbedding = await getEmbedding(dishText);

    // Search in vegetarian dishes
    const vegMatches = this.vegetarianDishes
      .map((dish) => ({
        text: dish.text,
        similarity: cosineSimilarity(queryEmbedding, dish.embedding),
      }))
      .filter((match) => match.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    // Search in non-vegetarian dishes
    const nonVegMatches = this.nonVegetarianDishes
      .map((dish) => ({
        text: dish.text,
        similarity: cosineSimilarity(queryEmbedding, dish.embedding),
      }))
      .filter((match) => match.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    return {
      vegetarian: vegMatches,
      nonVegetarian: nonVegMatches,
    };
  }

  /**
   * Get classification hint based on vector similarity
   * Searches for 1 closest item with minimum similarity of 0.85
   * @param {string} dishText - Dish text to classify
   * @returns {Promise<Object>} - Classification hint with label and confidence (label is null if no match > 0.85)
   */
  async getClassificationHint(dishText) {
    const matches = await this.search(dishText, 1, 0.85);

    const bestVegMatch = matches.vegetarian[0];
    const bestNonVegMatch = matches.nonVegetarian[0];

    // If no matches found above threshold, return null label to indicate no confident match
    if (!bestVegMatch && !bestNonVegMatch) {
      return {
        label: null,
        confidence: 0,
        reason: "No similar dishes found in vector index (similarity < 0.85)",
      };
    }

    // Compare best matches - return the one with higher similarity
    if (bestVegMatch && (!bestNonVegMatch || bestVegMatch.similarity > bestNonVegMatch.similarity)) {
      return {
        label: "VEG",
        confidence: bestVegMatch.similarity,
        reason: `Similar to vegetarian dish: ${bestVegMatch.text} (${(bestVegMatch.similarity * 100).toFixed(1)}% similarity)`,
        similarDish: bestVegMatch.text,
      };
    } else if (bestNonVegMatch) {
      return {
        label: "NON_VEG",
        confidence: bestNonVegMatch.similarity,
        reason: `Similar to non-vegetarian dish: ${bestNonVegMatch.text} (${(bestNonVegMatch.similarity * 100).toFixed(1)}% similarity)`,
        similarDish: bestNonVegMatch.text,
      };
    }

    return {
      label: null,
      confidence: 0,
      reason: "Unable to determine classification",
    };
  }

  /**
   * Add or update a dish in the vector index
   * @param {string} dishName - Name of the dish
   * @param {boolean} isVegetarian - True if vegetarian, false if non-vegetarian
   * @returns {Promise<Object>} - Result with success status and message
   */
  async addDish(dishName, isVegetarian) {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!dishName || typeof dishName !== "string" || dishName.trim() === "") {
      throw new Error("Dish name is required and must be a non-empty string");
    }

    const dishText = dishName.trim();

    // Check if dish already exists and remove it from both arrays
    this.vegetarianDishes = this.vegetarianDishes.filter(
      (dish) => dish.text !== dishText
    );
    this.nonVegetarianDishes = this.nonVegetarianDishes.filter(
      (dish) => dish.text !== dishText
    );

    // Generate embedding for the new dish
    const embedding = await getEmbedding(dishText);

    // Add to appropriate array
    const dishEntry = {
      text: dishText,
      embedding: embedding,
    };

    if (isVegetarian) {
      this.vegetarianDishes.push(dishEntry);
      console.log(`[Vector Index] Added/updated vegetarian dish: ${dishText}`);
    } else {
      this.nonVegetarianDishes.push(dishEntry);
      console.log(`[Vector Index] Added/updated non-vegetarian dish: ${dishText}`);
    }

    return {
      success: true,
      message: `Dish "${dishText}" has been ${isVegetarian ? "added to vegetarian" : "added to non-vegetarian"} index`,
      dish: {
        name: dishText,
        vegetarian: isVegetarian,
      },
      counts: {
        vegetarian: this.vegetarianDishes.length,
        nonVegetarian: this.nonVegetarianDishes.length,
      },
    };
  }
}

// Export singleton instance
export const vectorIndex = new VectorIndex();

