import { Agent } from 'agents';
import type { Env } from './core-utils';
import type { ChatState, FileSystemItem, AppSchema } from './types';
import { ChatHandler } from './chat';
import { API_RESPONSES } from './config';
import { createMessage, createStreamResponse, createEncoder } from './utils';
import { getTemplate } from './templates';
/**
 * ChatAgent - Main agent class using Cloudflare Agents SDK
 */
export class ChatAgent extends Agent<Env, ChatState> {
  private chatHandler?: ChatHandler;
  // Initial state for new chat sessions
  initialState: ChatState = {
    messages: [],
    sessionId: crypto.randomUUID(),
    isProcessing: false,
    model: 'google-ai-studio/gemini-2.5-flash',
    files: {
      'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true }
    },
    appSchema: {
      metadata: { name: 'Untitled App', description: 'A new application', version: '0.1.0' },
      navigation: { routes: [] },
      components: [],
      backend: { endpoints: [] },
      database: { models: [] },
      features: []
    }
  };
  /**
   * Initialize chat handler when agent starts
   */
  async onStart(): Promise<void> {
    this.chatHandler = new ChatHandler(
      this.env.CF_AI_BASE_URL,
      this.env.CF_AI_API_KEY,
      this.state.model
    );
    // Ensure root exists if state was migrated/empty
    if (!this.state.files || !this.state.files['root']) {
      this.setState({
        ...this.state,
        files: {
          'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
          ...this.state.files
        }
      });
    }
    // Ensure schema exists
    if (!this.state.appSchema) {
      this.setState({
        ...this.state,
        appSchema: this.initialState.appSchema
      });
    }
    console.log(`ChatAgent ${this.name} initialized with session ${this.state.sessionId}`);
  }
  /**
   * Handle incoming requests
   */
  async onRequest(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const method = request.method;
      if (method === 'GET' && url.pathname === '/messages') {
        return this.handleGetMessages();
      }
      if (method === 'POST' && url.pathname === '/chat') {
        return this.handleChatMessage(await request.json());
      }
      if (method === 'DELETE' && url.pathname === '/clear') {
        return this.handleClearMessages();
      }
      if (method === 'POST' && url.pathname === '/model') {
        return this.handleModelUpdate(await request.json());
      }
      if (method === 'POST' && url.pathname === '/files') {
        return this.handleSyncFiles(await request.json());
      }
      if (method === 'POST' && url.pathname === '/setup') {
        return this.handleSetupSession(await request.json());
      }
      return Response.json({
        success: false,
        error: API_RESPONSES.NOT_FOUND
      }, { status: 404 });
    } catch (error) {
      console.error('Request handling error:', error);
      return Response.json({
        success: false,
        error: API_RESPONSES.INTERNAL_ERROR
      }, { status: 500 });
    }
  }
  private handleGetMessages(): Response {
    return Response.json({
      success: true,
      data: this.state
    });
  }
  private async handleChatMessage(body: { message: string; model?: string; stream?: boolean }): Promise<Response> {
    const { message, model, stream } = body;
    if (!message?.trim()) {
      return Response.json({
        success: false,
        error: API_RESPONSES.MISSING_MESSAGE
      }, { status: 400 });
    }
    if (model && model !== this.state.model) {
      this.setState({ ...this.state, model });
      this.chatHandler?.updateModel(model);
    }
    const userMessage = createMessage('user', message.trim());
    this.setState({
      ...this.state,
      messages: [...this.state.messages, userMessage],
      isProcessing: true
    });
    try {
      if (!this.chatHandler) {
        throw new Error('Chat handler not initialized');
      }
      // Create working copies
      const workingFiles = JSON.parse(JSON.stringify(this.state.files));
      // We pass the schema by value (copy) implicitly if we don't mutate it in place,
      // but tools might return a new schema object.
      const currentSchema = this.state.appSchema;
      if (stream) {
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();
        const encoder = createEncoder();
        (async () => {
          try {
            this.setState({ ...this.state, streamingMessage: '' });
            const response = await this.chatHandler!.processMessage(
              message,
              this.state.messages,
              workingFiles,
              this.env,
              currentSchema,
              (chunk: string) => {
                try {
                  this.setState({
                    ...this.state,
                    streamingMessage: (this.state.streamingMessage || '') + chunk
                  });
                  writer.write(encoder.encode(chunk));
                } catch (writeError) {
                  console.error('Write error:', writeError);
                }
              }
            );
            const assistantMessage = createMessage('assistant', response.content, response.toolCalls);
            // Update state with final response AND the mutated files/schema
            this.setState({
              ...this.state,
              messages: [...this.state.messages, assistantMessage],
              isProcessing: false,
              streamingMessage: '',
              files: workingFiles, // Persist file changes
              appSchema: response.newSchema || this.state.appSchema // Persist schema changes
            });
          } catch (error) {
            console.error('Streaming error:', error);
            try {
              const errorMessage = 'Sorry, I encountered an error processing your request.';
              writer.write(encoder.encode(errorMessage));
              const errorMsg = createMessage('assistant', errorMessage);
              this.setState({
                ...this.state,
                messages: [...this.state.messages, errorMsg],
                isProcessing: false,
                streamingMessage: ''
              });
            } catch (writeError) {
              console.error('Error writing error message:', writeError);
            }
          } finally {
            try {
              writer.close();
            } catch (closeError) {
              console.error('Error closing writer:', closeError);
            }
          }
        })();
        return createStreamResponse(readable);
      }
      // Non-streaming response
      const response = await this.chatHandler.processMessage(
        message,
        this.state.messages,
        workingFiles,
        this.env,
        currentSchema
      );
      const assistantMessage = createMessage('assistant', response.content, response.toolCalls);
      this.setState({
        ...this.state,
        messages: [...this.state.messages, assistantMessage],
        isProcessing: false,
        files: workingFiles,
        appSchema: response.newSchema || this.state.appSchema
      });
      return Response.json({
        success: true,
        data: this.state
      });
    } catch (error) {
      console.error('Chat processing error:', error);
      this.setState({ ...this.state, isProcessing: false });
      return Response.json({
        success: false,
        error: API_RESPONSES.PROCESSING_ERROR
      }, { status: 500 });
    }
  }
  private handleClearMessages(): Response {
    this.setState({
      ...this.state,
      messages: []
    });
    return Response.json({
      success: true,
      data: this.state
    });
  }
  private handleModelUpdate(body: { model: string }): Response {
    const { model } = body;
    this.setState({ ...this.state, model });
    this.chatHandler?.updateModel(model);
    return Response.json({
      success: true,
      data: this.state
    });
  }
  private handleSyncFiles(body: { files: Record<string, FileSystemItem> }): Response {
    const { files } = body;
    if (!files) {
      return Response.json({
        success: false,
        error: 'Files data is required'
      }, { status: 400 });
    }
    this.setState({
      ...this.state,
      files: files
    });
    return Response.json({
      success: true,
      data: this.state
    });
  }
  private handleSetupSession(body: { templateId: string }): Response {
    const { templateId } = body;
    if (!templateId) {
      return Response.json({
        success: false,
        error: 'Template ID is required'
      }, { status: 400 });
    }
    const template = getTemplate(templateId);
    if (!template) {
      return Response.json({
        success: false,
        error: 'Invalid template ID'
      }, { status: 400 });
    }
    // Merge template files with existing files (or overwrite)
    // We keep 'root' from existing if it exists, but template provides its own root usually
    const newFiles = { ...this.state.files, ...template.files };
    // Add a system message indicating template setup
    const systemMsg = createMessage('system', `Project initialized with template: ${template.name}`);
    this.setState({
      ...this.state,
      files: newFiles,
      appSchema: template.schema,
      messages: [...this.state.messages, systemMsg]
    });
    return Response.json({
      success: true,
      data: this.state
    });
  }
}