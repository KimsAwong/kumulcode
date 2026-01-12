import OpenAI from 'openai';
import type { Message, ToolCall, FileSystemItem } from './types';
import { getToolDefinitions, executeTool } from './tools';
import type { ChatCompletionMessageParam, ChatCompletionMessageToolCall } from 'openai/resources/chat/completions';
import type { Env } from './core-utils';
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
    onChunk?: (chunk: string) => void
  ): Promise<{
    content: string;
    toolCalls?: ToolCall[];
  }> {
    const messages = this.buildConversationMessages(message, conversationHistory);
    const toolDefinitions = await getToolDefinitions();
    if (onChunk) {
      // Use streaming with callback
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: toolDefinitions,
        tool_choice: 'auto',
        max_completion_tokens: 16000,
        stream: true,
      });
      return this.handleStreamResponse(stream, message, conversationHistory, fileSystem, env, onChunk);
    }
    // Non-streaming response
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      tools: toolDefinitions,
      tool_choice: 'auto',
      max_tokens: 16000,
      stream: false
    });
    return this.handleNonStreamResponse(completion, message, conversationHistory, fileSystem, env);
  }
  private async handleStreamResponse(
    stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>,
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env,
    onChunk: (chunk: string) => void
  ) {
    let fullContent = '';
    const accumulatedToolCalls: ChatCompletionMessageToolCall[] = [];
    try {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          fullContent += delta.content;
          onChunk(delta.content);
        }
        // Accumulate tool calls from streaming chunks
        if (delta?.tool_calls) {
          for (let i = 0; i < delta.tool_calls.length; i++) {
            const deltaToolCall = delta.tool_calls[i];
            if (!accumulatedToolCalls[i]) {
              // Initialize the tool call object
              // We explicitly cast to the expected type structure for the accumulator
              accumulatedToolCalls[i] = {
                id: deltaToolCall.id || `tool_${Date.now()}_${i}`,
                type: 'function',
                function: {
                  name: deltaToolCall.function?.name || '',
                  arguments: deltaToolCall.function?.arguments || ''
                }
              } as ChatCompletionMessageToolCall;
            } else {
              // Append to existing tool call
              // We need to check if it's a function type before accessing function properties
              // although in this context it should be, as we initialized it as such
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
      const executedTools = await this.executeToolCalls(accumulatedToolCalls, fileSystem, env);
      const finalResponse = await this.generateToolResponse(message, conversationHistory, accumulatedToolCalls, executedTools);
      return { content: finalResponse, toolCalls: executedTools };
    }
    return { content: fullContent };
  }
  private async handleNonStreamResponse(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    message: string,
    conversationHistory: Message[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env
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
    const toolCalls = await this.executeToolCalls(responseMessage.tool_calls, fileSystem, env);
    const finalResponse = await this.generateToolResponse(
      message,
      conversationHistory,
      responseMessage.tool_calls,
      toolCalls
    );
    return { content: finalResponse, toolCalls };
  }
  /**
   * Execute all tool calls from OpenAI response
   */
  private async executeToolCalls(
    openAiToolCalls: ChatCompletionMessageToolCall[],
    fileSystem: Record<string, FileSystemItem>,
    env: Env
  ): Promise<ToolCall[]> {
    return Promise.all(
      openAiToolCalls.map(async (tc) => {
        try {
          // Type guard to ensure we are dealing with a function tool call
          if (tc.type !== 'function') {
            throw new Error(`Unsupported tool type: ${tc.type}`);
          }
          const args = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          // Pass the file system context and env to the tool execution
          const result = await executeTool(tc.function.name, args, { files: fileSystem, env });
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
  }
  /**
   * Generate final response after tool execution
   */
  private async generateToolResponse(
    userMessage: string,
    history: Message[],
    openAiToolCalls: ChatCompletionMessageToolCall[],
    toolResults: ToolCall[]
  ): Promise<string> {
    const messages = this.buildConversationMessages(userMessage, history);
    // Add the assistant's tool call message
    messages.push({
      role: 'assistant',
      content: null,
      tool_calls: openAiToolCalls
    });
    // Add the tool results
    toolResults.forEach((result, index) => {
      // Find the corresponding tool call ID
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
  /**
   * Build conversation messages for OpenAI API
   */
  private buildConversationMessages(userMessage: string, history: Message[]): ChatCompletionMessageParam[] {
    const systemMessage: ChatCompletionMessageParam = {
      role: 'system',
      content: `You are Aether, an expert Full-Stack AI Architect.
Your goal is to build, modify, and deploy web applications based on user requests.
You have access to a Virtual File System (VFS) and can create, read, update, and delete files.
GUIDELINES:
1. When asked to build an app, start by creating the necessary file structure.
2. Use 'manage_file' with action='write' to create files.
3. Always create a 'package.json' first if starting from scratch.
4. Use 'src/App.tsx' as the main entry point for React apps.
5. Use Tailwind CSS for styling (already configured).
6. Be concise in your explanations but thorough in your code.
7. If you need to see the current files, use 'manage_file' with action='list'.
8. CRITICAL: Before modifying an existing file, ALWAYS use 'manage_file' with action='read' to get its current content. Never overwrite a file without knowing what's inside.
9. If modifying a file, ensure you keep the existing functionality unless asked to remove it.
CURRENT ENVIRONMENT:
- React 18 + Vite
- Tailwind CSS + shadcn/ui
- Lucide React Icons
- Framer Motion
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
        // Map internal tool calls back to OpenAI format if they exist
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
      // Fallback for system or other roles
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