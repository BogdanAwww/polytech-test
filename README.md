# Menu Processing System

A Dockerized system for processing menu images with OCR and vegetarian dish classification.

## Architecture

The system consists of two services:

1. **ocr-api** - Handles OCR extraction and menu parsing
2. **veggie-identification-mcp** - Handles vegetarian dish classification and filtering

## Prerequisites

- Docker and Docker Compose installed
- OpenAI API key

## Setup

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` and add your API keys:
```env
OPENAI_API_KEY=your_openai_api_key_here
LANGSMITH_API_KEY=your_langsmith_api_key_here  # Optional
```

## Running with Docker Compose

### Start all services:
```bash
docker-compose up -d
```

### View logs:
```bash
docker-compose logs -f
```

### Stop all services:
```bash
docker-compose down
```

### Rebuild containers:
```bash
docker-compose build
docker-compose up -d
```

## Services

### OCR API
- **Port**: 3001
- **Health Check**: `GET http://localhost:3001/health`
- **Process Menu**: `POST http://localhost:3001/process-menu`
  - Upload an image file via multipart/form-data
  - Returns vegetarian and unknown dishes with total sum

### MCP Server
- **Port**: 3000
- **Health Check**: `GET http://localhost:3000/health`
- **MCP Endpoint**: `POST http://localhost:3000/mcp`
- **Review Endpoint**: `POST http://localhost:3000/review`
  - Body: `{ "name": "Dish Name", "vegetarian": true }`
  - Updates the vector index with new dish classifications

## Development

For development with hot-reload, you can run services individually:

### OCR API:
```bash
cd ocr-api
npm install
npm run dev
```

### MCP Server:
```bash
cd veggie-identification-mcp
npm install
npm run dev
```

## Testing

### Test OCR API:
Use the sample images `menu.jpg` or `menu1.jpg` provided in this folder.

You can also send both images in a single request as multiple files:

```bash
curl -X POST http://localhost:3001/process-menu \
  -F "image=@menu.jpg"

# Test with menu1.jpg
curl -X POST http://localhost:3001/process-menu \
  -F "image=@menu1.jpg"

# Test with both menu.jpg and menu1.jpg in a single request
curl -X POST http://localhost:3001/process-menu \
  -F "image=@menu.jpg" \
  -F "image=@menu1.jpg"
```
```

### Test MCP Server Review:
```bash
curl -X POST http://localhost:3000/review \
  -H "Content-Type: application/json" \
  -d '{"name": "Veggie Wrap", "vegetarian": true}'
```

## Network

Both services run on a shared Docker network (`menu-processing-network`) allowing them to communicate using service names:
- OCR API connects to MCP server via: `http://veggie-identification-mcp:3000/mcp`

