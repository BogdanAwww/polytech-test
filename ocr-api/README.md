# Menu Processing API

HTTP API for extracting text from menu images using Tesseract OCR and parsing them into structured JSON using OpenAI LLM with LangSmith tracing.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file with required environment variables:
```env
OPENAI_API_KEY=your_openai_api_key_here
MCP_SERVER_URL=http://127.0.0.1:3000/mcp  # Optional, defaults to http://127.0.0.1:3000/mcp
LANGSMITH_API_KEY=your_langsmith_api_key_here  # Optional, for tracing
LANGSMITH_PROJECT=ocr-api  # Optional, defaults to "ocr-api"
```

**Note:** Make sure the MCP server (veggie-identification-mcp) is running before using this API.

3. Start the server:
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

The server will start on `http://127.0.0.1:3001` by default.

## API Endpoints

### POST /process-menu

Extracts text from uploaded menu images (1-5 images) using OCR, parses them into structured JSON using LLM, and filters vegetarian dishes via MCP server.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: Form field `images` containing 1-5 image files

**Response:**
```json
{
  "vegetarian_items": [
    {
      "name": "Greek Salad",
      "price": 7.5
    },
    {
      "name": "Veggie Burger",
      "price": 9.0
    }
  ],
  "unknown": [
    {
      "name": "Ogaboga",
      "price": 8
    }
  ],
  "total_sum": 16.5
}
```

**Processing Flow:**
1. **OCR**: Extracts text from all images (processed in parallel) using Tesseract
2. **LLM Parsing**: Parses the text from each image into structured dish objects
3. **Combine**: Merges all dishes from all images into a single array
4. **MCP Filtering**: Calls the MCP server to filter and classify all dishes (vegetarian/unknown)
5. **Response**: Returns grouped dishes with total sum of vegetarian items

**Example using curl (single image):**
```bash
curl -X POST http://127.0.0.1:3001/process-menu \
  -F "images=@/path/to/menu.jpg"
```

**Example using curl (multiple images):**
```bash
curl -X POST http://127.0.0.1:3001/process-menu \
  -F "images=@/path/to/menu1.jpg" \
  -F "images=@/path/to/menu2.jpg" \
  -F "images=@/path/to/menu3.jpg"
```

**Example using JavaScript (fetch):**
```javascript
const formData = new FormData();
// Add 1-5 images
for (let i = 0; i < fileInput.files.length && i < 5; i++) {
  formData.append('images', fileInput.files[i]);
}

const response = await fetch('http://127.0.0.1:3001/process-menu', {
  method: 'POST',
  body: formData
});

const data = await response.json();
console.log(data.vegetarian_items); // Array of vegetarian dishes
console.log(data.unknown); // Array of unknown dishes
console.log(data.total_sum); // Total sum of vegetarian items
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

## Configuration

Environment variables:
- `PORT` - Server port (default: 3001)
- `HOST` - Server host (default: 127.0.0.1)
- `OPENAI_API_KEY` - **Required** - OpenAI API key for LLM parsing
- `MCP_SERVER_URL` - Optional - MCP server URL (default: http://127.0.0.1:3000/mcp)
- `LANGSMITH_API_KEY` - Optional - LangSmith API key for tracing
- `LANGSMITH_PROJECT` - Optional - LangSmith project name (default: "ocr-api")

## Architecture

The API processes menu images in three steps:
1. **OCR (Tesseract)**: Extracts raw text from the image
2. **LLM (OpenAI)**: Parses the extracted text into structured dish objects
3. **MCP Server**: Filters and classifies dishes (vegetarian/unknown) and calculates totals

All OpenAI calls are automatically traced with LangSmith if `LANGSMITH_API_KEY` is configured.

The MCP server (veggie-identification-mcp) must be running separately for the filtering step to work.

## Limitations

- Maximum files: 1-5 images per request
- Maximum file size: 10MB per file
- Supported formats: All image formats (JPEG, PNG, GIF, etc.)
- OCR language: English (eng)
- LLM model: gpt-4o-2024-08-06

## Error Handling

The API returns appropriate HTTP status codes:
- `400` - Bad request (no file, invalid file type, file too large)
- `500` - Internal server error (OCR processing failed)

