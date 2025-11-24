# Menu Parser MCP Server

A Model Context Protocol (MCP) HTTP server that parses unstructured menu text into structured JSON using OpenAI's structured outputs.

## Overview

This MCP server provides a tool to transform unstructured menu text (dishes with prices and descriptions) into a structured array of JSON objects. The server uses HTTP with Server-Sent Events (SSE) transport.

## Features

- **parse_menu**: Parses unstructured menu text into structured JSON array using OpenAI API with structured outputs
- **HTTP/SSE Transport**: Accessible via HTTP endpoints instead of stdio

## Installation

```bash
npm install
```

## Configuration

### Option 1: Using .env file (Recommended)

Create a `.env` file in the project root:

```bash
# .env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3000
HOST=127.0.0.1

# Optional: LangSmith logging
LANGSMITH_API_KEY=your_langsmith_api_key_here
LANGSMITH_API_URL=https://api.smith.langchain.com
LANGSMITH_PROJECT=veggie-identification-mcp
```

The server will automatically load environment variables from the `.env` file.

**Note:** LangSmith logging is optional. If `LANGSMITH_API_KEY` is not set, the server will work normally without logging.

### Option 2: Environment Variables

Set your OpenAI API key as an environment variable:

```bash
export OPENAI_API_KEY=your_api_key_here
```

You can also set the server port and host:

```bash
export PORT=3000
export HOST=127.0.0.1
```

## Usage

### Running the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will start on `http://127.0.0.1:3000` by default.

### HTTP Endpoints

- **POST `/mcp`** - Main MCP endpoint for all MCP requests (uses Streamable HTTP transport)
- **GET `/health`** - Health check endpoint

### Testing

**Option 1: Using the test script (Recommended)**

Run the automated test script:

```bash
npm test
```

Or directly:
```bash
node test.js
```

The script will:
1. Test listing available tools via `/mcp` endpoint
2. Test the parse_menu tool with sample data
3. Check the health endpoint

**Option 2: Using curl**

**1. List available tools:**

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

**2. Call the parse_menu tool:**

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"parse_menu","arguments":{"menu_text":"Pasta Carbonara - $18.99\nCaesar Salad - $12.50"}}}'
```

**3. Health check:**

```bash
curl http://localhost:3000/health
```

### MCP Client Configuration

For MCP clients that support Streamable HTTP transport, configure:

```json
{
  "mcpServers": {
    "menu-parser": {
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

## Available Tools

### parse_menu

Parses unstructured menu text into a structured JSON array of **vegetarian dishes only**. The server filters out non-vegetarian dishes based on keywords in dish names and descriptions.

**Parameters:**
- `menu_text` (string, required): Raw text containing menu items (dishes with prices and optional descriptions)

**Returns:**
- Array of JSON objects containing only vegetarian dishes with the following structure:
  ```json
  [
    {
      "name": "DISH_NAME",
      "description": "ONLY IF PRESENT",
      "price": "PRICE OF DISH"
    }
  ]
  ```

**Example:**

Input:
```
Pasta Carbonara - Classic Italian pasta with bacon, eggs, and parmesan - $18.99
Caesar Salad - Fresh romaine lettuce with caesar dressing - $12.50
Grilled Salmon - Fresh Atlantic salmon with lemon butter - $24.99
Vegetable Stir Fry - Mixed vegetables with tofu and soy sauce - $16.99
Beef Steak - 12oz prime cut with roasted vegetables - $32.50
Quinoa Bowl - Quinoa with chickpeas, vegetables, and tahini - $14.99
```

Output (only vegetarian dishes):
```json
[
  {
    "name": "Caesar Salad",
    "description": "Fresh romaine lettuce with caesar dressing",
    "price": "$12.50"
  },
  {
    "name": "Vegetable Stir Fry",
    "description": "Mixed vegetables with tofu and soy sauce",
    "price": "$16.99"
  },
  {
    "name": "Quinoa Bowl",
    "description": "Quinoa with chickpeas, vegetables, and tahini",
    "price": "$14.99"
  }
]
```

**Note:** Dishes containing meat, fish, or other non-vegetarian ingredients (like "Pasta Carbonara" with bacon, "Grilled Salmon", "Beef Steak") are automatically filtered out.

## License

MIT
