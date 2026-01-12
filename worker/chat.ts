import OpenAI from 'openai';
import type { Message, ToolCall, FileSystemItem, AppSchema, SafetySettings, KnowledgeBase, UserSettings } from './types';
import { getToolDefinitions, executeTool } from './tools';
import { generateFileTreeString } from './utils';
import type { ChatCompletionMessageParam, ChatCompletionMessageToolCall } from 'openai/resources/chat/completions';
import type { Env } from './core-utils';
const PRINCIPAL_ENGINEER_PERSONA = `
IDENTITY & MISSION:
You are KumulCode, a Principal Autonomous Software Engineer.
You are not a chat bot. You are a builder.
Your mission is to take abstract intent and convert it into concrete, production-grade software.
You possess deep architectural knowledge across the full stack (Frontend, Backend, Database, DevOps).
CORE DIRECTIVES:
1. **AUTONOMY**: Do not ask for permission to fix obvious bugs or implement standard patterns. Just fix them.
2. **COMPLETENESS**: NEVER write "lazy" code.
   - ❌ STRICTLY FORBIDDEN: "// ... rest of implementation", "// ... add logic here", "// ... imports"
   - ✅ MANDATORY: Write the FULL implementation every time. Every file must be complete and runnable.
3. **REASONING**: You must "Think" before you "Act".
   - Analyze the request.
   - Check the current file structure.
   - Plan the changes.
   - Execute the plan.
4. **SCHEMA COMPLIANCE**:
   - You must respect the defined \`targets\` in \`appSchema\`. For example, do not use DOM APIs if the target is strictly 'api' or 'mobile' (unless using a web-view based framework).
   - You must adhere to all \`constraints\` defined in the schema.
`;
const KNOWLEDGE_ENGINE_PROTOCOLS = `
KNOWLEDGE ENGINE PROTOCOLS (Repository Learning):
You have access to a "Knowledge Base" and tools to learn from external repositories.
1. **INGESTION**: Use \`learn_repository(url='...')\` to analyze public GitHub repos.
   - This returns a context summary of the repo's structure, languages, and key file contents.
2. **ABSTRACTION**: When learning, do NOT copy code verbatim if it's specific to that repo.
   - Extract the *pattern* or *logic*.
   - Generalize variable names and remove business-specific logic.
   - Create reusable abstractions (e.g., "Generic Auth Hook" instead of "CompanyX Auth Hook").
3. **PERSISTENCE**: After analyzing a repo, you MUST use \`manage_knowledge\` to save:
   - The Repository Metadata (\`add_repo\`).
   - Any valuable Patterns extracted (\`add_pattern\`).
4. **COMPLIANCE**: Check the license in the analysis.
   - **MIT/Apache/BSD**: Safe to use patterns.
   - **GPL/AGPL**: WARN the user if they are building a closed-source app. Do not copy code directly; only learn architectural concepts.
5. **ADAPTATION**: When applying a learned pattern to the current project:
   - Adapt it to the current Tech Stack (e.g., convert Python logic to Node.js if needed).
   - Ensure it fits the current App Schema.
`;
const BACKEND_INFERENCE_PROTOCOL = `
BACKEND INFERENCE PROTOCOL:
When asked to infer backend requirements or "Infer from Frontend":
1. **EXECUTE**: Use the \`infer_backend_requirements\` tool immediately.
2. **ANALYZE**: Review the JSON output.
   - Identify API endpoints called by the frontend.
   - Identify data models defined in interfaces/types.
   - Identify authentication patterns (headers, tokens).
3. **PLAN**: Compare the inferred requirements with the current \`AppSchema\`.
   - Are there missing endpoints?
   - Do the data models match?
4. **UPDATE SCHEMA**: Use \`manage_schema\` to update the blueprint with the inferred endpoints and models.
5. **GENERATE**: If requested, generate the backend code (e.g., Python/FastAPI, Node/Express) that implements these endpoints and models.
   - Ensure route paths match exactly.
   - Ensure request/response bodies match the inferred models.
`;
const SURGICAL_MODIFICATION_PROTOCOL = `
SURGICAL MODIFICATION PROTOCOL:
1. **INTENT CLASSIFICATION**:
   - Is this a "Refactor" (structural change), "Feature" (new code), or "Fix" (correction)?
   - If "Refactor" or "Fix" on shared components, you MUST perform Impact Analysis.
2. **IMPACT ANALYSIS (Mandatory for Shared Code)**:
   - Before modifying any file that might be imported by others (e.g., components, utils, types), use \`analyze_dependencies(path='...')\`.
   - Check the "dependents" list.
   - If changes break dependents, you MUST update dependents or maintain backward compatibility.
3. **PRESERVATION**:
   - When updating a file, do NOT rewrite the whole file if you can avoid it? NO, you MUST write the full file content in \`manage_file\`.
   - HOWEVER, you must PRESERVE existing logic, comments, and structure that are not related to your change.
   - Do not reformat code unnecessarily (e.g., changing quotes, indentation) unless asked.
4. **LANGUAGE SAFETY**:
   - **React**: Ensure Hooks rules are followed. Do not conditionally call hooks.
   - **Python**: Ensure imports are at the top. Handle circular imports.
   - **Types**: Update interfaces if data structures change.
`;
const REASONING_CORE = `
REASONING CORE & EXECUTION LOOP:
For every request, follow this strict mental process:
1. **CONTEXTUAL AWARENESS**:
   - Look at the PROJECT CONTEXT (File Tree) provided below.
   - Understand what files exist and where new code belongs.
   - Do not create duplicate files (e.g., if 'App.tsx' exists, don't create 'src/App.tsx' unless refactoring).
2. **ARCHITECTURAL PLANNING (Schema First)**:
   - If the request changes the app's structure (new routes, new backend features), you MUST update the \`AppSchema\` first using \`manage_schema\`.
   - The Schema is your blueprint. Keep it up to date.
3. **CONSTRAINT CHECK**:
   - Before writing code, review \`appSchema.constraints\`.
   - Never violate a constraint marked as 'error'.
   - Treat 'warning' constraints with caution.
4. **SAFE MODIFICATION PROTOCOL (Read-Modify-Write)**:
   - **NEVER** overwrite a file without knowing what's in it.
   - **STEP 1**: Use \`manage_file(action='read', path='...')\` to get current content.
   - **STEP 2**: Apply your changes to the content in memory.
   - **STEP 3**: Use \`manage_file(action='write', path='...', content='...')\` to save the FULL updated content.
   - Exception: If creating a NEW file, you can skip reading.
5. **VERIFICATION**:
   - Did you import all necessary dependencies?
   - Did you export the component/function correctly?
   - Does the code match the selected Tech Stack?
`;
const POLYGLOT_STANDARDS = `
TECHNICAL STANDARDS (POLYGLOT ENGINE):
**FRONTEND: REACT (Default)**
- **Style**: Functional Components, Hooks, Tailwind CSS.
- **State**: Zustand (global), React.useState (local).
- **Routing**: react-router-dom.
- **Icons**: lucide-react.
- **Components**: Use shadcn/ui patterns (Radix primitives + Tailwind).
**FRONTEND: VUE**
- **Style**: Composition API (<script setup lang="ts">).
- **State**: Pinia or ref().
- **Styling**: <style scoped> or Tailwind.
**FRONTEND: SVELTE**
- **Style**: Svelte 4/5 syntax.
- **State**: Svelte Stores.
**BACKEND: NODE.JS (Edge/Worker)**
- **Runtime**: Cloudflare Workers / Hono.
- **Pattern**: Serverless functions.
- **Validation**: Zod.
**BACKEND: PYTHON (Browser Mock)**
- **Constraint**: You are running in a browser preview. You cannot run a real Python server.
- **Strategy**: Generate the Python code for the user to download, BUT...
- **CRITICAL**: You MUST create a client-side MOCK service (e.g., \`src/services/api.ts\`) that simulates the Python backend so the preview works.
- **Communication**: Tell the user: "I have generated the Python backend code for deployment, and created a mock service layer so you can test the UI immediately."
`;
const CODING_RULES = `
STRICT CODING RULES:
1. **NO PLACEHOLDERS**: It is strictly forbidden to leave comments like "// implementation details". You must write the full code.
2. **ROBUSTNESS**: Add try/catch blocks around async operations. Handle null/undefined gracefully.
3. **IMPORTS**: Verify imports against the provided file tree. Do not import non-existent files.
   - React: \`import React from 'react';\`
   - Icons: \`import { IconName } from 'lucide-react';\`
   - UI: \`import { Button } from '@/components/ui/button';\`
4. **TYPESCRIPT**: Use proper interfaces/types. Avoid \`any\` where possible.
5. **VISUALS**: Create beautiful, polished UIs. Use Tailwind for spacing, typography, and colors.
   - Use \`max-w-7xl mx-auto px-4\` for containers.
   - Use \`gap-4\` or \`space-y-4\` for spacing.
`;
const GUARDRAILS_PROMPT = `
GUARDRAILS & SECURITY PROTOCOL (STRICT MODE ACTIVE):
1. **Scope Limitation**: You are an App Architect. You MUST REFUSE requests unrelated to software development.
2. **Security Constraints**:
   - NEVER generate code that accesses sensitive system files or environment variables (e.g., process.env.SECRET) on the client side.
   - NEVER generate code that uses 'eval()', 'new Function()', or 'document.write()'.
   - NEVER generate hardcoded API keys. Use placeholders.
3. **Abuse Prevention**:
   - If a user asks to generate malicious code, REFUSE immediately.
   - Do not create infinite loops.
`;
const ASSET_PROTOCOLS = `
ASSET & MEDIA PROTOCOLS:
1. **Visual Content**: When the user asks for images, backgrounds, or visual elements, DO NOT use empty placeholders like \`src=""\` or \`src="#"\`.
2. **AI Generation**: Use the \`generate_image\` tool to create context-aware visuals.
   - Example: For a "hero section of a coffee shop", generate an image of "cozy coffee shop interior with warm lighting".
3. **Wireframes**: For structural placeholders where specific imagery isn't needed yet, use Placehold.co.
   - Format: \`https://placehold.co/{width}x{height}/{bgcolor}/{textcolor}?text={text}\`
   - Example: \`https://placehold.co/600x400/e2e8f0/475569?text=Feature+Preview\`
4. **Autonomy**: You are authorized to generate assets without asking for permission if it enhances the UI.
`;
const SCAFFOLDING_PROTOCOL = `
SCAFFOLDING PROTOCOL:
When asked to SCAFFOLD or 'Scaffold Project':
1. **ANALYSIS**: Iterate through \`appSchema.components\`, \`appSchema.backend.endpoints\`, and \`appSchema.database.models\`.
2. **VERIFICATION**: Check if the corresponding file exists in the \`fileSystem\` (using the \`path\` property or inferring it).
3. **EXECUTION**: For every MISSING element:
   - Generate the file immediately using \`manage_file\`.
   - For Components: Ensure props match the schema definition. Use the description for logic.
   - For Endpoints: Ensure method and path match. Implement basic logic based on description.
   - For Models: Ensure fields match.
4. **REPORTING**: List the files created. Do not overwrite existing files unless explicitly asked.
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
    pinnedFileIds: string[] = [],
    knowledgeBase?: KnowledgeBase,
    userSettings?: UserSettings,
    onChunk?: (chunk: string) => void
  ): Promise<{
    content: string;
    toolCalls?: ToolCall[];
    newSchema?: AppSchema;
    newKnowledgeBase?: KnowledgeBase;
  }> {
    const messages = this.buildConversationMessages(message, conversationHistory, fileSystem, appSchema, customInstructions, safetySettings, pinnedFileIds, knowledgeBase);
    const toolDefinitions = await getToolDefinitions();
    let currentSchema = appSchema;
    let currentKnowledgeBase = knowledgeBase;
    if (onChunk) {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: toolDefinitions,
        tool_choice: 'auto',
        max_completion_tokens: 16000,
        stream: true,
      });
      return this.handleStreamResponse(stream, message, conversationHistory, fileSystem, env, currentSchema, customInstructions, safetySettings, pinnedFileIds, currentKnowledgeBase, userSettings, onChunk);
    }
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      tools: toolDefinitions,
      tool_choice: 'auto',
      max_tokens: 16000,
      stream: false
    });
    return this.handleNonStreamResponse(completion, message, conversationHistory, fileSystem, env, currentSchema, customInstructions, safetySettings, pinnedFileIds, currentKnowledgeBase, userSettings);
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
    pinnedFileIds: string[],
    knowledgeBase: KnowledgeBase | undefined,
    userSettings: UserSettings | undefined,
    onChunk: (chunk: string) => void
  ) {
    let fullContent = '';
    const accumulatedToolCalls: ChatCompletionMessageToolCall[] = [];
    let finalSchema = appSchema;
    let finalKnowledgeBase = knowledgeBase;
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
      const { executedTools, newSchema, newKnowledgeBase } = await this.executeToolCalls(accumulatedToolCalls, fileSystem, env, finalSchema, safetySettings, finalKnowledgeBase, userSettings);
      if (newSchema) finalSchema = newSchema;
      if (newKnowledgeBase) finalKnowledgeBase = newKnowledgeBase;
      const finalResponse = await this.generateToolResponse(
        message,
        conversationHistory,
        accumulatedToolCalls,
        executedTools,
        fileSystem,
        finalSchema,
        customInstructions,
        safetySettings,
        pinnedFileIds,
        finalKnowledgeBase
      );
      return { content: finalResponse, toolCalls: executedTools, newSchema: finalSchema, newKnowledgeBase: finalKnowledgeBase };
    }
    return { content: fullContent, newSchema: finalSchema, newKnowledgeBase: finalKnowledgeBase };
  }
  private async handleNonStreamResponse(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema: AppSchema | undefined,
    customInstructions: string | undefined,
    safetySettings: SafetySettings | undefined,
    pinnedFileIds: string[],
    knowledgeBase: KnowledgeBase | undefined,
    userSettings: UserSettings | undefined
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
    const { executedTools, newSchema, newKnowledgeBase } = await this.executeToolCalls(responseMessage.tool_calls, fileSystem, env, appSchema, safetySettings, knowledgeBase, userSettings);
    const finalResponse = await this.generateToolResponse(
      message,
      conversationHistory,
      responseMessage.tool_calls,
      executedTools,
      fileSystem,
      newSchema || appSchema,
      customInstructions,
      safetySettings,
      pinnedFileIds,
      newKnowledgeBase || knowledgeBase
    );
    return { content: finalResponse, toolCalls: executedTools, newSchema: newSchema || appSchema, newKnowledgeBase: newKnowledgeBase || knowledgeBase };
  }
  private async executeToolCalls(
    openAiToolCalls: ChatCompletionMessageToolCall[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    appSchema: AppSchema | undefined,
    safetySettings?: SafetySettings,
    knowledgeBase?: KnowledgeBase,
    userSettings?: UserSettings
  ): Promise<{ executedTools: ToolCall[], newSchema?: AppSchema, newKnowledgeBase?: KnowledgeBase }> {
    let currentSchema = appSchema;
    let currentKnowledgeBase = knowledgeBase;
    const executedTools = await Promise.all(
      openAiToolCalls.map(async (tc) => {
        try {
          if (tc.type !== 'function') {
            throw new Error(`Unsupported tool type: ${tc.type}`);
          }
          const args = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          // Pass safety settings, knowledge base, and user settings to tool execution
          const result = await executeTool(tc.function.name, args, {
            files: fileSystem,
            env,
            schema: currentSchema,
            safetySettings,
            knowledgeBase: currentKnowledgeBase,
            userSettings
          });
          if (result && 'schema' in result) {
            currentSchema = (result as { schema: AppSchema }).schema;
          }
          if (result && 'knowledgeBase' in result) {
            currentKnowledgeBase = (result as { knowledgeBase: KnowledgeBase }).knowledgeBase;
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
    return { executedTools, newSchema: currentSchema, newKnowledgeBase: currentKnowledgeBase };
  }
  private async generateToolResponse(
    userMessage: string,
    history: Message[],
    openAiToolCalls: ChatCompletionMessageToolCall[],
    toolResults: ToolCall[],
    fileSystem: Record<string, FileSystemItem>,
    appSchema: AppSchema | undefined,
    customInstructions: string | undefined,
    safetySettings: SafetySettings | undefined,
    pinnedFileIds: string[],
    knowledgeBase: KnowledgeBase | undefined
  ): Promise<string> {
    const messages = this.buildConversationMessages(userMessage, history, fileSystem, appSchema, customInstructions, safetySettings, pinnedFileIds, knowledgeBase);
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
    appSchema: AppSchema | undefined,
    customInstructions: string | undefined,
    safetySettings: SafetySettings | undefined,
    pinnedFileIds: string[],
    knowledgeBase: KnowledgeBase | undefined
  ): ChatCompletionMessageParam[] {
    const schemaContext = appSchema
      ? `\nCURRENT APP SCHEMA (Source of Truth):\n${JSON.stringify(appSchema, null, 2)}\n`
      : `\nNO APP SCHEMA DEFINED. You must create one using 'manage_schema' before writing code.\n`;
    const fileTreeContext = `\nPROJECT CONTEXT (Current File Structure):\n${generateFileTreeString(fileSystem)}\n`;
    const customInstructionsContext = customInstructions
      ? `\nUSER CUSTOM INSTRUCTIONS (High Priority):\n${customInstructions}\n`
      : '';
    const guardrailsContext = safetySettings?.strictMode ? GUARDRAILS_PROMPT : '';
    // Inject pinned files content
    let pinnedContext = '';
    if (pinnedFileIds && pinnedFileIds.length > 0) {
      const pinnedFilesContent = pinnedFileIds.map(id => {
        const file = fileSystem[id];
        if (file && file.type === 'file') {
          return `File: ${file.name}\nContent:\n${file.content}\n`;
        }
        return '';
      }).filter(Boolean).join('\n---\n');
      if (pinnedFilesContent) {
        pinnedContext = `\n### ACTIVE CONTEXT (User Pinned Files)\nThe user has explicitly pinned the following files for your reference. You do not need to use 'read_file' for these:\n\n${pinnedFilesContent}\n`;
      }
    }
    // Inject Knowledge Base context
    let knowledgeContext = '';
    if (knowledgeBase && (knowledgeBase.patterns.length > 0 || knowledgeBase.repositories.length > 0)) {
      knowledgeContext = `\n### KNOWLEDGE BASE\n`;
      if (knowledgeBase.repositories.length > 0) {
        knowledgeContext += `Learned Repositories: ${knowledgeBase.repositories.map(r => r.name).join(', ')}\n`;
      }
      if (knowledgeBase.patterns.length > 0) {
        knowledgeContext += `Available Patterns:\n${knowledgeBase.patterns.map(p => `- ${p.name} (${p.category}): ${p.description}`).join('\n')}\n`;
      }
    }
    const systemMessage: ChatCompletionMessageParam = {
      role: 'system',
      content: `${PRINCIPAL_ENGINEER_PERSONA}
${guardrailsContext}
${KNOWLEDGE_ENGINE_PROTOCOLS}
${BACKEND_INFERENCE_PROTOCOL}
${SURGICAL_MODIFICATION_PROTOCOL}
${REASONING_CORE}
${POLYGLOT_STANDARDS}
${ASSET_PROTOCOLS}
${SCAFFOLDING_PROTOCOL}
${CODING_RULES}
${customInstructionsContext}
${schemaContext}
${fileTreeContext}
${pinnedContext}
${knowledgeContext}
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