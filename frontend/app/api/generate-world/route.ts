import { NextRequest, NextResponse } from "next/server";

export const runtime = 'edge';

// Helper function to clean and parse JSON from AI response
function extractAndParseJSON(content: string): any {
  console.log("📝 Raw AI Response Length:", content.length);

  // Try to extract JSON from markdown code blocks
  let jsonString = content;
  const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    jsonString = codeBlockMatch[1];
    console.log("✂️ Extracted from code block");
  }

  // Remove any trailing commas before parsing
  jsonString = jsonString
    .trim()
    .replace(/,(\s*[}\]])/g, '$1')  // Remove trailing commas
    .replace(/\.\.\./g, '');  // Remove ellipsis

  console.log("🔧 Cleaned JSON Length:", jsonString.length);
  console.log("🔍 First 200 chars:", jsonString.substring(0, 200));
  console.log("🔍 Last 200 chars:", jsonString.substring(jsonString.length - 200));

  try {
    return JSON.parse(jsonString);
  } catch (parseError: any) {
    console.error("❌ JSON Parse Error:", parseError.message);
    console.error("📄 Failed JSON:", jsonString.substring(0, 500));
    throw new Error(`Invalid JSON: ${parseError.message}`);
  }
}

// Retry function for API calls
async function callGroqWithRetry(prompt: string, maxRetries = 2): Promise<any> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`🔄 Attempt ${attempt}/${maxRetries} - Calling Groq API...`);

    try {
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
              content: `You are a 3D world generator API. You MUST respond with ONLY valid, complete JSON. No markdown, no explanations, no truncation.

Required JSON structure:
{
  "metadata": {"name": "string", "description": "string", "author": "AI", "version": "1.0.0"},
  "terrain": {"type": "flat|hills|mountains", "size": {"width": number, "depth": number, "height": number}, "material": "string", "color": "hex"},
  "objects": [{"id": "string", "name": "string", "type": "string", "position": {"x": number, "y": number, "z": number}, "scale": {"x": number, "y": number, "z": number}, "rotation": {"x": number, "y": number, "z": number}, "material": "string", "color": "hex"}],
  "entities": [{"id": "string", "name": "string", "type": "string", "position": {"x": number, "y": number, "z": number}, "behavior": "string"}],
  "lighting": {"ambient": {"color": "hex", "intensity": number}, "directional": [{"color": "hex", "intensity": number, "position": {"x": number, "y": number, "z": number}}], "point": []},
  "camera": {"position": {"x": number, "y": number, "z": number}, "target": {"x": number, "y": number, "z": number}, "fov": number},
  "physics": {"gravity": number, "timeScale": number}
}

Generate 15-30 objects. Output ONLY the JSON, nothing else.`,
            },
            {
              role: "user",
              content: `Generate a complete 3D world: ${prompt}`,
            },
          ],
          temperature: 0.5,
          max_tokens: 6000,
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Groq API Error (${response.status}):`, errorText);
        throw new Error(`API returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content || "";

      console.log("✅ Groq API Response Received");
      console.log("📊 Usage:", data.usage);

      return extractAndParseJSON(content);

    } catch (error: any) {
      console.error(`❌ Attempt ${attempt} failed:`, error.message);

      if (attempt === maxRetries) {
        throw error;
      }

      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    console.log("\n🚀 ==> New World Generation Request");

    const { prompt, worldName } = await request.json();
    console.log("📝 Prompt:", prompt);
    console.log("🏷️ World Name:", worldName || "Untitled");

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    // Call Groq API with retry logic
    const worldData = await callGroqWithRetry(prompt);

    // Validate required fields
    if (!worldData.metadata || !worldData.terrain || !worldData.objects) {
      console.error("❌ Missing required fields in response");
      throw new Error("Generated world is missing required fields");
    }

    // Add/update metadata
    worldData.metadata = {
      ...worldData.metadata,
      name: worldName || worldData.metadata.name || "Untitled World",
      description: worldData.metadata.description || prompt,
      author: worldData.metadata.author || "AI",
      version: "1.0.0",
      generatedWith: "Vibrations Game World - Groq AI",
      generatedAt: new Date().toISOString(),
    };

    const duration = Date.now() - startTime;
    console.log(`✅ World generated successfully in ${duration}ms`);
    console.log(`📊 Objects: ${worldData.objects?.length || 0}`);
    console.log(`👥 Entities: ${worldData.entities?.length || 0}`);
    console.log("🎉 ==> Request Complete\n");

    return NextResponse.json({
      success: true,
      worldData,
      message: "World generated successfully",
      stats: {
        objects: worldData.objects?.length || 0,
        entities: worldData.entities?.length || 0,
        generationTime: duration,
      },
    });
  } catch (error: any) {
    const duration = Date.now() - startTime;
    console.error("💥 World generation error:", error);
    console.error(`❌ Failed after ${duration}ms\n`);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to generate world",
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
