import OpenAI from "openai";
import { wrapOpenAI } from "langsmith/wrappers/openai";

/**
 * OpenAI client initialization with LangSmith tracing
 * 
 * LangSmith logging is enabled automatically if LANGSMITH_API_KEY is set.
 * Set these environment variables to enable:
 * - LANGSMITH_API_KEY: Your LangSmith API key
 * - LANGSMITH_PROJECT: Project name (optional, defaults to "veggie-identification-mcp")
 */

if (!process.env.OPENAI_API_KEY) {
  console.error("Error: OPENAI_API_KEY environment variable is not set");
  process.exit(1);
}

export const openai = wrapOpenAI(
  new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  })
);

export const MODEL = "gpt-4o-2024-08-06";
export const MAX_CONCURRENT_REQUESTS = 5;

