/**
 * 3D World Generator
 * Generates complete 3D worlds from natural language prompts
 */

const GroqAPI = require('./groqAPI');
const fs = require('fs').promises;
const path = require('path');

class WorldGenerator {
  constructor(groqApiKey) {
    this.groq = new GroqAPI(groqApiKey);
  }

  /**
   * Generate a complete 3D world from a prompt
   * @param {string} prompt - User's world description
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} World data
   */
  async generate(prompt, options = {}) {
    const {
      worldGeneratorPrompt = this.getDefaultWorldGeneratorPrompt(),
      worldName = 'Untitled World',
      author = 'Anonymous',
    } = options;

    console.log('Generating world:', worldName);
    console.log('Prompt:', prompt);

    try {
      // Generate world data using Groq
      const worldData = await this.groq.generateWorld(prompt, worldGeneratorPrompt);

      // Enhance with metadata
      worldData.metadata = {
        ...worldData.metadata,
        name: worldName,
        author,
        version: '1.0.0',
        generatedWith: 'Vibrations Game World - Groq AI',
        generatedAt: new Date().toISOString(),
      };

      // Validate world data
      this.validateWorldData(worldData);

      // Add default physics if not present
      if (!worldData.physics) {
        worldData.physics = {
          enabled: true,
          gravity: { x: 0, y: -9.81, z: 0 },
          collisionGroups: [],
        };
      }

      console.log('World generated successfully:', worldData.metadata.name);
      return worldData;
    } catch (error) {
      console.error('World generation failed:', error);
      throw new Error(`Failed to generate world: ${error.message}`);
    }
  }

  /**
   * Modify an existing world
   * @param {Object} currentWorld - Current world data
   * @param {string} modifications - Requested modifications
   * @returns {Promise<Object>} Updated world data
   */
  async modify(currentWorld, modifications) {
    const prompt = `
Current world:
${JSON.stringify(currentWorld, null, 2)}

Requested modifications:
${modifications}

Generate the complete updated world JSON with these modifications applied.
Preserve all existing data unless explicitly modified.
`;

    const systemPrompt = `You are a 3D world modifier. Apply the requested modifications to the existing world data.
Output valid JSON matching the world schema. Preserve all unmodified data.`;

    const updatedWorld = await this.groq.generateJSON({
      prompt,
      systemPrompt,
      model: 'llama-3.3-70b-versatile',
    });

    this.validateWorldData(updatedWorld);
    return updatedWorld;
  }

  /**
   * Convert world data to GLB format
   * @param {Object} worldData - World data
   * @returns {Buffer} GLB file buffer
   */
  async convertToGLB(worldData) {
    // TODO: Implement GLB conversion using gltf-transform or similar
    // For now, return JSON as placeholder
    return Buffer.from(JSON.stringify(worldData, null, 2));
  }

  /**
   * Validate world data structure
   * @param {Object} worldData - World data to validate
   * @throws {Error} If validation fails
   */
  validateWorldData(worldData) {
    const required = ['metadata', 'terrain', 'objects', 'lighting', 'camera'];
    const missing = required.filter((field) => !worldData[field]);

    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    // Validate terrain
    if (!worldData.terrain.type || !worldData.terrain.size) {
      throw new Error('Invalid terrain data');
    }

    // Validate objects array
    if (!Array.isArray(worldData.objects)) {
      throw new Error('Objects must be an array');
    }

    // Validate entities array
    if (worldData.entities && !Array.isArray(worldData.entities)) {
      throw new Error('Entities must be an array');
    }

    // Validate lighting
    if (!worldData.lighting.ambient || !Array.isArray(worldData.lighting.directional)) {
      throw new Error('Invalid lighting data');
    }

    // Validate camera
    if (!worldData.camera.position || !worldData.camera.lookAt) {
      throw new Error('Invalid camera data');
    }
  }

  /**
   * Get default world generator prompt
   * @returns {string} System prompt for world generation
   */
  getDefaultWorldGeneratorPrompt() {
    return `You are an expert 3D game world designer. Generate detailed, immersive 3D worlds based on user descriptions.

GUIDELINES:
- Create realistic terrain with appropriate elevation and textures
- Place objects (buildings, trees, rocks, props) strategically to create interesting environments
- Add entities (NPCs, enemies, items) with meaningful properties
- Set up atmospheric lighting (ambient, directional, point lights)
- Position the camera for an optimal initial view
- Use appropriate physics settings
- Generate at least 10-30 objects to make the world interesting
- Vary object positions, rotations, and scales for natural appearance
- Use hex color codes for colors (e.g., #ff0000)
- All positions should be within the terrain bounds

OBJECT TYPES:
- building: Structures, houses, towers
- tree: Vegetation, plants
- rock: Natural formations
- prop: Decorative items, furniture, signs
- custom: Unique objects

ENTITY TYPES:
- npc: Non-player characters with dialogue
- enemy: Hostile entities with health/speed
- item: Collectible items
- collectible: Special pickups, power-ups

LIGHTING:
- ambient: Base lighting color and intensity
- directional: Sun/moon lights with shadows
- point: Localized lights (torches, lamps)

Output valid JSON only. No explanations, no markdown, just the JSON object.`;
  }

  /**
   * Generate a random world (for testing)
   * @returns {Promise<Object>} Random world data
   */
  async generateRandom() {
    const themes = [
      'a mystical forest with glowing mushrooms and ancient ruins',
      'a cyberpunk city with neon lights and flying vehicles',
      'a desert oasis with palm trees and ancient pyramids',
      'an underwater world with coral reefs and sunken treasure',
      'a snowy mountain village with cozy cabins and ski slopes',
      'a tropical island paradise with beaches and waterfalls',
    ];

    const randomTheme = themes[Math.floor(Math.random() * themes.length)];
    return await this.generate(randomTheme);
  }
}

module.exports = WorldGenerator;
