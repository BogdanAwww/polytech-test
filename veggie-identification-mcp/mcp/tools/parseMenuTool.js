import * as z from "zod";
import { classifyVeggieDishes } from "../../services/openai/index.js";
import { filterVeggieDishes } from "../../utils/keywords.js";

/**
 * Filter and Classify Menu Tool for MCP Server
 * Filters and classifies pre-parsed dishes to return vegetarian and unknown dishes
 */

export const parseMenuTool = {
  name: "parse_menu",
  config: {
    title: "Filter and Classify Menu",
    description: "Filters and classifies pre-parsed dishes array, returning vegetarian and unknown dishes grouped by classification, with total sum of vegetarian items. Prices are parsed as numbers (missing prices treated as 0).",
    inputSchema: z.object({
      dishes: z.array(
        z.object({
          name: z.string(),
          description: z.string().optional(),
          price: z.string().optional(),
        })
      ).describe("Pre-parsed array of dishes (required)"),
    }),
    outputSchema: {
      vegetarian_items: z.array(
        z.object({
          name: z.string(),
          price: z.number(),
        })
      ),
      unknown: z.array(
        z.object({
          name: z.string(),
          price: z.number(),
        })
      ),
      total_sum: z.number(),
    },
  },
  handler: async ({ dishes }) => {
    try {
      if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
        throw new Error("dishes array is required and must not be empty");
      }

      // Step 1: Normalize pre-parsed dishes (from ocr-api)
      console.log(`[Filter Menu] Processing ${dishes.length} pre-parsed dishes from ocr-api`);
      const allDishes = dishes.map((dish) => ({
        name: dish.name || "",
        description: dish.description || "",
        price: dish.price || "",
      }));

      // Step 2: Filter using keywords to get potential veggie dishes
      const potentialVeggieDishes = filterVeggieDishes(allDishes);

      // Step 3: Classify dishes using LLM (returns VEG and UNKNOWN dishes)
      const classifiedDishes = await classifyVeggieDishes(potentialVeggieDishes);

      /**
       * Parse price string to number
       * Handles formats like "$18.99", "18.99", "$18", etc.
       * Returns 0 if price is missing or invalid
       */
      function parsePrice(priceString) {
        if (!priceString || priceString === "") {
          return 0;
        }
        // Remove currency symbols and whitespace, then parse
        const cleaned = priceString.replace(/[$€£¥,\s]/g, "");
        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? 0 : parsed;
      }

      // Group dishes by classification and format output
      const vegetarianItems = [];
      const unknownItems = [];
      let totalSum = 0;

      classifiedDishes.forEach((dish) => {
        const price = parsePrice(dish.price);
        const item = {
          name: dish.name,
          price: price,
        };

        if (dish.classification.label === "VEG") {
          vegetarianItems.push(item);
          totalSum += price;
        } else if (dish.classification.label === "UNKNOWN") {
          unknownItems.push(item);
        }
      });

      const result = {
        vegetarian_items: vegetarianItems,
        unknown: unknownItems,
        total_sum: totalSum,
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
        structuredContent: result,
      };
    } catch (error) {
      console.error("[Filter Menu Error]", error);
      throw new Error(`Error filtering menu: ${error.message}`);
    }
  },
};

