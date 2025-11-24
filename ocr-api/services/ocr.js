import { createWorker, PSM } from "tesseract.js";
import sharp from "sharp";

async function preprocessImage(buffer) {
  return sharp(buffer)
    .resize({ width: 2000 })
    .grayscale()
    .normalize()
    .sharpen()
    .threshold(160)
    .toBuffer();
}

export async function extractTextFromImage(imageBuffer) {
  const worker = await createWorker();
  await worker.loadLanguage("eng+osd");
  await worker.initialize("eng+osd");

  await worker.setParameters({
    tessedit_pageseg_mode: PSM.AUTO,
    preserve_interword_spaces: "1",
  });

  const processed = await preprocessImage(imageBuffer);
  const { data } = await worker.recognize(processed);

  await worker.terminate();
  console.log("data", data.text);
  return data.text;
}