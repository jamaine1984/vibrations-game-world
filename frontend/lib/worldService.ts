import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";

export async function generateWorld(prompt: string, worldName?: string) {
  try {
    // Call Cloud Function (when deployed)
    // const generateWorldFn = httpsCallable(functions, "generateWorld");
    // const result = await generateWorldFn({ prompt, worldName });
    // return result.data;

    // For now, use client-side generation with Groq API
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: `You are a 3D world generator. Generate a detailed world in JSON format with: metadata, terrain, objects (15-30), entities, lighting, camera, and physics. Output ONLY valid JSON, no markdown.`,
          },
          {
            role: "user",
            content: `Generate a 3D world: ${prompt}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      throw new Error("Generation failed");
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || "";

    // Extract JSON from response
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    const jsonString = jsonMatch ? jsonMatch[1] : content;
    const worldData = JSON.parse(jsonString.trim());

    // Add metadata if missing
    if (!worldData.metadata) {
      worldData.metadata = {
        name: worldName || "Untitled World",
        description: prompt,
        author: "User",
        version: "1.0.0",
        generatedWith: "Vibrations Game World - Groq AI",
        generatedAt: new Date().toISOString(),
      };
    }

    return {
      success: true,
      worldData,
      message: "World generated successfully",
    };
  } catch (error: any) {
    console.error("World generation error:", error);
    throw new Error(error.message || "Failed to generate world");
  }
}
