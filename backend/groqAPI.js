/**
 * Groq API Wrapper for AI World Generation
 * Supports Llama-3 70B and Mixtral 8x7B models (FREE tier)
 */

const Groq = require('groq-sdk');

class GroqAPI {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('Groq API key is required');
    }
    this.client = new Groq({ apiKey });
    this.defaultModel = 'llama-3.3-70b-versatile'; // Free tier model
    this.maxRetries = 3;
  }

  /**
   * Generate completion with retry logic
   * @param {Object} options - Generation options
   * @returns {Promise<string>} Generated text
   */
  async generateCompletion({ prompt, systemPrompt = '', model, temperature = 0.7, maxTokens = 4000, stream = false }) {
    const messages = [];

    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    const params = {
      model: model || this.defaultModel,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream,
    };

    let lastError;
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        if (stream) {
          return await this.streamCompletion(params);
        } else {
          const completion = await this.client.chat.completions.create(params);
          return completion.choices[0]?.message?.content || '';
        }
      } catch (error) {
        lastError = error;
        console.error(`Groq API attempt ${attempt + 1} failed:`, error.message);

        // Check if it's a rate limit error
        if (error.status === 429) {
          await this.delay(2000 * (attempt + 1)); // Exponential backoff
        } else if (attempt === this.maxRetries - 1) {
          throw error;
        }
      }
    }

    throw lastError;
  }

  /**
   * Stream completion for real-time responses
   * @param {Object} params - Stream parameters
   * @returns {AsyncGenerator<string>} Stream of text chunks
   */
  async *streamCompletion(params) {
    const stream = await this.client.chat.completions.create(params);

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        yield content;
      }
    }
  }

  /**
   * Generate structured JSON output
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} Parsed JSON object
   */
  async generateJSON({ prompt, systemPrompt = '', schema, model }) {
    const fullPrompt = `${prompt}\n\nYou must respond with valid JSON only. No other text.`;

    if (schema) {
      const schemaText = JSON.stringify(schema, null, 2);
      systemPrompt += `\n\nExpected JSON schema:\n${schemaText}`;
    }

    const response = await this.generateCompletion({
      prompt: fullPrompt,
      systemPrompt,
      model,
      temperature: 0.3, // Lower temperature for structured output
    });

    try {
      // Extract JSON from response (handles markdown code blocks)
      const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      const jsonString = jsonMatch ? jsonMatch[1] : response;
      return JSON.parse(jsonString.trim());
    } catch (error) {
      console.error('Failed to parse JSON:', response);
      throw new Error('Failed to parse JSON response from Groq');
    }
  }

  /**
   * Generate world data from natural language prompt
   * @param {string} worldPrompt - User's world description
   * @param {string} worldGeneratorPrompt - System prompt for world generation
   * @returns {Promise<Object>} World data object
   */
  async generateWorld(worldPrompt, worldGeneratorPrompt) {
    const schema = {
      metadata: {
        name: 'string',
        description: 'string',
        author: 'string',
        version: 'string',
        tags: ['string'],
        generatedWith: 'string',
      },
      terrain: {
        type: 'flat | hills | mountains | custom',
        size: { width: 'number', depth: 'number' },
        textures: {
          ground: 'string',
          path: 'string?',
          detail: 'string?',
        },
        elevation: { min: 'number', max: 'number' },
      },
      objects: [
        {
          id: 'string',
          name: 'string',
          type: 'building | tree | rock | prop | custom',
          position: { x: 'number', y: 'number', z: 'number' },
          rotation: { x: 'number', y: 'number', z: 'number' },
          scale: { x: 'number', y: 'number', z: 'number' },
          color: 'string?',
          geometry: 'string?',
        },
      ],
      entities: [
        {
          id: 'string',
          name: 'string',
          type: 'npc | enemy | item | collectible',
          position: { x: 'number', y: 'number', z: 'number' },
          properties: {},
        },
      ],
      lighting: {
        ambient: { color: 'string', intensity: 'number' },
        directional: [
          {
            color: 'string',
            intensity: 'number',
            position: { x: 'number', y: 'number', z: 'number' },
            castShadow: 'boolean',
          },
        ],
      },
      camera: {
        type: 'perspective | orthographic',
        position: { x: 'number', y: 'number', z: 'number' },
        lookAt: { x: 'number', y: 'number', z: 'number' },
        fov: 'number?',
        near: 'number',
        far: 'number',
      },
      physics: {
        enabled: 'boolean',
        gravity: { x: 'number', y: 'number', z: 'number' },
      },
    };

    return await this.generateJSON({
      prompt: `Generate a 3D game world based on this description:\n\n${worldPrompt}\n\nCreate a detailed, immersive world with terrain, objects, entities, and lighting.`,
      systemPrompt: worldGeneratorPrompt,
      schema,
      model: 'llama-3.3-70b-versatile', // Best for structured output
    });
  }

  /**
   * Delay helper for retry logic
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check API health
   */
  async checkHealth() {
    try {
      await this.generateCompletion({
        prompt: 'Say "OK"',
        maxTokens: 10,
      });
      return { status: 'healthy', message: 'Groq API is responding' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
}

module.exports = GroqAPI;
