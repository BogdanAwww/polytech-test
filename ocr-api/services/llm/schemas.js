/**
 * JSON schemas for OpenAI structured outputs
 */

export const DISH_SCHEMA = {
  type: "object",
  properties: {
    name: {
      type: "string",
      description: "Name of the dish",
    },
    description: {
      type: "string",
      description: "Description of the dish (only include if present in original text, otherwise omit)",
    },
    price: {
      type: "string",
      description: "Price of the dish (only include if present in original text, otherwise omit or use empty string)",
    },
  },
  required: ["name"],
  additionalProperties: false,
};

export const MENU_ITEMS_SCHEMA = {
  type: "object",
  properties: {
    dishes: {
      type: "array",
      items: DISH_SCHEMA,
    },
  },
  required: ["dishes"],
  additionalProperties: false,
};

