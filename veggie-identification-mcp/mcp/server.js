import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { parseMenuTool } from "./tools/parseMenuTool.js";

/**
 * MCP Server setup and configuration
 */

export function createMcpServer() {
  const server = new McpServer({
    name: "veggie-identification-mcp",
    version: "1.0.0",
  });

  // Register tools
  server.registerTool(
    parseMenuTool.name,
    parseMenuTool.config,
    parseMenuTool.handler
  );

  return server;
}

