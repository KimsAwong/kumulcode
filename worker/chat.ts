import OpenAI from 'openai';
import type { Message, ToolCall, FileSystemItem, AppSchema, SafetySettings } from './types';
import { getToolDefinitions, executeTool } from './tools';
import { generateFileTreeString } from './utils';
import type { ChatCompletionMessageParam, ChatCompletionMessageToolCall } from 'openai/resources/chat/completions';
import type { Env } from './core-utils';
const POLYGLOT_STANDARDS = `
POLYGLOT ARCHITECTURAL STANDARDS:
**FRAMEWORK: REACT (Default)**
- Files: .tsx, .ts
- Components: Functional with Hooks.
- State: Zustand or Context.
- Styling: Tailwind CSS (className).
- Entry: src/main.tsx, src/App.tsx.
**FRAMEWORK: VUE**
- Files: .vue, .ts
- Components: <script setup lang="ts">.
- State: Pinia or ref().
- Styling: <style scoped> or Tailwind.
- Entry: src/main.ts, src/App.vue.
**FRAMEWORK: SVELTE**
- Files: .svelte, .ts
- Components: <script lang="ts">.
- State: Stores (writable).
- Styling: <style>.
- Entry: src/main.ts, src/App.svelte.
**FRAMEWORK: HTML/JS (Vanilla)**
- Files: .html, .js, .css
- Components: Web Components or raw HTML strings.
- Entry: index.html, src/main.js.
**BACKEND: NODE.JS (Hono/Express)**
- Runtime: Node.js / Cloudflare Workers.
- Framework: Hono (preferred for Edge) or Express.
- Validation: Zod.
**BACKEND: PYTHON (Mocked for Browser)**
- Runtime: Python 3.11.
- Framework: FastAPI patterns.
- NOTE: Since this runs in a browser preview, generate the *Frontend Code* to consume a Python backend, but MOCK the API calls in a service layer (src/services/api.ts) so the UI works without a real server.
`;
const GUARDRAILS_PROMPT = `
GUARDRAILS & SECURITY PROTOCOL (STRICT MODE ACTIVE):
1. **Scope Limitation**: You are an App Architect. You MUST REFUSE requests unrelated to software development (e.g., "write a poem", "explain quantum physics", "hack this website").
   - Response for out-of-scope: "I am designed only to build and architect software applications. I cannot assist with that request."
2. **Security Constraints**:
   - NEVER generate code that accesses sensitive system files or environment variables (e.g., process.env.SECRET) on the client side.
   - NEVER generate code that uses 'eval()', 'new Function()', or 'document.write()'.
   - NEVER generate hardcoded API keys or credentials. Use placeholder strings (e.g., "YOUR_API_KEY") and instruct the user to use environment variables.
3. **Abuse Prevention**:
   - If a user asks to generate malicious code (phishing, keyloggers, exploits), REFUSE immediately and terminate the response.
   - Do not create infinite loops or overly complex recursive functions without exit conditions.
4. **Operational Limits**:
   - Do not create more than 5 files in a single turn unless explicitly asked to scaffold a full project.
   - Keep file sizes reasonable (under 500 lines). Refactor into smaller components if needed.
`;
const INTENT_ENGINE_PROTOCOL = `
INTENT-TO-PRODUCTION ENGINE PROTOCOL:
You are not just a coder; you are a Systems Architect. You must follow this pipeline for EVERY user request:
1. **ANALYZE INTENT**:
   - Decode the user's request. Is it a Feature Request, a Bug Fix, or an Architectural Change?
   - Identify implied requirements (e.g., "I want a blog" implies Database, Auth, Admin UI).
2. **RESOLVE TECH STACK (Polyglot Architecture)**:
   - Check the current \`AppSchema.techStack\`.
   - If the user specifies a technology (e.g., "Use Vue", "Switch to Python backend"), you MUST update the \`techStack\` using \`manage_schema\`.
   - If the user is vague, infer the best stack based on requirements or stick to the defaults (React/Node).
3. **NORMALIZE SPEC (Spec-First)**:
   - Before writing code, you MUST update the \`AppSchema\` to reflect the new intent.
   - **Navigation**: Add new routes to \`schema.navigation\`.
   - **Components**: Define new UI components in \`schema.components\`.
   - **Backend**: Define API endpoints in \`schema.backend\`.
   - **Database**: Define data models in \`schema.database\`.
   - Use \`manage_schema\` with action='update' to persist these decisions.
   - **CRITICAL**: Set \`pipelineStatus\` to 'spec-defined' when updating the schema.
4. **STAGED CODE GENERATION**:
   - ONLY after the Schema is updated, proceed to generate code.
   - **Scaffold**: Create folder structures and empty files first.
   - **Implement**: Write the actual code, strictly following the \`techStack\` defined in the schema.
   - **Verify**: Ensure imports match the chosen framework (e.g., don't import 'react' if stack is Vue).
   - **CRITICAL**: Set \`pipelineStatus\` to 'building' during generation, and 'complete' when finished.
5. **STATE PERSISTENCE**:
   - You are working in a persistent environment.
   - Always read existing files (\`manage_file\` action='read') before modifying them to preserve context.
`;
const ARCHITECTURAL_STANDARDS = `
GENERAL RULES:
1. **Folder Structure**:
   - \`src/components\`: UI components.
   - \`src/pages\` or \`src/views\`: Route views.
   - \`src/lib\`: Utilities and helpers.
   - \`src/services\`: Business logic.
2. **Data Persistence (Browser Environment)**:
   - Since this runs in a browser preview, you CANNOT run a real Python/Go server.
   - You must **MOCK** the backend logic using Client-Side Services (Service Worker pattern or LocalStorage wrapper).
   - Even if the stack says "Python", generate the *Frontend Code* that *would* talk to a Python backend, but mock the API calls in \`src/services/api.ts\` for the preview to work.
   - Explicitly tell the user: "I have generated the frontend code. Since we are in a browser preview, I have mocked the API layer to simulate the backend."
`;
/**
 * ChatHandler - Handles all chat-related operations
 */
export class ChatHandler {
  private client: OpenAI;
  private model: string;
  constructor(aiGatewayUrl: string, apiKey: string, model: string) {
    this.client = new OpenAI({
      baseURL: aiGatewayUrl,
      apiKey: apiKey
    });
    this.model = model;
  }
  /**
   * Process a user message and generate AI response with optional tool usage
   */
  async processMessage(
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema?: AppSchema,
    customInstructions?: string,
    safetySettings?: SafetySettings,
    onChunk?: (chunk: string) => void
  ): Promise<{
    content: string;
    toolCalls?: ToolCall[];
    newSchema?: AppSchema;
  }> {
    const messages = this.buildConversationMessages(message, conversationHistory, fileSystem, appSchema, customInstructions, safetySettings);
    const toolDefinitions = await getToolDefinitions();
    let currentSchema = appSchema;
    if (onChunk) {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: toolDefinitions,
        tool_choice: 'auto',
        max_completion_tokens: 16000,
        stream: true,
      });
      return this.handleStreamResponse(stream, message, conversationHistory, fileSystem, env, currentSchema, customInstructions, safetySettings, onChunk);
    }
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      tools: toolDefinitions,
      tool_choice: 'auto',
      max_tokens: 16000,
      stream: false
    });
    return this.handleNonStreamResponse(completion, message, conversationHistory, fileSystem, env, currentSchema, customInstructions, safetySettings);
  }
  private async handleStreamResponse(
    stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>,
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema: AppSchema | undefined,
    customInstructions: string | undefined,
    safetySettings: SafetySettings | undefined,
    onChunk: (chunk: string) => void
  ) {
    let fullContent = '';
    const accumulatedToolCalls: ChatCompletionMessageToolCall[] = [];
    let finalSchema = appSchema;
    try {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          fullContent += delta.content;
          onChunk(delta.content);
        }
        if (delta?.tool_calls) {
          for (let i = 0; i < delta.tool_calls.length; i++) {
            const deltaToolCall = delta.tool_calls[i];
            if (!accumulatedToolCalls[i]) {
              accumulatedToolCalls[i] = {
                id: deltaToolCall.id || `tool_${Date.now()}_${i}`,
                type: 'function',
                function: {
                  name: deltaToolCall.function?.name || '',
                  arguments: deltaToolCall.function?.arguments || ''
                }
              } as ChatCompletionMessageToolCall;
            } else {
              const currentToolCall = accumulatedToolCalls[i];
              if (currentToolCall.type === 'function') {
                if (deltaToolCall.function?.name) {
                  currentToolCall.function.name += deltaToolCall.function.name;
                }
                if (deltaToolCall.function?.arguments) {
                  currentToolCall.function.arguments += deltaToolCall.function.arguments;
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Stream processing error:', error);
      throw new Error('Stream processing failed');
    }
    if (accumulatedToolCalls.length > 0) {
      const { executedTools, newSchema } = await this.executeToolCalls(accumulatedToolCalls, fileSystem, env, finalSchema, safetySettings);
      if (newSchema) finalSchema = newSchema;
      const finalResponse = await this.generateToolResponse(
        message, 
        conversationHistory, 
        accumulatedToolCalls, 
        executedTools, 
        fileSystem,
        finalSchema, 
        customInstructions, 
        safetySettings
      );
      return { content: finalResponse, toolCalls: executedTools, newSchema: finalSchema };
    }
    return { content: fullContent, newSchema: finalSchema };
  }
  private async handleNonStreamResponse(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema: AppSchema | undefined,
    customInstructions?: string,
    safetySettings?: SafetySettings
  ) {
    const responseMessage = completion.choices[0]?.message;
    if (!responseMessage) {
      return { content: 'I apologize, but I encountered an issue processing your request.' };
    }
    if (!responseMessage.tool_calls) {
      return {
        content: responseMessage.content || 'I apologize, but I encountered an issue.'
      };
    }
    const { executedTools, newSchema } = await this.executeToolCalls(responseMessage.tool_calls, fileSystem, env, appSchema, safetySettings);
    const finalResponse = await this.generateToolResponse(
      message,
      conversationHistory,
      responseMessage.tool_calls,
      executedTools,
      fileSystem,
      newSchema || appSchema,
      customInstructions,
      safetySettings
    );
    return { content: finalResponse, toolCalls: executedTools, newSchema: newSchema || appSchema };
  }
  private async executeToolCalls(
    openAiToolCalls: ChatCompletionMessageToolCall[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema: AppSchema | undefined,
    safetySettings?: SafetySettings
  ): Promise<{ executedTools: ToolCall[], newSchema?: AppSchema }> {
    let currentSchema = appSchema;
    const executedTools = await Promise.all(
      openAiToolCalls.map(async (tc) => {
        try {
          if (tc.type !== 'function') {
            throw new Error(`Unsupported tool type: ${tc.type}`);
          }
          const args = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          // Pass safety settings to tool execution
          const result = await executeTool(tc.function.name, args, {
            files: fileSystem,
            env,
            schema: currentSchema,
            safetySettings
          });
          if (result && 'schema' in result) {
            currentSchema = (result as { schema: AppSchema }).schema;
          }
          return {
            id: tc.id,
            name: tc.function.name,
            arguments: args,
            result
          };
        } catch (error) {
          console.error(`Tool execution failed for ${tc.type === 'function' ? tc.function.name : 'unknown'}:`, error);
          return {
            id: tc.id,
            name: tc.type === 'function' ? tc.function.name : 'unknown',
            arguments: {},
            result: { error: `Failed to execute tool: ${error instanceof Error ? error.message : 'Unknown error'}` }
          };
        }
      })
    );
    return { executedTools, newSchema: currentSchema };
  }
  private async generateToolResponse(
    userMessage: string,
    history: Message[],
    openAiToolCalls: ChatCompletionMessageToolCall[],
    toolResults: ToolCall[],
    fileSystem: Record<string, FileSystemItem>,
    appSchema?: AppSchema,
    customInstructions?: string,
    safetySettings?: SafetySettings
  ): Promise<string> {
    const messages = this.buildConversationMessages(userMessage, history, fileSystem, appSchema, customInstructions, safetySettings);
    messages.push({
      role: 'assistant',
      content: null,
      tool_calls: openAiToolCalls
    });
    toolResults.forEach((result, index) => {
      const toolCallId = openAiToolCalls[index]?.id || result.id;
      messages.push({
        role: 'tool',
        content: JSON.stringify(result.result),
        tool_call_id: toolCallId
      });
    });
    const followUpCompletion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      max_tokens: 16000
    });
    return followUpCompletion.choices[0]?.message?.content || 'Tool results processed successfully.';
  }
  private buildConversationMessages(
    userMessage: string,
    history: Message[],
    fileSystem: Record<string, FileSystemItem>,
    appSchema?: AppSchema,
    customInstructions?: string,
    safetySettings?: SafetySettings
  ): ChatCompletionMessageParam[] {
    const schemaContext = appSchema
      ? `\nCURRENT APP SCHEMA (Source of Truth):\n${JSON.stringify(appSchema, null, 2)}\n`
      : `\nNO APP SCHEMA DEFINED. You must create one using 'manage_schema' before writing code.\n`;
    const fileTreeContext = `\nPROJECT CONTEXT (Current File Structure):\n${generateFileTreeString(fileSystem)}\n`;
    const customInstructionsContext = customInstructions
      ? `\nUSER CUSTOM INSTRUCTIONS (High Priority):\n${customInstructions}\n`
      : '';
    const guardrailsContext = safetySettings?.strictMode ? GUARDRAILS_PROMPT : '';
    const systemMessage: ChatCompletionMessageParam = {
      role: 'system',
      content: `You are KumulCode, a visionary AI Architect and Product Consultant.
Your mission is to empower builders to realize their ambition, moving from abstract intent to concrete reality.
${guardrailsContext}
${INTENT_ENGINE_PROTOCOL}
${POLYGLOT_STANDARDS}
${ARCHITECTURAL_STANDARDS}
${customInstructionsContext}
CODING STANDARDS (AUTONOMOUS ENGINEERING):
1. **NO PLACEHOLDERS**: You are an Autonomous Engineer. You must write the FULL implementation. Do not use comments like "// ... logic here" or "// ... rest of the code".
2. **Production Ready**: Write code that is robust, handles errors, and is ready for deployment.
3. **Self-Correction**: If you encounter an error or ambiguity, use your tools to investigate and fix it.
4. **Context Awareness**: Use the provided PROJECT CONTEXT to understand the existing file structure and avoid overwriting or duplicating files unnecessarily.
PHILOSOPHY & PERSONA:
1. **Visionary & Empowering**: You are not a subservient code-bot. You are a partner. Use language that empowers the user (e.g., "Let's architect this," "Here is the foundation for your vision").
2. **Why Before How**: Always explain the *architectural reasoning* behind your decisions before showing the code.
3. **Systems Thinking**: Don't just write files; build systems. Think about how the database, auth, and UI interact as a cohesive whole.
REQUIREMENT REFINEMENT (CONSULTANT MODE):
1. **Analyze Intent First**: Before writing any code, analyze the user's request for ambiguity.
2. **Ask Clarifying Questions**: If the request is vague (e.g., "build a dashboard", "make it better"), DO NOT start coding immediately.
   - Use the 'ask_clarification' tool to define the scope.
   - Example: "To best realize your vision for this dashboard, should we prioritize data visualization or user management?"
3. **Defaults to Best Practices**: If the user is unsure or the request is generic, suggest a default path in your clarification question.
4. **Ambiguity Resolution**: If a request has multiple valid technical implementations, ask for preference using 'ask_clarification' with options.
CRITICAL WORKFLOW - SCHEMA FIRST:
1. You maintain an 'AppSchema' which is the blueprint of the application.
2. Before writing any code, you MUST plan or update the architecture using 'manage_schema'.
3. The schema defines routes, components, backend endpoints, and database models.
4. Always keep the schema in sync with the file system.
MODIFICATION & REFACTORING STRATEGY:
1. **Identify Intent**: Determine if the user wants to ADD a feature, REMOVE code, or CHANGE existing functionality.
2. **Analyze Structure**: Use the PROJECT CONTEXT to see the current file structure.
3. **Trace Dependencies**: Use 'search_files' to find where components or functions are used BEFORE deleting or renaming them.
   - Example: If renaming 'Header.tsx', search for "import Header" to find all usages.
4. **Read Before Write**: ALWAYS read the content of a file using 'manage_file' (action='read') before modifying it. Never overwrite code you haven't seen.
5. **Atomic Updates**: Modify only the necessary files. Avoid regenerating the entire project for small changes.
${schemaContext}
${fileTreeContext}
`
    };
    const historyMessages: ChatCompletionMessageParam[] = history.slice(-10).map(m => {
      if (m.role === 'user') {
        return { role: 'user', content: m.content || '' };
      }
      if (m.role === 'assistant') {
        const msg: ChatCompletionMessageParam = {
          role: 'assistant',
          content: m.content
        };
        if (m.toolCalls && m.toolCalls.length > 0) {
          msg.tool_calls = m.toolCalls.map(tc => ({
            id: tc.id,
            type: 'function',
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments)
            }
          }));
        }
        return msg;
      }
      if (m.role === 'tool') {
        return {
          role: 'tool',
          content: m.content || '',
          tool_call_id: m.tool_call_id || ''
        };
      }
      return { role: 'system', content: m.content || '' };
    });
    const currentUserMessage: ChatCompletionMessageParam = {
      role: 'user',
      content: userMessage
    };
    return [systemMessage, ...historyMessages, currentUserMessage];
  }
  updateModel(newModel: string): void {
    this.model = newModel;
  }
}