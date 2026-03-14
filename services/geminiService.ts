import { GoogleGenAI } from "@google/genai";
import { Cow, Expense } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeHerd = async (cows: Cow[], expenses: Expense[], query: string, lang: 'fr' | 'ar') => {
  try {
    // Prepare a summary of the data for the context
    const herdSummary = cows.map(c => 
      `ID: ${c.tagNumber}, Race: ${c.breed}, Poids: ${c.currentWeight}kg, Statut: ${c.status}, Notes: ${c.notes}`
    ).join('\n');

    const expenseSummary = expenses.slice(0, 10).map(e => 
        `Date: ${e.date}, Type: ${e.category}, Montant: ${e.amount}`
    ).join('\n');

    const prompt = `
      You are an expert veterinary and agricultural assistant for a cattle farm.
      
      Context Data:
      HERD DATA:
      ${herdSummary}

      RECENT EXPENSES:
      ${expenseSummary}

      User Query: "${query}"

      Please provide a helpful, professional answer based on the data provided. 
      Respond in ${lang === 'fr' ? 'French' : 'Arabic'}.
      Keep the answer concise (max 3 paragraphs).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Error analyzing herd:", error);
    return lang === 'fr' 
      ? "Désolé, je ne peux pas analyser les données pour le moment." 
      : "عذراً، لا يمكنني تحليل البيانات في الوقت الحالي.";
  }
};