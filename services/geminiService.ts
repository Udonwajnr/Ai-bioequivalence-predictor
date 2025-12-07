
import { GoogleGenAI, Type } from "@google/genai";
import type { FormulationData, PredictionResult } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const predictionSchema = {
    type: Type.OBJECT,
    properties: {
        likelihood: {
            type: Type.INTEGER,
            description: "A numerical score from 0 (very unlikely) to 100 (very likely) representing the probability of bioequivalence."
        },
        justification: {
            type: Type.STRING,
            description: "A concise, scientific explanation for the predicted likelihood, highlighting the key contributing factors based on the provided data."
        }
    },
    required: ["likelihood", "justification"]
};

export const predictBioequivalence = async (reference: FormulationData, test: FormulationData): Promise<PredictionResult> => {
    const prompt = `
        As an expert pharmaceutical scientist specializing in biopharmaceutics, predict the likelihood of bioequivalence between two drug formulations based on their physicochemical parameters.

        Scan the **British Pharmacopoeia (BP)** and the **United States Pharmacopeia (USP)** standards for relevant monographs and general chapters regarding dissolution and drug release specifications to inform your analysis.

        Analyze the following data for a Reference and a Test drug formulation:

        **Reference Formulation:**
        - Brand Name: ${reference.brandName}
        - Drug Strength: ${reference.drugStrength}
        - Dosage Form: ${reference.dosageForm}
        - Drug Diameter: ${reference.drugDiameter} cm
        - Thickness: ${reference.thickness} cm
        - Hardness: ${reference.hardness} KgF
        - Friability: ${reference.friability} g
        - pH: ${reference.ph}
        - Disintegration: ${reference.disintegration} min
        - Dissolution (T85): ${reference.dissolution} minutes (time to 85% dissolution)
        - Drug Release Profile: ${reference.percentageDrugRelease}% released at ${reference.drugReleaseTime} minutes

        **Test Formulation:**
        - Brand Name: ${test.brandName}
        - Drug Strength: ${test.drugStrength}
        - Dosage Form: ${test.dosageForm}
        - Drug Diameter: ${test.drugDiameter} cm
        - Thickness: ${test.thickness} cm
        - Hardness: ${test.hardness} KgF
        - Friability: ${test.friability} g
        - pH: ${test.ph}
        - Disintegration: ${test.disintegration} min
        - Dissolution (T85): ${test.dissolution} minutes (time to 85% dissolution)
        - Drug Release Profile: ${test.percentageDrugRelease}% released at ${test.drugReleaseTime} minutes

        Evaluate the similarities and differences.
        - **Critical Check:** Compare the "Percentage Drug Release" at the specified time point. State explicitly whether the Test formulation's release is within the **80-125%** acceptance range of the Reference formulation's release at that time point.
        - Similar disintegration times and dissolution profiles are critical for bioequivalence.
        - Compare the Percentage Drug Release against typical Q-values (e.g., Q=80% at 30 min) found in BP/USP.
        - Physical dimensions (Diameter, Thickness) and Hardness affect disintegration and dissolution behavior.
        - pH differences can affect solubility and stability.
        - Friability indicates physical strength but has less direct impact on bioequivalence unless it indicates formulation integrity issues.

        Return your prediction as a JSON object with 'likelihood' (0-100) and a 'justification'.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: predictionSchema,
                temperature: 0.2
            },
        });

        const text = response.text.trim();
        const result = JSON.parse(text);

        if (typeof result.likelihood !== 'number' || typeof result.justification !== 'string') {
            throw new Error('Invalid response format from AI.');
        }

        return result as PredictionResult;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to get prediction from AI. Please check the console for details.");
    }
};
