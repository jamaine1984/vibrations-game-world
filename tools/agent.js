/**
 * AI Agent with Tool Calling
 * Multi-step agent that can plan and execute complex workflows
 */

const GroqAPI = require('../backend/groqAPI');
const ToolRouter = require('./router');
const { formatToolsForLLM } = require('./toolDefinitions');

class AIAgent {
  constructor(groqApiKey, userId) {
    this.groq = new GroqAPI(groqApiKey);
    this.router = new ToolRouter(userId);
    this.userId = userId;
    this.conversationHistory = [];
  }

  /**
   * Process user message and execute workflow
   * @param {string} userMessage - User's message
   * @param {Object} context - Additional context
   * @returns {Promise<Object>} Agent response
   */
  async processMessage(userMessage, context = {}) {
    try {
      // Add user message to history
      this.conversationHistory.push({
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
      });

      // Detect intent
      const intent = await this.detectIntent(userMessage);

      // Create plan
      const plan = await this.createPlan(userMessage, intent, context);

      // Execute plan
      const results = await this.executePlan(plan);

      // Synthesize response
      const response = await this.synthesizeResponse(userMessage, intent, results);

      // Add assistant response to history
      this.conversationHistory.push({
        role: 'assistant',
        content: response.message,
        timestamp: new Date(),
        toolCalls: plan.steps,
        toolResults: results,
      });

      return response;
    } catch (error) {
      console.error('Agent processing failed:', error);

      const errorResponse = {
        success: false,
        message: `I encountered an error: ${error.message}`,
        error: error.message,
      };

      this.conversationHistory.push({
        role: 'assistant',
        content: errorResponse.message,
        timestamp: new Date(),
        error: true,
      });

      return errorResponse;
    }
  }

  /**
   * Detect user intent
   */
  async detectIntent(userMessage) {
    const systemPrompt = `You are an intent classifier. Analyze the user's message and classify it into one of these categories:

- generate_world: User wants to create a new 3D world
- modify_world: User wants to modify an existing world
- list_worlds: User wants to see their worlds
- download_world: User wants to download a world
- analyze_image: User wants to analyze an image
- save_world: User wants to save a world
- load_save: User wants to load a previous save
- delete_world: User wants to delete a world
- general_question: General question or conversation
- help: User needs help or information

Respond with just the intent category, nothing else.`;

    const intent = await this.groq.generateCompletion({
      prompt: userMessage,
      systemPrompt,
      temperature: 0.3,
      maxTokens: 50,
    });

    return intent.trim().toLowerCase();
  }

  /**
   * Create execution plan
   */
  async createPlan(userMessage, intent, context) {
    const plannerPromptPath = require('path').join(__dirname, '../prompts/planner.md');
    const fs = require('fs').promises;

    let plannerPrompt;
    try {
      plannerPrompt = await fs.readFile(plannerPromptPath, 'utf-8');
    } catch {
      plannerPrompt = this.getDefaultPlannerPrompt();
    }

    const tools = formatToolsForLLM();
    const toolsText = JSON.stringify(tools, null, 2);

    const prompt = `
User Message: ${userMessage}
Intent: ${intent}
Context: ${JSON.stringify(context, null, 2)}

Available Tools:
${toolsText}

Create a step-by-step plan to accomplish the user's request.
Format as JSON: { "steps": [{ "tool": "toolName", "parameters": {...}, "reasoning": "why" }] }
`;

    const plan = await this.groq.generateJSON({
      prompt,
      systemPrompt: plannerPrompt,
      model: 'llama-3.3-70b-versatile',
    });

    return plan;
  }

  /**
   * Execute plan steps
   */
  async executePlan(plan) {
    const results = [];

    for (const step of plan.steps) {
      console.log(`Executing step: ${step.tool}`, step.parameters);

      try {
        const result = await this.router.executeTool(step.tool, step.parameters);
        results.push({
          step,
          result,
          success: true,
        });
      } catch (error) {
        results.push({
          step,
          result: { error: error.message },
          success: false,
        });

        // Stop execution on error
        break;
      }
    }

    return results;
  }

  /**
   * Synthesize final response
   */
  async synthesizeResponse(userMessage, intent, results) {
    // Check if all steps succeeded
    const allSucceeded = results.every((r) => r.success);
    const anySucceeded = results.some((r) => r.success);

    if (!anySucceeded) {
      return {
        success: false,
        message: "I couldn't complete your request. " + results[0].result.error,
        results,
      };
    }

    // Generate natural language response
    const systemPrompt = `You are a helpful AI assistant for a 3D world generator.
Synthesize a natural, friendly response based on the tool execution results.
Be concise and informative.`;

    const prompt = `
User asked: ${userMessage}
Intent: ${intent}

Tool execution results:
${JSON.stringify(results, null, 2)}

Generate a helpful response to the user explaining what was accomplished.`;

    const message = await this.groq.generateCompletion({
      prompt,
      systemPrompt,
      temperature: 0.7,
      maxTokens: 500,
    });

    return {
      success: allSucceeded,
      message: message.trim(),
      results,
      intent,
    };
  }

  /**
   * Get conversation history
   */
  getHistory() {
    return this.conversationHistory;
  }

  /**
   * Clear conversation history
   */
  clearHistory() {
    this.conversationHistory = [];
  }

  /**
   * Default planner prompt
   */
  getDefaultPlannerPrompt() {
    return `You are an AI planning assistant for a 3D world generation system.

Your job is to create step-by-step execution plans using the available tools.

Guidelines:
- Break complex requests into simple tool calls
- Use tools in logical order
- Pass results from one tool to the next when needed
- Be specific with parameters
- Include reasoning for each step

Output valid JSON only.`;
  }
}

module.exports = AIAgent;
