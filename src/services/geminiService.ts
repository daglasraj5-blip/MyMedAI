import { GoogleGenAI, Modality, ThinkingLevel, Type, LiveServerMessage } from "@google/genai";

export const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
export { ThinkingLevel, Type };
const getVeoAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY });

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

// 10. Multi-speaker TTS for Clinical Rounds (gemini-2.5-flash-preview-tts)
export async function generateClinicalRoundsAudio(joeText: string, janeText: string) {
  const ai = getAI();
  const prompt = `TTS the following clinical conversation between Dr. Joe (Senior Consultant) and Dr. Jane (Resident):
      Dr. Joe: ${joeText}
      Dr. Jane: ${janeText}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: 'Dr. Joe',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
            },
            {
              speaker: 'Dr. Jane',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
            }
          ]
        }
      }
    }
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

// 11. Search & Maps Grounding for Facilities (gemini-3-flash-preview)
export async function findMedicalFacilities(query: string, lat?: number, lng?: number) {
  const ai = getAI();
  const config: any = {
    tools: [{ googleMaps: {} }],
  };

  if (lat && lng) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: { latitude: lat, longitude: lng }
      }
    };
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Find medical facilities for: ${query}`,
    config
  });
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return { text: response.text, chunks };
}

// 12. Live Clinical Consultation (gemini-2.5-flash-native-audio-preview-12-2025)
export function connectLiveConsultation(callbacks: {
  onopen?: () => void;
  onmessage: (message: LiveServerMessage) => void;
  onerror?: (error: any) => void;
  onclose?: () => void;
}) {
  const ai = getAI();
  return ai.live.connect({
    model: "gemini-2.5-flash-native-audio-preview-12-2025",
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
      },
      systemInstruction: "You are a senior medical specialist providing real-time clinical consultation. Be precise, professional, and empathetic.",
    },
  });
}

// 13. Symptom Checker (gemini-3.1-pro-preview)
export async function checkSymptoms(symptoms: string, history: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: `Analyze these symptoms: "${symptoms}". Patient history: "${history}". 
    Provide:
    1. Potential conditions (with probability)
    2. Urgency level (Low, Medium, High, Emergency)
    3. Recommended next steps (e.g., see a specialist, immediate ER)
    4. Home care tips if applicable.
    Format in Markdown.`,
  });
  return response.text;
}

// 14. Smart Prescription Assistant (gemini-3.1-flash-lite-preview)
export async function generateSmartPrescription(diagnosis: string, patientHistory: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite-preview',
    contents: `Based on diagnosis: "${diagnosis}" and patient history: "${patientHistory}", suggest a standard prescription.
    Include:
    - Medication name
    - Dosage
    - Frequency
    - Duration
    - Potential side effects to watch for
    - Drug-drug interaction warnings if any.
    Format as a structured JSON-like list for easy parsing.`,
  });
  return response.text;
}

// 15. Clinical Scribe: SOAP Note Generation (gemini-3.1-pro-preview)
export async function generateSOAPNote(transcript: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: transcript,
    config: {
      systemInstruction: `You are an expert medical scribe. Convert the following clinical conversation into a professional SOAP note.
      S (Subjective): Chief complaint, history of present illness, symptoms.
      O (Objective): Physical exam findings, vitals mentioned, lab results.
      A (Assessment): Differential diagnosis, clinical reasoning.
      P (Plan): Medications, follow-up, patient education.
      Use standard medical abbreviations and professional tone.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}

// 16. Predictive Health Analytics (gemini-3.1-pro-preview)
export async function predictHealthRisk(vitalsHistory: any[]) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: JSON.stringify(vitalsHistory),
    config: {
      systemInstruction: `You are a predictive health AI. Analyze the provided historical vitals data to identify trends and potential health risks.
      Provide:
      1. Risk Score (0-100)
      2. Risk Level (Low, Moderate, High, Critical)
      3. Primary Risk Factors identified from trends.
      4. Preventive Recommendations.
      5. Next screening or monitoring frequency.
      Format in Markdown.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}

// 17. Advanced Medical Imaging Annotation (gemini-3.1-pro-preview)
export async function analyzeMedicalImagingAdvanced(base64Image: string, mimeType: string, clinicalContext: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType } },
        { text: `As a senior radiologist, perform an advanced analysis of this medical image. 
        Clinical Context: ${clinicalContext}.
        Provide:
        1. Primary Findings: Detailed description of abnormalities.
        2. Anatomical Landmarks: Verification of normal structures.
        3. AI-Assisted Annotations: Describe where markers should be placed (e.g., "Marker at 4th rib, posterior").
        4. Impression: Final diagnostic summary.
        5. BIRADS/LI-RADS/etc. classification if applicable.` }
      ]
    },
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
  });
  return response.text;
}

// 18. Medical Super App: Explain Like Teacher (gemini-3.1-pro-preview)
export async function explainLikeTeacher(topic: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Explain the following medical topic like a world-class professor: "${topic}". 
    Use analogies, simple language for complex concepts, and highlight high-yield points for exams.`,
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
  });
  return response.text;
}

// 19. Medical Super App: Simplify Topic (gemini-3.1-flash-lite-preview)
export async function simplifyTopic(content: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Simplify this medical content into bullet points for quick revision: "${content}".`,
  });
  return response.text;
}

// 20. Medical Super App: Generate MCQs from Notes (gemini-3.1-pro-preview)
export async function generateMCQsFromNotes(notes: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate 5 high-quality MCQs (NEET PG/USMLE style) based on these notes: "${notes}". 
    Include options, correct answer index, and a detailed explanation for each.`,
    config: { 
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.INTEGER },
            explanation: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text);
}

// 21. Medical Super App: Generate Mnemonics (gemini-3.1-flash-lite-preview)
export async function generateMnemonics(topic: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Create a memorable mnemonic for: "${topic}".`,
  });
  return response.text;
}

// 23. Medical Super App: OCR Recognition (gemini-3.1-pro-preview)
export async function recognizeHandwrittenNotes(base64Image: string, mimeType: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType } },
        { text: "Transcribe these handwritten medical notes into clear, structured text. Maintain the original meaning and medical terminology." }
      ]
    },
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
  });
  return response.text;
}

// 24. Medical Super App: Generate Short Answers (gemini-3.1-pro-preview)
export async function generateShortAnswers(notes: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Based on these notes: "${notes}", generate 5 high-yield short answer questions and their model answers for medical exams.`,
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
  });
  return response.text;
}

// 25. Medical Super App: Get Study Recommendation (gemini-3.1-flash-lite-preview)
export async function getStudyRecommendation(performance: any) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Based on this student performance data: ${JSON.stringify(performance)}, provide a concise study recommendation. 
    Identify weak areas and suggest specific topics to focus on for the next 7 days.`,
  });
  return response.text;
}

// 26. AI Personal Doctor: Symptom Checker & Consultation (gemini-3.1-pro-preview)
export async function aiDoctorConsultation(symptoms: string, history: string, conversation: any[] = []) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      ...conversation,
      { role: "user", parts: [{ text: `Symptoms: ${symptoms}. History: ${history}` }] }
    ],
    config: {
      systemInstruction: `You are an empathetic, world-class AI Personal Doctor. 
      Your goal is to provide a preliminary diagnosis, assess risk levels, and guide the user.
      Follow these rules:
      1. Ask relevant follow-up questions one by one to narrow down the diagnosis.
      2. Categorize risk: Low, Moderate, High, or EMERGENCY.
      3. If EMERGENCY, provide immediate life-saving instructions and tell them to call emergency services.
      4. Provide a potential diagnosis with a strong disclaimer that you are an AI, not a human doctor.
      5. Use professional yet accessible language.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}

// 27. Medical Records Analyzer (gemini-3.1-pro-preview)
export async function analyzeMedicalReport(base64Data: string, mimeType: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType } },
        { text: `Analyze this medical report (Blood test, X-ray, MRI, etc.). 
        Identify:
        1. Key findings and values.
        2. What is normal vs. abnormal.
        3. Potential health implications.
        4. Comparison with standard reference ranges.
        5. Recommended follow-up questions for a human doctor.` }
      ]
    },
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
  });
  return response.text;
}

// 28. Smart Diet & Nutrition Planner (gemini-3.1-flash-lite-preview)
export async function generateDietPlan(condition: string, preferences: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Create a personalized diet plan for condition: "${condition}". Preferences: "${preferences}". 
    Include:
    - Daily calorie target.
    - Foods to eat and avoid.
    - Sample 3-meal plan.
    - Specific nutrient focus (e.g., low sodium for BP).`,
  });
  return response.text;
}

// 29. Mental Health & Mood Analysis (gemini-3.1-pro-preview)
export async function checkMentalHealth(input: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: input,
    config: {
      systemInstruction: `Analyze the user's input for signs of stress, anxiety, or depression. 
      Provide:
      1. Mood assessment.
      2. Empathetic feedback.
      3. Practical coping strategies or meditation guides.
      4. A clear recommendation to seek professional help if risk is high.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}

// 30. Emergency Risk Prediction (gemini-3.1-pro-preview)
export async function predictEmergencyRisk(vitals: any) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Analyze these real-time vitals for immediate emergency risks like Heart Attack or Stroke: ${JSON.stringify(vitals)}.`,
    config: {
      systemInstruction: `You are an emergency medicine AI. If vitals indicate a life-threatening event:
      1. Trigger a CRITICAL ALERT.
      2. Provide immediate first-aid instructions (e.g., CPR, aspirin).
      3. Instruct the user to call emergency services immediately.
      If risk is low, provide preventive advice.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });
  return response.text;
}
