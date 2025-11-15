/**
 * Tool Definitions for AI Agent
 * Defines all available tools the AI can use
 */

const toolDefinitions = [
  {
    name: 'generateWorld',
    description: 'Generate a new 3D world from a natural language description',
    parameters: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Natural language description of the world to generate',
        },
        worldName: {
          type: 'string',
          description: 'Name for the world',
        },
        useMLEnhancement: {
          type: 'boolean',
          description: 'Whether to use ML Kit for enhancement',
          default: false,
        },
        referenceImageURL: {
          type: 'string',
          description: 'Optional reference image URL for ML enhancement',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'modifyWorld',
    description: 'Modify an existing world with natural language instructions',
    parameters: {
      type: 'object',
      properties: {
        worldId: {
          type: 'string',
          description: 'ID of the world to modify',
        },
        modifications: {
          type: 'string',
          description: 'Natural language description of modifications to make',
        },
      },
      required: ['worldId', 'modifications'],
    },
  },
  {
    name: 'saveWorld',
    description: 'Manually save a world',
    parameters: {
      type: 'object',
      properties: {
        worldId: {
          type: 'string',
          description: 'ID of the world to save',
        },
      },
      required: ['worldId'],
    },
  },
  {
    name: 'loadSave',
    description: 'Load a previous save of a world',
    parameters: {
      type: 'object',
      properties: {
        saveId: {
          type: 'string',
          description: 'ID of the save to load',
        },
      },
      required: ['saveId'],
    },
  },
  {
    name: 'listWorlds',
    description: 'List all worlds owned by the user',
    parameters: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of worlds to return',
          default: 10,
        },
      },
    },
  },
  {
    name: 'downloadWorld',
    description: 'Package and download a world as a ZIP file',
    parameters: {
      type: 'object',
      properties: {
        worldId: {
          type: 'string',
          description: 'ID of the world to download',
        },
      },
      required: ['worldId'],
    },
  },
  {
    name: 'analyzeImage',
    description: 'Analyze an image using ML Kit to extract visual information',
    parameters: {
      type: 'object',
      properties: {
        imageURL: {
          type: 'string',
          description: 'URL of the image to analyze',
        },
      },
      required: ['imageURL'],
    },
  },
  {
    name: 'generateAsset',
    description: 'Generate a description for a 3D asset',
    parameters: {
      type: 'object',
      properties: {
        description: {
          type: 'string',
          description: 'Description of the asset to generate',
        },
        assetType: {
          type: 'string',
          enum: ['building', 'tree', 'rock', 'prop', 'npc', 'item'],
          description: 'Type of asset to generate',
        },
      },
      required: ['description', 'assetType'],
    },
  },
  {
    name: 'deleteWorld',
    description: 'Delete a world and all its saves',
    parameters: {
      type: 'object',
      properties: {
        worldId: {
          type: 'string',
          description: 'ID of the world to delete',
        },
      },
      required: ['worldId'],
    },
  },
];

/**
 * Get tool definition by name
 */
function getToolDefinition(toolName) {
  return toolDefinitions.find((tool) => tool.name === toolName);
}

/**
 * Validate tool parameters
 */
function validateToolParameters(toolName, parameters) {
  const tool = getToolDefinition(toolName);

  if (!tool) {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  const required = tool.parameters.required || [];
  const missing = required.filter((param) => !(param in parameters));

  if (missing.length > 0) {
    throw new Error(`Missing required parameters for ${toolName}: ${missing.join(', ')}`);
  }

  return true;
}

/**
 * Format tools for LLM consumption
 */
function formatToolsForLLM() {
  return toolDefinitions.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

module.exports = {
  toolDefinitions,
  getToolDefinition,
  validateToolParameters,
  formatToolsForLLM,
};
