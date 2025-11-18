
import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function removeBackground(base64ImageData: string, mimeType: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: mimeType,
            },
          },
          {
            text: 'Remove the background of this image. Make the background transparent. Output a PNG file.',
          },
        ],
      },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    // The response will contain the edited image.
    const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (imagePart && imagePart.inlineData) {
      return imagePart.inlineData.data;
    } else {
      throw new Error("Could not find image data in the API response.");
    }
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if(error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("The request was blocked due to safety policies. Please try a different image.");
    }
    throw new Error("Failed to remove background. Please try again.");
  }
}
