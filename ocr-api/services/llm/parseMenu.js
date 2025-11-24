import { callOpenAI } from "./utils.js";
import { MENU_ITEMS_SCHEMA } from "./schemas.js";

/**
 * Parse unstructured menu text into structured JSON using OpenAI
 * @param {string} menuText - Raw menu text to parse
 * @returns {Promise<Array>} - Array of parsed dishes
 */
export async function parseMenu(menuText) {
  if (!menuText) {
    throw new Error("menu_text parameter is required");
  }

  const messages = [
    {
      role: "system",
      content:
        "You are a menu parser. Extract dish information from unstructured menu text. Return an array of dishes with name, description (only if present in the original text), and price (only if present in the original text, otherwise omit or use empty string).",
    },
    {
      role: "user",
      content: `Parse the following menu text into structured JSON:\n\n${menuText}`,
    },
  ];

  const parsedData = await callOpenAI(messages, MENU_ITEMS_SCHEMA, "menu_items");
  const dishes = parsedData?.dishes || [];

  // Ensure all dishes have a price field (empty string if missing)
  return dishes.map((dish) => ({
    ...dish,
    price: dish.price || "",
  }));
}

