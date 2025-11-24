/**
 * JSON schemas for OpenAI structured outputs
 */

export const DISH_INGREDIENTS_SCHEMA = {
  type: "object",
  properties: {
    isKnown: {
      type: "boolean",
      description: "True if the dish is known and ingredients can be determined",
    },
    ingredients: {
      type: ["string", "null"],
      description: "Description of typical ingredients if dish is known, null otherwise",
    },
    isUnknown: {
      type: "boolean",
      description: "True if dish name is not recognized and no description is provided",
    },
  },
  required: ["isKnown", "ingredients", "isUnknown"],
  additionalProperties: false,
};

export const DISH_CLASSIFICATION_SCHEMA = {
  type: "object",
  properties: {
    label: {
      type: "string",
      enum: ["VEG", "NON_VEG", "UNKNOWN"],
      description: "Classification label",
    },
    reason: {
      type: "string",
      description: "Short explanation for the classification",
    },
  },
  required: ["label", "reason"],
  additionalProperties: false,
};

