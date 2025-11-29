
import { GoogleGenAI, Type } from "@google/genai";
import { DigitizedData, ValidationIssue } from '../types';

// Helper to initialize the client only when needed
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API Key is missing. Please check your .env file and ensure API_KEY is set.");
  }
  return new GoogleGenAI({ apiKey });
};

const SYSTEM_INSTRUCTION = `
You are an expert Piping and Instrumentation Diagram (P&ID) engineer and digitizer. 
Your task is to analyze a PDF image of a P&ID and extract a structured digital twin of the system.

1. Identify all major components (Pumps, Valves, Tanks, Heat Exchangers, Instruments).
2. Identify the connections (Piping lines, Signals) between these components.
3. **CRITICAL**: Extract all text labels associated with piping lines (e.g., "HWL-1-100", "3-P-101"). Assign these to the 'label' field of the connection.
4. Determine the flow direction where visible.
5. Estimate the relative center position (x, y) of each component on a scale of 0 to 100 (where 0,0 is top-left).
   - Ensure the positions roughly match the visual layout of the image.

Return the data strictly in the requested JSON format.
`;

const VALIDATION_SYSTEM_INSTRUCTION = `
You are a Senior Process Safety Engineer and P&ID Auditor.
Your task is to review the provided P&ID Digital Twin (JSON data) against industry best practices (API, ASME, OSHA) and any custom rules provided.

1. Analyze the flow logic, component arrangement, and line specifications.
2. Identify potential safety hazards (e.g., blocked outlets on pumps, missing relief valves on pressurized tanks, improper isolation).
3. Identify operational inefficiencies or missing standard components (e.g., missing check valves downstream of pumps).
4. **CRITICAL**: Apply the specific "Custom Safety Context" provided by the user.

Return a list of validation issues found.
`;

export const digitizePid = async (base64Pdf: string): Promise<DigitizedData> => {
  try {
    const ai = getAiClient();
    const model = "gemini-2.5-flash"; 

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Pdf,
              mimeType: "application/pdf",
            },
          },
          {
            text: "Analyze this P&ID. Extract components, connections, and specifically ALL line numbers/tags (e.g. HWL-1-...) on the pipes.",
          },
        ],
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A brief technical summary of the process flow." },
            components: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Unique identifier (e.g., P-101)" },
                  type: { 
                    type: Type.STRING, 
                    description: "Component type. Use standard categories like VALVE, PUMP, or custom strings if needed."
                  },
                  label: { type: Type.STRING, description: "Text label found on the diagram" },
                  description: { type: Type.STRING, description: "Technical description" },
                  position: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER, description: "X position percentage (0-100)" },
                      y: { type: Type.NUMBER, description: "Y position percentage (0-100)" }
                    },
                    required: ["x", "y"]
                  }
                },
                required: ["id", "type", "label", "position"]
              }
            },
            connections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  fromId: { type: Type.STRING, description: "ID of the source component" },
                  toId: { type: Type.STRING, description: "ID of the target component" },
                  type: { type: Type.STRING, description: "Flow type (LIQUID, GAS, SIGNAL) or custom string" },
                  direction: { type: Type.STRING, enum: ['FORWARD', 'BIDIRECTIONAL'] },
                  label: { type: Type.STRING, description: "Line number or pipe specification text (e.g. 'HWL-1-100')" }
                },
                required: ["fromId", "toId", "type"]
              }
            }
          },
          required: ["components", "connections", "summary"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from Gemini");
    
    const parsedData = JSON.parse(text);

    // Post-process to ensure connections have IDs
    const processedConnections = parsedData.connections.map((c: any, index: number) => ({
      ...c,
      id: `conn-${Date.now()}-${index}`
    }));

    return {
      ...parsedData,
      connections: processedConnections
    } as DigitizedData;

  } catch (error) {
    console.error("Gemini Digitization Error:", error);
    throw error;
  }
};

export const validatePidDesign = async (data: DigitizedData, customRules: string): Promise<ValidationIssue[]> => {
  try {
    const ai = getAiClient();
    // Using gemini-3-pro-preview for complex reasoning tasks
    // const model = "gemini-3-pro-preview";
    const model = "gemini-2.5-flash";


    const promptContext = `
    CURRENT P&ID DATA (JSON):
    ${JSON.stringify(data)}

    CUSTOM SAFETY CONTEXT / USER RULES:
    ${customRules || "No custom rules provided. Use standard engineering best practices."}
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [{ text: promptContext }]
      },
      config: {
        systemInstruction: VALIDATION_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "Unique issue ID" },
              severity: { type: Type.STRING, enum: ["CRITICAL", "WARNING", "INFO"] },
              title: { type: Type.STRING, description: "Short title of the issue" },
              description: { type: Type.STRING, description: "Detailed explanation of the safety or design issue." },
              recommendation: { type: Type.STRING, description: "Actionable advice to fix the issue." },
              componentId: { type: Type.STRING, description: "ID of the component involved, if applicable." },
              connectionId: { type: Type.STRING, description: "ID of the connection involved, if applicable." }
            },
            required: ["id", "severity", "title", "description", "recommendation"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    return JSON.parse(text) as ValidationIssue[];

  } catch (error) {
    console.error("Gemini Validation Error:", error);
    // Return a system error as an issue so the user sees something went wrong
    return [{
      id: "sys-error",
      severity: "WARNING",
      title: "Validation Service Error",
      description: "Could not complete the AI safety check. " + (error instanceof Error ? error.message : "Unknown error"),
      recommendation: "Please check your API Key configuration in the .env file."
    }];
  }
};
