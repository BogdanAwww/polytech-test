import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

/**
 * Keywords utility for loading and filtering vegetarian dishes
 */

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load keywords from JSON file
const keywordsPath = join(__dirname, "..", "keywords.json");
const keywords = JSON.parse(readFileSync(keywordsPath, "utf-8"));
const veggieKeywords = keywords.veggieKeywords.map((kw) => kw.toLowerCase());
const nonVeggieKeywords = keywords.nonVeggieKeywords.map((kw) => kw.toLowerCase());

/**
 * Check if a dish is vegetarian based on keywords
 * @param {string} name - Dish name
 * @param {string} [description] - Optional dish description
 * @returns {boolean} - True if dish is vegetarian, false otherwise
 */
export function isVeggieDish(name, description = "") {
  const nameLower = name.toLowerCase();
  const descLower = (description || "").toLowerCase();

  // First check: if it contains non-veggie keywords, it's definitely not veggie
  for (const keyword of nonVeggieKeywords) {
    if (nameLower.includes(keyword) || descLower.includes(keyword)) {
      return false;
    }
  }

  // If no non-veggie keywords found, keep the dish (includes veggie dishes and dishes with no keywords)
  return true;
}

/**
 * Filter dishes to keep only vegetarian ones
 * @param {Array} dishes - Array of dish objects with name, description, and price
 * @returns {Array} - Filtered array containing only vegetarian dishes
 */
export function filterVeggieDishes(dishes) {
  return dishes.filter((dish) => {
    return isVeggieDish(dish.name, dish.description);
  });
}

