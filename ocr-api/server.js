#!/usr/bin/env node

import "dotenv/config";
import express from "express";
import multer from "multer";
import { extractTextFromImage } from "./services/ocr.js";
import { parseMenu } from "./services/llm/index.js";
import { parseMenuWithMcp } from "./services/mcp/client.js";

/**
 * Menu Processing API Server
 * Receives menu images via multipart/form-data, extracts text using OCR, and parses menu using LLM
 */

const app = express();

// Configure multer for file uploads (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit per file
    files: 5, // Maximum 5 files
  },
  fileFilter: (req, file, cb) => {
    // Accept image files only
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

/**
 * POST /process-menu
 * Extracts text from uploaded menu images (1-5 images), parses them, and filters vegetarian dishes via MCP
 * 
 * Request: multipart/form-data with field 'images' (can upload 1-5 images)
 * Response: { vegetarian_items: Array, unknown: Array, total_sum: number }
 */
app.post("/process-menu", upload.array("images", 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        error: "No image files provided. Please upload 1-5 images using the 'images' field.",
      });
    }

    if (req.files.length > 5) {
      return res.status(400).json({
        error: "Too many images. Maximum 5 images allowed.",
      });
    }

    console.log(`[Process Menu] Processing ${req.files.length} image(s)`);

    // Step 1: Process all images in parallel - extract text and parse menus
    const imageProcessingPromises = req.files.map(async (file, index) => {
      console.log(`[Process Menu] Processing image ${index + 1}/${req.files.length}: ${file.originalname} (${file.size} bytes)`);
      
      // Extract text using OCR service
      const text = await extractTextFromImage(file.buffer);
      console.log(`[Process Menu] Image ${index + 1}: Extracted ${text.length} characters`);
      
      // Parse menu text using LLM
      const dishes = await parseMenu(text);
      console.log(`[Process Menu] Image ${index + 1}: Parsed ${dishes.length} dishes`);
      
      return dishes;
    });

    // Wait for all images to be processed
    const allDishesArrays = await Promise.all(imageProcessingPromises);
    
    // Combine all dishes from all images
    const allDishes = allDishesArrays.flat();
    console.log(`[Process Menu] Total dishes from all images: ${allDishes.length}`);

    // Step 2: Call MCP server to filter and classify all dishes
    const result = await parseMenuWithMcp(allDishes);
    console.log(`[Process Menu] MCP returned ${result.vegetarian_items?.length || 0} vegetarian items and ${result.unknown?.length || 0} unknown items`);

    res.json(result);
  } catch (error) {
    console.error("[Process Menu Error]", error);
    res.status(500).json({
      error: "Failed to process menu",
      message: error.message,
    });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "File too large. Maximum size is 10MB per file.",
      });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        error: "Too many files. Maximum 5 images allowed.",
      });
    }
    return res.status(400).json({
      error: "File upload error",
      message: error.message,
    });
  }

  res.status(500).json({
    error: "Internal server error",
    message: error.message,
  });
});

// Start server
const port = parseInt(process.env.PORT || "3001");
const host = process.env.HOST || "0.0.0.0";

app
  .listen(port, host, () => {
    console.log(`Menu Processing API Server running on http://${host}:${port}`);
    console.log(`POST /process-menu - Upload 1-5 images to extract menu text`);
    console.log(`GET /health - Health check endpoint`);
  })
  .on("error", (error) => {
    console.error("Server error:", error);
    process.exit(1);
  });

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down Menu Processing API server...");
  process.exit(0);
});

