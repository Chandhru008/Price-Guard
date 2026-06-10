const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function checkModels() {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent("hello");
    console.log("gemini-2.5-flash works!");
  } catch (e) {
    console.log("gemini-2.5-flash failed:", e.message);
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent("hello");
    console.log("gemini-1.5-flash works!");
  } catch (e) {
    console.log("gemini-1.5-flash failed:", e.message);
  }
  
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    const result = await model.generateContent("hello");
    console.log("gemini-1.5-pro works!");
  } catch (e) {
    console.log("gemini-1.5-pro failed:", e.message);
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent("hello");
    console.log("gemini-pro works!");
  } catch (e) {
    console.log("gemini-pro failed:", e.message);
  }
}

checkModels();
