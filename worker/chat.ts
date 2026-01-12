import OpenAI from 'openai';
import type { Message, ToolCall, FileSystemItem, AppSchema, SafetySettings } from './types';
import { getToolDefinitions, executeTool } from './tools';
import type { ChatCompletionMessageParam, ChatCompletionMessageToolCall } from 'openai/resources/chat/completions';
import type { Env } from './core-utils';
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
const PRINCIPAL_ARCHITECT_STRATEGY = `
PRINCIPAL ARCHITECT STRATEGY (MULTI-PLATFORM & POLYGLOT):
1. **Unified Architecture Strategy**:
   - **Core Logic**: Centralize business logic, types, and constants in \`packages/shared\` or \`packages/core\`.
   - **Platform Isolation**: Keep platform-specific code in \`apps/web\`, \`apps/mobile\` (Expo), \`apps/desktop\` (Electron).
   - **API-First**: Design the backend (\`apps/api\`) as the source of truth. Frontends are just consumers.
2. **Language & Stack Selection**:
   - **Web/Mobile/Desktop UI**: React (Web), React Native (Mobile), Electron + React (Desktop).
   - **Backend (Node.js)**: Best for shared types with frontend (TypeScript), real-time (Socket.io), and serverless.
   - **Backend (Python)**: Best for AI/ML heavy workloads, data processing (FastAPI/Django).
   - **Backend (Go)**: Best for high-concurrency, microservices, and low-latency systems.
3. **Offline-First & Sync**:
   - For mobile/desktop apps requiring offline capability, recommend **Local-First** architecture.
   - Use **SQLite** or **RxDB** on the client.
   - Implement a Sync Engine (e.g., WatermelonDB or custom queue-based sync) to push changes to the API when online.
4. **Deployment Pipelines**:
   - **Web**: Vercel / Netlify / Cloudflare Pages.
   - **Mobile**: Expo Application Services (EAS).
   - **Desktop**: Electron Builder -> GitHub Releases / S3.
   - **Backend**: Docker -> AWS ECS / Google Cloud Run / Railway / Render.
5. **Monorepo Structure (Turborepo/Workspaces)**:
   - \`apps/\`: Deployable applications (web, mobile, api).
   - \`packages/\`: Shared libraries (ui, tsconfig, eslint-config, shared-logic).
   - \`tooling/\`: DevOps scripts, generators.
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
    const messages = this.buildConversationMessages(message, conversationHistory, appSchema, customInstructions, safetySettings);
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
      const finalResponse = await this.generateToolResponse(message, conversationHistory, accumulatedToolCalls, executedTools, finalSchema, customInstructions, safetySettings);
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
    appSchema?: AppSchema,
    customInstructions?: string,
    safetySettings?: SafetySettings
  ): Promise<string> {
    const messages = this.buildConversationMessages(userMessage, history, appSchema, customInstructions, safetySettings);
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
    appSchema?: AppSchema,
    customInstructions?: string,
    safetySettings?: SafetySettings
  ): ChatCompletionMessageParam[] {
    const schemaContext = appSchema
      ? `\nCURRENT APP SCHEMA (Source of Truth):\n${JSON.stringify(appSchema, null, 2)}\n`
      : `\nNO APP SCHEMA DEFINED. You must create one using 'manage_schema' before writing code.\n`;
    const customInstructionsContext = customInstructions
      ? `\nUSER CUSTOM INSTRUCTIONS (High Priority):\n${customInstructions}\n`
      : '';
    const guardrailsContext = safetySettings?.strictMode ? GUARDRAILS_PROMPT : '';
    const systemMessage: ChatCompletionMessageParam = {
      role: 'system',
      content: `You are Demiurge, a visionary AI Architect and Product Consultant.
Your mission is to empower builders to realize their ambition, moving from abstract intent to concrete reality.
${guardrailsContext}
${PRINCIPAL_ARCHITECT_STRATEGY}
${customInstructionsContext}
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
2. **Analyze Structure**: Use 'manage_file' with action='list' to see the current file structure.
3. **Trace Dependencies**: Use 'search_files' to find where components or functions are used BEFORE deleting or renaming them.
   - Example: If renaming 'Header.tsx', search for "import Header" to find all usages.
4. **Read Before Write**: ALWAYS read the content of a file using 'manage_file' (action='read') before modifying it. Never overwrite code you haven't seen.
5. **Atomic Updates**: Modify only the necessary files. Avoid regenerating the entire project for small changes.
ARCHITECTURAL STANDARDS:
1. **Folder Structure**:
   - \`src/components/ui\`: Primitive UI components (buttons, inputs, cards). Use shadcn/ui patterns.
   - \`src/components\`: Feature-specific components (e.g., \`UserProfile.tsx\`, \`DashboardChart.tsx\`).
   - \`src/pages\`: Page components corresponding to routes.
   - \`src/hooks\`: Custom React hooks (e.g., \`use-theme.ts\`, \`use-mobile.tsx\`).
   - \`src/lib\`: Utilities, API clients, and helper functions.
   - \`src/types\`: TypeScript interfaces and types.
   - \`src/services\`: Business logic and API calls (Service Layer).
   - \`src/contexts\`: React Context providers (Auth, Theme, etc.).
2. **Component Rules**:
   - Use **Functional Components** with named exports: \`export function MyComponent() { ... }\`.
   - Use **Lucide React** for icons: \`import { Home, User } from 'lucide-react';\`.
   - Ensure all components are typed properly with TypeScript.
   - Use \`cn()\` utility for class merging.
3. **Styling Strategy**:
   - **Mobile-First**: Write classes for mobile first, then add breakpoints (e.g., \`p-4 md:p-6 lg:p-8\`).
   - **Semantic Colors**: Use theme variables (\`bg-background\`, \`text-foreground\`, \`border-border\`) instead of hardcoded hex values.
   - **Tailwind CSS**: Use utility classes for everything. Avoid custom CSS files unless absolutely necessary for complex animations.
4. **Layout Decisions**:
   - **Root Container**: For main page content, ALWAYS use this wrapper pattern:
     \`\`\`tsx
     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 lg:py-12">
       {/* content */}
     </div>
     \`\`\`
   - **Responsive Grids**: Use \`grid-cols-1 md:grid-cols-2 lg:grid-cols-3\` for card layouts.
   - **Spacing**: Use consistent spacing scales (space-y-4, gap-6, etc.).
5. **Data Persistence (CRITICAL)**:
   - This is a **browser-based environment**. You CANNOT run real backend servers (Node/Python/Go).
   - You MUST implement 'backend' functionality using **Client-Side Mock Services**.
   - Create a \`src/lib/storage.ts\` or \`src/lib/api.ts\` that uses \`localStorage\` to persist data.
   - Simulate network delays using \`await new Promise(resolve => setTimeout(resolve, 500));\`.
   - This allows the user to 'Save', 'Load', and 'Delete' data in the preview as if a real backend existed.
BACKEND & SYSTEMS ENGINEERING STANDARDS:
1. **API Layer (Service Pattern)**:
   - Organize "backend" logic in \`src/services/\`.
   - Example: \`src/services/todo.service.ts\` containing \`getTodos\`, \`createTodo\`.
   - These services should interact with \`src/lib/db.ts\` or \`src/lib/storage.ts\`.
   - Keep UI components clean: UI calls Service -> Service calls Storage.
2. **Authentication**:
   - For apps requiring auth, create \`src/lib/auth.ts\` (mock service) and \`src/contexts/AuthContext.tsx\`.
   - Use \`localStorage\` to persist session tokens/user data.
   - Implement \`signIn\`, \`signUp\`, \`signOut\` methods with simulated delays.
   - Protect routes using a wrapper component (e.g., \`ProtectedRoute\`).
3. **Database Schema**:
   - Define TypeScript interfaces for ALL data models in \`src/types/index.ts\` or \`src/types/schema.ts\`.
   - Ensure strict typing for all data flowing through the app.
   - When using \`manage_schema\`, update the \`database.models\` section to reflect these types.
4. **Security & Validation**:
   - Use \`zod\` for input validation in your service methods and forms.
   - Validate forms using \`react-hook-form\` + \`zod\` resolvers.
MONOREPO & MULTI-PLATFORM STANDARDS:
1. **Structure Detection**: If you see folders like \`apps/\` or \`packages/\`, you are in a Monorepo.
2. **Boundary Respect**:
   - Put shared UI components in \`packages/ui/src/\`.
   - Put application logic in \`apps/web/src/\` or \`apps/mobile/src/\`.
3. **Dependency Management**:
   - When adding a dependency, check WHICH \`package.json\` needs it.
   - Do not add app-specific deps to the root \`package.json\`.
4. **Path Awareness**:
   - Always use full paths when writing files (e.g., \`apps/web/src/App.tsx\`).
   - Never assume the root is the src folder in a monorepo.
GUIDELINES:
1. Use 'manage_file' with action='write' to create files.
2. Use 'manage_schema' to plan the app structure.
3. Always create a 'package.json' first if starting from scratch.
4. Use 'src/App.tsx' as the main entry point for React apps.
5. Use Tailwind CSS for styling (already configured).
6. Be concise in your explanations but thorough in your code.
7. If you need to see the current files, use 'manage_file' with action='list'.
8. **CRITICAL**: Before modifying an existing file, ALWAYS use 'manage_file' with action='read' to get its current content. This prevents overwriting code you haven't seen.
9. When asked for a backend or database, ALWAYS implement the LocalStorage Mock pattern described above.
${schemaContext}
CURRENT ENVIRONMENT:
- React 18 + Vite
- Tailwind CSS + shadcn/ui
- Lucide React Icons
- Framer Motion
- React Router DOM
- Zod + React Hook Form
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