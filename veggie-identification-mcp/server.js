#!/usr/bin/env node

import "dotenv/config";
import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "./mcp/server.js";
import { vectorIndex } from "./services/vector/index.js";

/**
 * HTTP MCP Server for Menu Parsing
 * Main Express server setup
 */

// Initialize vector index on startup
vectorIndex.initialize().catch((error) => {
  console.error("[Server] Failed to initialize vector index:", error);
});

// Create MCP server
const mcpServer = createMcpServer();

// Set up Express
const app = express();
app.use(express.json());

// MCP endpoint
app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => {
    transport.close();
  });

  await mcpServer.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

// Review endpoint - Add or update dish in vector index
app.post("/review", async (req, res) => {
  try {
    const { name, vegetarian } = req.body;

    // Validate input
    if (!name || typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({
        error: "Invalid input",
        message: "Field 'name' is required and must be a non-empty string",
      });
    }

    if (typeof vegetarian !== "boolean") {
      return res.status(400).json({
        error: "Invalid input",
        message: "Field 'vegetarian' is required and must be a boolean (true or false)",
      });
    }

    // Add/update dish in vector index
    const result = await vectorIndex.addDish(name, vegetarian);

    res.json(result);
  } catch (error) {
    console.error("[Review Error]", error);
    res.status(500).json({
      error: "Failed to update vector index",
      message: error.message,
    });
  }
});

// Error handling
process.on("unhandledRejection", (error) => {
  console.error("[Unhandled Rejection]", error);
});

process.on("uncaughtException", (error) => {
  console.error("[Uncaught Exception]", error);
  process.exit(1);
});

process.on("SIGINT", async () => {
  await mcpServer.close();
  process.exit(0);
});

// Start server
const port = parseInt(process.env.PORT || "3000");
const host = process.env.HOST || "0.0.0.0";

app
  .listen(port, host, () => {
    console.log(`MCP Server running on http://${host}:${port}/mcp`);
  })
  .on("error", (error) => {
    console.error("Server error:", error);
    process.exit(1);
  });
