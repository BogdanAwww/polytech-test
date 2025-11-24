/**
 * MCP Client Service
 * Handles communication with the MCP server
 */

const DEFAULT_MCP_URL = process.env.MCP_SERVER_URL || "http://127.0.0.1:3000/mcp";

/**
 * Call MCP server tool
 * @param {string} toolName - Name of the tool to call
 * @param {Object} args - Tool arguments
 * @param {string} [mcpUrl] - MCP server URL (optional, uses env var or default)
 * @returns {Promise<Object>} - Tool result
 */
export async function callMcpTool(toolName, args, mcpUrl = DEFAULT_MCP_URL) {
  const requestBody = {
    jsonrpc: "2.0",
    id: Date.now(),
    method: "tools/call",
    params: {
      name: toolName,
      arguments: args,
    },
  };

  const response = await fetch(mcpUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`MCP server returned status ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(`MCP error: ${data.error.message || JSON.stringify(data.error)}`);
  }

  // Extract structured content if available, otherwise use text content
  if (data.result?.structuredContent) {
    return data.result.structuredContent;
  }

  if (data.result?.content?.[0]?.text) {
    try {
      return JSON.parse(data.result.content[0].text);
    } catch {
      return { text: data.result.content[0].text };
    }
  }

  return data.result;
}

/**
 * Call parse_menu tool on MCP server with parsed dishes
 * @param {Array} dishes - Array of parsed dish objects
 * @returns {Promise<Object>} - Result with vegetarian_items, unknown, and total_sum
 */
export async function parseMenuWithMcp(dishes) {
  // Pass pre-parsed dishes directly to MCP server (avoids double parsing)
  console.log("dishes", dishes);
  const result = await callMcpTool("parse_menu", {
    dishes: dishes,
  });

  return result;
}

