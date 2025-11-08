import { GoogleGenAI, Type } from "@google/genai";
import { AdConcept, ConceptIdea, GenerativePart, HooksAndCtas, ImageGenPrompt, VideoScript, AdvertStyle, VideoShot } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

interface CtaDetails {
    url?: string;
    whatsapp?: string;
}

// Step 1: Generate 5 high-level, trending ad styles based on the image.
export const generateAdvertStyles = async (
    imagePart: GenerativePart,
    advertType: 'still' | 'video'
): Promise<AdvertStyle[]> => {
    const format = advertType === 'still' ? 'still image' : 'short 8-10 second video';
    const prompt = `Analyze the provided product image. Based on its category and appearance, generate 5 distinct, highly trending, and successful ad STYLES for a ${format} campaign. For each style, provide a catchy title and a brief summary explaining the style and why it's currently effective for getting high CTR. Examples for video could be "Unboxing ASMR" or "Dynamic User-Generated Content Style". Examples for still image could be "Cinematic Product Shot" or "Bold Minimalism".`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: { 
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        summary: { type: Type.STRING }
                    },
                    required: ['title', 'summary']
                }
            },
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for advert styles:", response.text);
        throw new Error("The AI returned an invalid response for advert styles.");
    }
};

// Step 2: Generate 5 high-level concept ideas for the user to choose from, based on the selected style.
export const generateConceptIdeas = async (
    imagePart: GenerativePart,
    ctaDetails: CtaDetails,
    brandGuidelines: string,
    userConcept: string,
    selectedStyle: AdvertStyle,
    advertType: 'still' | 'video'
): Promise<ConceptIdea[]> => {
    const format = advertType === 'still' ? 'still image' : 'short 8-10 second video';
    let prompt: string;
    const coreInstruction = `Your task is to generate 5 distinct, highly trending, and attention-grabbing ad concept IDEAS for a ${format}, all aligned with the chosen ad style: "${selectedStyle.title}: ${selectedStyle.summary}". These should be high-level summaries, not full plans. Focus on what's current, viral, and proven to have a high CTR for this product category within the specified ad style.`;

    if (userConcept) {
        prompt = `You are a world-class AI creative director specializing in enhancing raw ideas into high-performing campaigns. A user has provided an image, their initial ad concept, a chosen format (${format}), and a guiding ad style.
        Your task is to act as a creative partner. Take the user's core idea and elevate it by blending it with 5 distinct, highly trending, and proven high-CTR (Click-Through Rate) strategies relevant to the product type, chosen format, and ad style. The goal is not to replace their idea, but to show them five professional, enhanced variations of it.

        ${coreInstruction}

        USER INPUTS:
        - Chosen Ad Style: "${selectedStyle.title}"
        - User's Raw Ad Concept to Enhance: "${userConcept}"
        - Brand Guidelines to consider: "${brandGuidelines || 'N/A'}"`;
    } else {
        prompt = `You are a world-class AI creative director. A user has provided an image, brand guidelines, a chosen format (${format}), and has chosen a guiding ad style.
        ${coreInstruction}

        USER INPUTS:
        - Chosen Ad Style: "${selectedStyle.title}"
        - Brand Guidelines: "${brandGuidelines || 'N/A'}"`;
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING, description: 'A short, catchy, and descriptive title for the concept idea.' },
                        summary: { type: Type.STRING, description: `A one or two-sentence summary explaining the core of the highly trending, attention-grabbing ad concept for a ${format}.` }
                    },
                    required: ['title', 'summary']
                }
            },
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for ideas:", response.text);
        throw new Error("The AI returned an invalid response for concept ideas.");
    }
};

// Step 3: Generate full, detailed concepts based on the user's selection.
export const generateFullConcepts = async (
    imagePart: GenerativePart,
    ctaDetails: CtaDetails,
    brandGuidelines: string,
    userConcept: string,
    selectedIdeas: ConceptIdea[],
    advertType: 'still' | 'video',
    selectedStyle: AdvertStyle
): Promise<AdConcept[]> => {
    const isVideo = advertType === 'video';
    const format = isVideo ? 'short 8-10 second video' : 'still image';
    const budget = isVideo ? '$300,000 video commercial' : 'high-end commercial photoshoot';

    const prompt = `You are a world-class AI producer for a high-end creative agency. Your task is to take two user-selected ad concept ideas and flesh them out into complete, professional, agency-grade plans for a ${format}, reflecting a ${budget}. The final output must be extremely detailed, actionable, and optimized for high CTR, all while adhering to the user's chosen ad style.

    INITIAL USER INPUTS:
    - Target Format: ${format}
    - Chosen Ad Style: "${selectedStyle.title}: ${selectedStyle.summary}"
    - Website for CTA: "${ctaDetails.url || 'Not provided'}"
    - WhatsApp for CTA: "${ctaDetails.whatsapp || 'Not provided'}"
    - Brand Guidelines: "${brandGuidelines || 'N/A'}"

    USER'S CHOSEN CONCEPTS:
    1. Title: "${selectedIdeas[0].title}", Summary: "${selectedIdeas[0].summary}"
    2. Title: "${selectedIdeas[1].title}", Summary: "${selectedIdeas[1].summary}"
    
    For EACH of the two chosen concepts, generate a complete plan.
    1.  **Craft Ad Copy:** Write a compelling hook, ad copy, and a strong CTA. The CTA must be context-aware: if a URL is given, use it. If a WhatsApp number is given, use it. If both, suggest a CTA that incorporates both. If neither, use a generic CTA like "Learn More".
    2.  **Provide High-End Details:** For a still, detail the 'shootSetup'. For a video, detail the 'sceneDescription'. Recommend high-end cameras (e.g., ARRI Alexa, RED Komodo, Hasselblad, Phase One), lenses, and settings appropriate for a major commercial production. Include video-specific details like camera movement and sound design if it's a video.
    3.  **Justify Trend:** Explain why this high-budget execution will be attention-grabbing and lead to high CTR.

    Output a JSON array containing exactly TWO ad concept objects, one for each selected idea.`;
    
    const technicalSpecsProps = {
        camera: { type: Type.STRING, description: 'Recommended professional camera types (e.g., ARRI Alexa for video, Hasselblad X2D for still).' },
        lenses: { type: Type.STRING, description: `Recommended high-grade lenses (e.g., anamorphic lenses for video, prime lenses for still).` },
        angles: { type: Type.STRING, description: `Specific, cinematic camera angles (Still) or key shots (Video).` },
        specs: { type: Type.STRING, description: `Professional image specs (Still) or resolution/framerate (Video), e.g., '8K at 24fps'.` },
        mood: { type: Type.STRING, description: 'Suggested mood or effect, explained in detail.' },
        ...(isVideo && {
            cameraMovement: { type: Type.STRING, description: 'Dynamic, professional camera movements (e.g., dolly zoom, tracking shot, drone shot).' },
            editingStyle: { type: Type.STRING, description: 'Pacing and style of the video edit (e.g., fast cuts, J-cuts, match cuts).' },
            soundDesign: { type: Type.STRING, description: 'Key audio elements, foley, music style, and sound effects for a cinematic feel.' },
        })
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        optionName: { type: Type.STRING, description: 'A catchy name for this ad concept, derived from the initial idea title.' },
                        conceptSummary: { type: Type.STRING, description: 'A brief summary of the ad concept, expanded from the initial idea.' },
                        shootSetup: { type: Type.STRING, description: isVideo ? 'Detailed overview of the scene: setting, props, key actions.' : 'Detailed overview of the professional studio/location setup: background, props, lighting, ambience.' },
                        technicalSpecs: { type: Type.OBJECT, properties: technicalSpecsProps, required: Object.keys(technicalSpecsProps) },
                        stylingNotes: { type: Type.STRING, description: 'Actionable styling details: wardrobe, props, set dressing, etc.' },
                        postProduction: { type: Type.STRING, description: 'Professional post-production tips: retouching, color grading (e.g., "cinematic teal and orange"), compositing.' },
                        hookLine: { type: Type.STRING, description: 'A trending, attention-grabbing hook line.' },
                        adCopy: { type: Type.STRING, description: 'Concise, persuasive ad copy.' },
                        cta: { type: Type.STRING, description: 'The final, strong Call To Action.' },
                        trendReasoning: { type: Type.STRING, description: `Why this concept is currently trending for ${format}s and will drive high CTR.` },
                        format: { type: Type.STRING, description: `The format: "Still Image" or "Short Video".` },
                        ...(isVideo && { videoDuration: { type: Type.STRING, description: 'The total duration, e.g., "8 seconds".' } })
                    },
                    required: ['optionName', 'conceptSummary', 'shootSetup', 'technicalSpecs', 'stylingNotes', 'postProduction', 'hookLine', 'adCopy', 'cta', 'trendReasoning', 'format']
                }
            },
        }
    });
    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for full concepts:", response.text);
        throw new Error("The AI returned an invalid response for full concepts.");
    }
};

// Step 4a: Enhance styling notes for a specific concept
export const enhanceStylingNotes = async (concept: AdConcept): Promise<string> => {
    const prompt = `You are a professional photoshoot stylist. You have been given an ad concept and existing styling notes. Your task is to enhance these notes by adding 2-3 specific, creative, and actionable prop or wardrobe suggestions that would elevate the final shot and better communicate the concept's message. Return ONLY the complete, updated styling notes as a single string.

    EXISTING CONCEPT:
    - Name: ${concept.optionName}
    - Summary: ${concept.conceptSummary}
    - Mood: ${concept.technicalSpecs.mood}
    
    EXISTING STYLING NOTES TO ENHANCE:
    "${concept.stylingNotes}"

    Now, provide the enhanced and complete styling notes. Do not add any extra headers or text.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }] },
    });

    return response.text.trim();
};


// Step 5a: Generate final hooks and CTAs
export const generateHooksAndCtas = async (imagePart: GenerativePart, concepts: AdConcept[]): Promise<HooksAndCtas> => {
    const prompt = `Based on the provided product image and two finalized ad concepts, generate a list of 5 punchy, high-impact hook lines and 5 strong, clear call-to-action (CTA) one-liners. These should be versatile and suitable for the themes presented in the concepts.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    hooks: { type: Type.ARRAY, items: { type: Type.STRING } },
                    ctas: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['hooks', 'ctas']
            },
        }
    });
    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for hooks/ctas:", response.text);
        throw new Error("The AI returned an invalid response for hooks and CTAs.");
    }
};

// Step 5b: Generate final image generation prompts
export const generateImagePrompts = async (imagePart: GenerativePart, concepts: AdConcept[]): Promise<ImageGenPrompt[]> => {
    const prompt = `You are an expert prompt engineer for generative image models like 'gemini-2.5-flash-image'. Based on the two finalized, high-end ad concepts provided, create a detailed, single-string JSON prompt for EACH concept that will generate a photorealistic, high-budget commercial image. Synthesize all technical and creative details (setup, lighting, camera, mood, styling) into a rich, descriptive prompt. CRITICAL: The prompt must also include instructions for visually integrating the concept's 'hookLine' and 'cta' as stylish, legible on-screen text. The text should look like it's part of the ad, not a watermark. The output must be a JSON array of two objects.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ text: prompt }, { text: `Concepts: ${JSON.stringify(concepts)}` }] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        conceptName: { type: Type.STRING },
                        prompt: { type: Type.STRING }
                    },
                    required: ['conceptName', 'prompt']
                }
            }
        }
    });

    try {
        const prompts = JSON.parse(response.text.trim());
        // Manually add the CTA to each prompt object for display purposes
        return prompts.map((p: { conceptName: string, prompt: string }) => {
            const originalConcept = concepts.find(c => c.optionName === p.conceptName);
            return {
                ...p,
                cta: originalConcept?.cta || ''
            };
        });
    } catch (e) {
        console.error("Failed to parse JSON for image prompts:", response.text);
        throw new Error("The AI returned an invalid response for image prompts.");
    }
};

// Step 5c: Generate final high-budget video scripts
export const generateVideoScripts = async (imagePart: GenerativePart, concepts: AdConcept[]): Promise<VideoScript[]> => {
    const prompt = `You are an AI director for a $300,000 commercial. Your task is to transform two ad concepts into two professional, cinematic, and highly detailed shooting scripts for an 8-10 second video. For EACH concept, create a structured script broken down into shots. Each shot must have a precise timestamp and detailed descriptions for Camera & Action, Audio & Sound Design, Narration (if any), and On-Screen Graphics. The script should be thumb-stopping and match viral ad trends. CRITICAL: Ensure the final 2-3 seconds of the script are a dedicated "end card" shot. The 'graphics' description for this final shot MUST explicitly detail the on-screen display of the concept's 'hookLine' and 'cta'. The final output must be a JSON array of two script objects.`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: prompt }, { text: `Concepts: ${JSON.stringify(concepts)}` }] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        conceptName: { type: Type.STRING },
                        shots: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    timestamp: { type: Type.STRING, description: "e.g., 00:00-00:02" },
                                    camera: { type: Type.STRING, description: "Camera shot, angle, and action. e.g., 'Medium close-up, product rotating on a pedestal.'" },
                                    audio: { type: Type.STRING, description: "Music and sound effects. e.g., 'Uptempo electronic music starts, a subtle 'whoosh' sound effect.'" },
                                    narration: { type: Type.STRING, description: "Voice-over script for this segment. Use 'N/A' if none." },
                                    graphics: { type: Type.STRING, description: "On-screen text or graphics. Use 'N/A' if none." }
                                },
                                required: ['timestamp', 'camera', 'audio', 'narration', 'graphics']
                            }
                        }
                    },
                    required: ['conceptName', 'shots']
                }
            }
        }
    });

    try {
        const scripts = JSON.parse(response.text.trim());
        return scripts.map((s: { conceptName: string, shots: VideoShot[] }) => {
            const originalConcept = concepts.find(c => c.optionName === s.conceptName);
            return {
                ...s,
                cta: originalConcept?.cta || ''
            };
        });
    } catch (e) {
        console.error("Failed to parse JSON for video scripts:", response.text);
        throw new Error("The AI returned an invalid response for video scripts.");
    }
};