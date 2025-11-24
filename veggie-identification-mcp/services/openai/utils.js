import { openai, MODEL } from "./client.js";

/**
 * Utility functions for OpenAI service
 */

/**
 * Generic helper to make OpenAI API calls with structured output
 * Note: OpenAI calls are automatically traced by wrapOpenAI
 * @param {Array} messages - Array of message objects
 * @param {Object} jsonSchema - JSON schema for structured output
 * @param {string} schemaName - Name of the schema
 * @returns {Promise<Object>} - Parsed response content
 */
export async function callOpenAI(messages, jsonSchema, schemaName) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: schemaName,
        strict: false,
        schema: jsonSchema,
      },
    },
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error(`No content in OpenAI response for ${schemaName}`);
  }

  const parsedData = JSON.parse(content);
  return parsedData;
}

/**
 * Process items in batches with a concurrency limit
 * @param {Array} items - Array of items to process
 * @param {Function} processor - Async function to process each item
 * @param {number} concurrency - Maximum number of concurrent operations
 * @returns {Promise<Array>} - Array of processed results in the same order
 */
export async function processInBatches(items, processor, concurrency) {
  const results = [];

  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(processor));
    results.push(...batchResults);
  }

  return results;
}

/**
 * Format dish text for display/analysis
 * @param {Object} dish - Dish object
 * @param {string} [ingredients] - Optional ingredients to use instead of description
 * @returns {string} - Formatted dish text
 */
export function formatDishText(dish, ingredients = null) {
  if (ingredients) {
    return `${dish.name} - ${ingredients}`;
  }
  if (dish.description) {
    return `${dish.name} - ${dish.description}`;
  }
  return dish.name;
}

