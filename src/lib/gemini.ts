import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface Point {
  x: number;
  y: number;
}

export interface IDCardCorners {
  topLeft: Point;
  topRight: Point;
  bottomLeft: Point;
  bottomRight: Point;
  boundary?: Point[]; // A polygon of 8-16 points for precise cutout
}

export async function detectIDCardCorners(base64Image: string, mimeType: string): Promise<IDCardCorners | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [
        {
          inlineData: {
            data: base64Image.split(",")[1] || base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: `Detect the ID card in this image. 
          1. Return the 4 main corners: 'topLeft', 'topRight', 'bottomLeft', 'bottomRight'.
          2. Return a 'boundary' array of 12 points that tightly follow the card's edge, including rounded corners.
          
          Coordinates should be normalized 0-1000 (0 is top/left, 1000 is bottom/right).
          Return as a JSON object.`,
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topLeft: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ["x", "y"],
            },
            topRight: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ["x", "y"],
            },
            bottomLeft: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ["x", "y"],
            },
            bottomRight: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ["x", "y"],
            },
            boundary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
                required: ["x", "y"],
              },
            },
          },
          required: ["topLeft", "topRight", "bottomLeft", "bottomRight", "boundary"],
        },
      },
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as IDCardCorners;
  } catch (error) {
    console.error("Error detecting corners:", error);
    return null;
  }
}
