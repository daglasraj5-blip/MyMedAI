import { GoogleGenAI, Modality, ThinkingLevel, Type } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 1. Medical Image Analysis (gemini-3.1-pro-preview)
export async function analyzeMedicalImage(base64Image: string, mimeType: string, prompt: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType } },
        { text: `As a medical lab assistant, analyze this ${prompt}. Provide a detailed report including observations, potential findings (with disclaimers), and recommended follow-up study topics.` }
      ]
    }
  });
  return response.text;
}

// 2. Fast Chat (gemini-3.1-flash-lite-preview)
export async function getQuickMedicalAnswer(question: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: question,
    config: {
      systemInstruction: "You are a helpful medical study assistant. Provide concise, accurate answers for medical students."
    }
  });
  return response.text;
}

// 3. Advanced Clinical Reasoning (Med-Gemini style)
export async function medGeminiClinicalReasoning(caseDetails: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: caseDetails,
    config: {
      systemInstruction: `You are Med-Gemini, an advanced clinical AI developed by Google DeepMind. 
      Use rigorous medical reasoning to analyze this case. 
      Follow these steps:
      1. Differential Diagnosis: List potential conditions with evidence.
      2. Clinical Justification: Explain the pathophysiology.
      3. Recommended Investigations: Suggest specific tests or imaging.
      4. Treatment Plan: Outline evidence-based management.
      5. Safety Check: Highlight critical red flags or contraindications.
      Always maintain professional medical terminology and provide high-confidence reasoning.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}

// 8. Drug Interaction & Safety Check
export async function checkDrugInteractions(medications: string[]) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Check for interactions between these medications: ${medications.join(', ')}. Provide a clear safety report.`,
    config: {
      systemInstruction: "You are a clinical pharmacologist. Identify major drug-drug interactions, contraindications, and dosage warnings."
    }
  });
  return response.text;
}

// 9. Surgical Video Analysis (gemini-3.1-pro-preview)
export async function analyzeSurgicalVideo(videoUri: string, prompt: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { fileData: { fileUri: videoUri, mimeType: "video/mp4" } },
        { text: `Analyze this surgical procedure: ${prompt}. Identify key steps, anatomical landmarks, and any potential deviations from standard protocol.` }
      ]
    }
  });
  return response.text;
}

// 4. Anatomical Diagram Generation (gemini-3-pro-image-preview)
export async function generateMedicalDiagram(prompt: string, size: "1K" | "2K" | "4K" = "1K") {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: `High-quality anatomical diagram of: ${prompt}. Professional medical illustration style, clear labels, white background.` }],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        imageSize: size
      }
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

// 5. Video Generation for Procedures (veo-3.1-fast-generate-preview)
export async function generateProcedureVideo(prompt: string) {
  const ai = getAI();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `Educational medical animation showing: ${prompt}. Clear, slow-motion, professional medical visualization.`,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  return operation.response?.generatedVideos?.[0]?.video?.uri;
}

// 6. TTS for Study Notes (gemini-2.5-flash-preview-tts)
export async function textToSpeech(text: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

// 7. Search Grounding for Latest Research (gemini-3-flash-preview)
export async function searchMedicalResearch(query: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: query,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });
  
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(c => c.web).filter(Boolean) || [];
  return { text: response.text, sources };
}
