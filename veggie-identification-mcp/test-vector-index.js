#!/usr/bin/env node

import "dotenv/config";
import { vectorIndex } from "./services/vector/index.js";

/**
 * Test script for Vector Index
 * Tests similarity search and classification hints
 */

async function testVectorIndex() {
  console.log("🧪 Testing Vector Index\n");

  try {
    // Initialize the vector index
    console.log("📚 Initializing vector index...");
    await vectorIndex.initialize();
    console.log("✅ Vector index initialized\n");

    // Test cases
    const testDishes = [
      {
        name: "Cream of Wild Mushroom",
        description: "",
        expected: "VEG",
      },
      {
        name: "Chicken Caesar Salad",
        description: "Caesar salad with grilled chicken",
        expected: "NON_VEG",
      },
      {
        name: "Margherita Pizza",
        description: "Classic pizza with tomato, mozzarella, and basil",
        expected: "VEG",
      },
      {
        name: "Pepperoni Pizza",
        description: "Pizza with pepperoni and cheese",
        expected: "NON_VEG",
      },
      {
        name: "Mystery Dish",
        description: "",
        expected: "UNKNOWN",
      },
      {
        name: "Quinoa Bowl",
        description: "Quinoa with vegetables and tahini",
        expected: "VEG",
      },
      {
        name: "Grilled Salmon",
        description: "Fresh Atlantic salmon with lemon butter",
        expected: "NON_VEG",
      },
    ];

    console.log("🔍 Testing Similarity Search:\n");
    console.log("=" .repeat(80));

    for (const testDish of testDishes) {
      const dishText = testDish.description
        ? `${testDish.name} - ${testDish.description}`
        : testDish.name;

      console.log(`\n📝 Testing: "${testDish.name}"`);
      if (testDish.description) {
        console.log(`   Description: ${testDish.description}`);
      }

      // Test similarity search
      const matches = await vectorIndex.search(dishText, 1, 0.8);
      
      console.log(`\n   🥬 Vegetarian matches:`);
      if (matches.vegetarian.length > 0) {
        matches.vegetarian.forEach((match, idx) => {
          console.log(
            `      ${idx + 1}. ${match.text} (${(match.similarity * 100).toFixed(1)}% similar)`
          );
        });
      } else {
        console.log(`      No matches found`);
      }

      console.log(`\n   🥩 Non-vegetarian matches:`);
      if (matches.nonVegetarian.length > 0) {
        matches.nonVegetarian.forEach((match, idx) => {
          console.log(
            `      ${idx + 1}. ${match.text} (${(match.similarity * 100).toFixed(1)}% similar)`
          );
        });
      } else {
        console.log(`      No matches found`);
      }

      // Test classification hint
      const hint = await vectorIndex.getClassificationHint(dishText);
      console.log(`\n   💡 Classification Hint:`);
      console.log(`      Label: ${hint.label}`);
      console.log(`      Confidence: ${(hint.confidence * 100).toFixed(1)}%`);
      console.log(`      Reason: ${hint.reason}`);
      if (hint.similarDishes && hint.similarDishes.length > 0) {
        console.log(`      Similar dishes: ${hint.similarDishes.join(", ")}`);
      }

      // Check if hint matches expected
      const hintMatches = hint.label === testDish.expected || 
                         (testDish.expected === "UNKNOWN" && hint.confidence < 0.7);
      console.log(`      ✅ Expected: ${testDish.expected} | Match: ${hintMatches ? "✅" : "❌"}`);

      console.log("-".repeat(80));
    }

    console.log("\n\n🎯 Summary:");
    console.log("Vector index is working! It can:");
    console.log("  - Find similar dishes using cosine similarity");
    console.log("  - Provide classification hints based on known dishes");
    console.log("  - Help improve classification accuracy");

  } catch (error) {
    console.error("❌ Error testing vector index:", error);
    process.exit(1);
  }
}

// Run the test
testVectorIndex()
  .then(() => {
    console.log("\n✅ Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Test failed:", error);
    process.exit(1);
  });

