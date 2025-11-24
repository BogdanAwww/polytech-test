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

