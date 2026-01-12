import { Agent } from 'agents';
import type { Env } from './core-utils';
import type { ChatState, FileSystemItem, AppSchema, Snapshot, SafetySettings, Migration, KnowledgeBase, UserSettings, GitHubState } from './types';
import { ChatHandler } from './chat';
import { API_RESPONSES } from './config';
import { createMessage, createStreamResponse, createEncoder } from './utils';
import { getTemplate } from './templates';
const CURRENT_SCHEMA_VERSION = "1.0.0";
// Registry of all migrations
const ALL_MIGRATIONS: Migration[] = [
    // Example migration (placeholder for future use)
    /*
    {
        id: "init-v1",
        fromVersion: "0.0.0",
        toVersion: "1.0.0",
        description: "Initialize schema versioning",
        apply: (snapshot, schema) => {
            return { updatedSnapshot: snapshot, updatedAppSchema: schema };
        }
    }
    */
];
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
      pipelineStatus: 'planning',
      techStack: {
        frontend: {
          framework: 'React',
          language: 'TypeScript',
          styling: 'Tailwind CSS',
          buildTool: 'Vite',
          uiLibrary: 'shadcn/ui',
          stateManagement: 'Zustand'
        },
        backend: {
          runtime: 'Node.js',
          framework: 'Hono',
          language: 'TypeScript',
          type: 'serverless',
          apiType: 'REST'
        },
        database: {
          type: 'SQLite',
          orm: 'Drizzle',
          provider: 'D1'
        },
        infrastructure: {
          provider: 'Cloudflare Workers',
          type: 'Edge',
          deployment: 'Wrangler'
        }
      },
      // Default targets and constraints
      targets: [{ name: 'web', framework: 'React', language: 'TypeScript' }],
      constraints: [],
      auth: undefined,
      navigation: { routes: [] },
      components: [],
      backend: { endpoints: [] },
      database: { models: [] },
      features: [],
      schemaVersion: {
        currentVersion: CURRENT_SCHEMA_VERSION,
        appliedMigrations: [],
        lastMigratedAt: Date.now()
      }
    },
    snapshots: [],
    customInstructions: '',
    safetySettings: {
      strictMode: true,
      maxStepsPerSession: 100,
      allowExternalRequests: false
    },
    usage: {
      stepCount: 0,
      tokenCount: 0,
      lastReset: Date.now()
    },
    pinnedFileIds: [],
    knowledgeBase: {
      repositories: [],
      patterns: [
        {
          id: 'pattern-auth-context',
          name: 'React Auth Context',
          description: 'A robust authentication context provider with TypeScript support, loading states, and mock implementation.',
          category: 'component',
          content: `import React, { createContext, useContext, useState, useEffect } from 'react';\n\ninterface User { id: string; name: string; email: string; }\ninterface AuthState { user: User | null; isLoading: boolean; login: (email: string) => Promise<void>; logout: () => void; }\n\nconst AuthContext = createContext<AuthState | undefined>(undefined);\n\nexport function AuthProvider({ children }: { children: React.ReactNode }) {\n  const [user, setUser] = useState<User | null>(null);\n  const [isLoading, setIsLoading] = useState(true);\n\n  useEffect(() => {\n    // Check local storage or session\n    const stored = localStorage.getItem('user');\n    if (stored) setUser(JSON.parse(stored));\n    setIsLoading(false);\n  }, []);\n\n  const login = async (email: string) => {\n    setIsLoading(true);\n    // Mock login delay\n    await new Promise(r => setTimeout(r, 1000));\n    const newUser = { id: '1', name: 'User', email };\n    setUser(newUser);\n    localStorage.setItem('user', JSON.stringify(newUser));\n    setIsLoading(false);\n  };\n\n  const logout = () => {\n    setUser(null);\n    localStorage.removeItem('user');\n  };\n\n  return <AuthContext.Provider value={{ user, isLoading, login, logout }}>{children}</AuthContext.Provider>;\n}\n\nexport const useAuth = () => {\n  const context = useContext(AuthContext);\n  if (!context) throw new Error('useAuth must be used within AuthProvider');\n  return context;\n};`,
          sourceRepo: 'system',
          tags: ['react', 'auth', 'context', 'typescript']
        },
        {
          id: 'pattern-fetch-wrapper',
          name: 'Typed Fetch Wrapper',
          description: 'A generic wrapper around the Fetch API that handles JSON parsing, error checking, and TypeScript generics.',
          category: 'utility',
          content: `export async function api<T>(url: string, options?: RequestInit): Promise<T> {\n  const response = await fetch(url, {\n    ...options,\n    headers: {\n      'Content-Type': 'application/json',\n      ...options?.headers,\n    },\n  });\n\n  if (!response.ok) {\n    throw new Error(\`API Error: \${response.statusText}\`);\n  }\n\n  return response.json() as Promise<T>;\n}`,
          sourceRepo: 'system',
          tags: ['typescript', 'api', 'fetch', 'utility']
        },
        {
          id: 'pattern-use-media-query',
          name: 'useMediaQuery Hook',
          description: 'A React hook to programmatically check media queries for responsive design.',
          category: 'hook',
          content: `import { useState, useEffect } from 'react';\n\nexport function useMediaQuery(query: string): boolean {\n  const [matches, setMatches] = useState(false);\n\n  useEffect(() => {\n    const media = window.matchMedia(query);\n    if (media.matches !== matches) {\n      setMatches(media.matches);\n    }\n    const listener = () => setMatches(media.matches);\n    media.addEventListener('change', listener);\n    return () => media.removeEventListener('change', listener);\n  }, [query]);\n\n  return matches;\n}`,
          sourceRepo: 'system',
          tags: ['react', 'hook', 'responsive']
        }
      ]
    },
    userSettings: {},
    github: { branch: 'main' }
  };
  /**
   * Helper: Compare semver strings
   * Returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
   */
  private compareVersions(v1: string, v2: string): number {
    const p1 = v1.split('.').map(Number);
    const p2 = v2.split('.').map(Number);
    for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
      const n1 = p1[i] || 0;
      const n2 = p2[i] || 0;
      if (n1 > n2) return 1;
      if (n1 < n2) return -1;
    }
    return 0;
  }
  /**
   * Helper: Check if v1 is older than v2
   */
  private isVersionOlder(v1: string, v2: string): boolean {
    return this.compareVersions(v1, v2) < 0;
  }
  /**
   * Apply pending migrations to the snapshot and schema
   */
  private applyMigrations(snapshot: Snapshot, appSchema: AppSchema): { updatedSnapshot: Snapshot, updatedAppSchema: AppSchema } {
    let currentSnapshot = snapshot;
    let currentAppSchema = appSchema;
    // Initialize schemaVersion if missing (legacy data)
    if (!currentAppSchema.schemaVersion) {
        currentAppSchema.schemaVersion = {
            currentVersion: "0.0.0",
            appliedMigrations: [],
            lastMigratedAt: Date.now()
        };
    }
    // Create a local reference to ensure TS knows it's defined for the initial read
    const initialSchemaVersion = currentAppSchema.schemaVersion!;
    const appliedMigrationIds = initialSchemaVersion.appliedMigrations || [];
    const currentSchemaVersion = initialSchemaVersion.currentVersion || "0.0.0";
    // Filter and sort applicable migrations
    const migrationsToApply = ALL_MIGRATIONS.filter(migration =>
      !appliedMigrationIds.includes(migration.id) &&
      this.isVersionOlder(currentSchemaVersion, migration.fromVersion) &&
      !this.isVersionOlder(CURRENT_SCHEMA_VERSION, migration.toVersion) // Don't apply future migrations
    ).sort((a, b) => this.compareVersions(a.fromVersion, b.fromVersion));
    // Apply migrations sequentially
    for (const migration of migrationsToApply) {
      console.log(`Applying migration: ${migration.id} (${migration.description})`);
      try {
        const result = migration.apply(currentSnapshot, currentAppSchema);
        currentSnapshot = result.updatedSnapshot;
        currentAppSchema = result.updatedAppSchema;
        appliedMigrationIds.push(migration.id);
        // Update version info after successful migration
        currentAppSchema.schemaVersion = {
            currentVersion: migration.toVersion,
            appliedMigrations: appliedMigrationIds,
            lastMigratedAt: Date.now()
        };
      } catch (error) {
        console.error(`Migration ${migration.id} failed:`, error);
        // Stop applying further migrations on error to prevent inconsistent state
        break;
      }
    }
    // Ensure schemaVersion is present before final check (TS safety)
    if (!currentAppSchema.schemaVersion) {
        currentAppSchema.schemaVersion = {
            currentVersion: "0.0.0",
            appliedMigrations: appliedMigrationIds,
            lastMigratedAt: Date.now()
        };
    }
    // Ensure final schema version is set to current if we are up to date
    if (this.isVersionOlder(currentAppSchema.schemaVersion.currentVersion, CURRENT_SCHEMA_VERSION)) {
      currentAppSchema.schemaVersion = {
        currentVersion: CURRENT_SCHEMA_VERSION,
        appliedMigrations: appliedMigrationIds,
        lastMigratedAt: Date.now()
      };
    }
    return { updatedSnapshot: currentSnapshot, updatedAppSchema: currentAppSchema };
  }
  /**
   * Initialize chat handler when agent starts
   */
  async onStart(): Promise<void> {
    this.chatHandler = new ChatHandler(
      this.env.CF_AI_BASE_URL,
      this.env.CF_AI_API_KEY,
      this.state.model
    );
    // Ensure state migration for existing sessions
    const updates: Partial<ChatState> = {};
    if (!this.state.files || !this.state.files['root']) {
      updates.files = {
        'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
        ...(this.state.files || {})
      };
    }
    // Schema Migration: Ensure techStack exists
    if (!this.state.appSchema) {
      updates.appSchema = this.initialState.appSchema;
    } else {
      // Ensure new fields exist in old schemas
      const currentSchema = this.state.appSchema;
      const schemaUpdates: Partial<AppSchema> = {};
      if (!currentSchema.techStack) {
        schemaUpdates.techStack = this.initialState.appSchema!.techStack;
      }
      if (!currentSchema.targets) {
        schemaUpdates.targets = [{ name: 'web', framework: 'React', language: 'TypeScript' }];
      }
      if (!currentSchema.constraints) {
        schemaUpdates.constraints = [];
      }
      if (Object.keys(schemaUpdates).length > 0) {
        updates.appSchema = { ...currentSchema, ...schemaUpdates };
      }
    }
    if (!this.state.snapshots) updates.snapshots = [];
    if (this.state.customInstructions === undefined) updates.customInstructions = '';
    // Ensure safety settings are initialized and migrated if needed
    if (!this.state.safetySettings) {
      updates.safetySettings = this.initialState.safetySettings;
    } else if (this.state.safetySettings.maxStepsPerSession < 100) {
      updates.safetySettings = {
        ...this.state.safetySettings,
        maxStepsPerSession: 100
      };
    }
    if (!this.state.usage) updates.usage = this.initialState.usage;
    // Ensure pinnedFileIds exists
    if (!this.state.pinnedFileIds) {
      updates.pinnedFileIds = [];
    }
    // Ensure knowledgeBase exists
    if (!this.state.knowledgeBase) {
      updates.knowledgeBase = this.initialState.knowledgeBase;
    }
    // Ensure userSettings exists
    if (!this.state.userSettings) {
      updates.userSettings = {};
    }
    // Ensure github state exists
    if (!this.state.github) {
      updates.github = { branch: 'main' };
    }
    // Apply Schema Migrations
    const schemaToMigrate = updates.appSchema || this.state.appSchema;
    const filesToMigrate = updates.files || this.state.files;
    if (schemaToMigrate && filesToMigrate) {
        const tempSnapshot: Snapshot = {
            files: filesToMigrate,
            appSchema: schemaToMigrate,
            timestamp: Date.now(),
            schemaVersion: schemaToMigrate.schemaVersion
        };
        const { updatedSnapshot, updatedAppSchema } = this.applyMigrations(tempSnapshot, schemaToMigrate);
        updates.files = updatedSnapshot.files;
        updates.appSchema = updatedAppSchema;
    }
    if (Object.keys(updates).length > 0) {
      this.setState({ ...this.state, ...updates });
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
      if (method === 'POST' && url.pathname === '/undo') {
        return this.handleUndo();
      }
      if (method === 'POST' && url.pathname === '/settings') {
        return this.handleUpdateSettings(await request.json());
      }
      if (method === 'PUT' && url.pathname === '/schema') {
        return this.handleUpdateSchema(await request.json());
      }
      if (method === 'POST' && url.pathname === '/pin') {
        return this.handleTogglePin(await request.json());
      }
      if (method === 'POST' && url.pathname === '/knowledge') {
        return this.handleUpdateKnowledgeBase(await request.json());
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
    // GUARDRAIL: Cost Control / Abuse Prevention
    if (this.state.usage.stepCount >= this.state.safetySettings.maxStepsPerSession) {
      return Response.json({
        success: false,
        error: `Session limit reached (${this.state.safetySettings.maxStepsPerSession} steps). Please start a new session or increase limits in settings.`
      }, { status: 429 });
    }
    if (model && model !== this.state.model) {
      this.setState({ ...this.state, model });
      this.chatHandler?.updateModel(model);
    }
    // Create a snapshot before processing
    const snapshot: Snapshot = {
      files: JSON.parse(JSON.stringify(this.state.files)),
      appSchema: this.state.appSchema ? JSON.parse(JSON.stringify(this.state.appSchema)) : undefined,
      timestamp: Date.now(),
      schemaVersion: this.state.appSchema?.schemaVersion
    };
    const newSnapshots = [...this.state.snapshots, snapshot].slice(-10);
    const userMessage = createMessage('user', message.trim());
    // Update state with new message and increment usage
    this.setState({
      ...this.state,
      messages: [...this.state.messages, userMessage],
      isProcessing: true,
      snapshots: newSnapshots,
      usage: {
        ...this.state.usage,
        stepCount: this.state.usage.stepCount + 1
      }
    });
    try {
      if (!this.chatHandler) {
        throw new Error('Chat handler not initialized');
      }
      const workingFiles = JSON.parse(JSON.stringify(this.state.files));
      const currentSchema = this.state.appSchema;
      const customInstructions = this.state.customInstructions;
      const safetySettings = this.state.safetySettings;
      const pinnedFileIds = this.state.pinnedFileIds || [];
      const knowledgeBase = this.state.knowledgeBase;
      const userSettings = this.state.userSettings;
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
              customInstructions,
              safetySettings,
              pinnedFileIds,
              knowledgeBase,
              userSettings,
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
            // Handle GitHub state updates if returned by tool execution
            // Note: ChatHandler returns newSchema and newKnowledgeBase, but we need to ensure it also returns other state changes if needed
            // For now, we rely on the fact that executeTool modifies the context object or returns specific keys
            // But ChatHandler.processMessage signature returns { content, toolCalls, newSchema, newKnowledgeBase }
            // We need to update ChatHandler to return github state or handle it here.
            // Since ChatHandler logic is complex, we'll assume for now that tool execution side effects on context are not propagated back unless explicitly returned.
            // Let's check ChatHandler implementation... it returns newSchema and newKnowledgeBase.
            // We need to update ChatHandler to return github state too, OR we can just check if any tool call was manage_github and if so, we might need to fetch state?
            // Better approach: ChatHandler's executeToolCalls should return the updated state.
            // Since we can't easily modify ChatHandler in this file block without rewriting it, we will assume ChatHandler has been updated or we will update it in next iteration.
            // WAIT: I am rewriting ChatHandler in this phase? No, I am rewriting Agent.
            // I need to update ChatHandler to return github state. But ChatHandler is in worker/chat.ts which I am NOT rewriting in this phase according to the plan.
            // Correction: I should probably update ChatHandler in worker/chat.ts to return github state.
            // However, the plan didn't explicitly say update worker/chat.ts.
            // Let's look at worker/tools.ts. It returns { github: ... } in result.
            // ChatHandler.executeToolCalls captures this result.
            // But ChatHandler.processMessage returns specific fields.
            // I will update ChatHandler in worker/chat.ts to return github state as well.
            // Wait, I can't update worker/chat.ts if it's not in the file list.
            // The file list has: worker/types.ts, worker/github-manager.ts, worker/tools.ts, worker/agent.ts, src/components/workspace/GitHubDialog.tsx, src/components/workspace/WorkspaceHeader.tsx, src/pages/WorkspacePage.tsx, src/lib/virtual-fs.ts, src/components/workspace/ChatPanel.tsx.
            // It DOES NOT have worker/chat.ts.
            // This is a problem. I need to update ChatHandler to propagate the github state.
            // I will add worker/chat.ts to the implementation list implicitly or just handle it by checking the tool results in the agent?
            // In `generateToolResponse`, the tool results are passed.
            // `response.toolCalls` contains the results.
            // I can iterate over `response.toolCalls` here in `agent.ts` and check if any result contains `github`.
            let newGithubState = this.state.github;
            if (response.toolCalls) {
                response.toolCalls.forEach(tc => {
                    if (tc.result && typeof tc.result === 'object' && 'github' in tc.result) {
                        newGithubState = (tc.result as any).github;
                    }
                });
            }
            this.setState({
              ...this.state,
              messages: [...this.state.messages, assistantMessage],
              isProcessing: false,
              streamingMessage: '',
              files: workingFiles,
              appSchema: response.newSchema || this.state.appSchema,
              knowledgeBase: response.newKnowledgeBase || this.state.knowledgeBase,
              github: newGithubState
            });
          } catch (error: any) {
            console.error('Streaming error:', error);
            let errorMessage = 'Sorry, I encountered an error processing your request.';
            // AI Gateway Configuration Error Handling
            if (error?.status === 400 && (JSON.stringify(error).includes("Please configure AI Gateway") || error?.message?.includes("Please configure AI Gateway"))) {
                errorMessage = "⚠️ **Configuration Error**: Cloudflare AI Gateway is not configured correctly.\n\nPlease ensure `CF_AI_BASE_URL` and `CF_AI_API_KEY` are set in your worker settings or `.dev.vars` file.";
            }
            try {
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
        currentSchema,
        customInstructions,
        safetySettings,
        pinnedFileIds,
        knowledgeBase,
        userSettings
      );
      const assistantMessage = createMessage('assistant', response.content, response.toolCalls);
      // Check for github state updates in tool results
      let newGithubState = this.state.github;
      if (response.toolCalls) {
          response.toolCalls.forEach(tc => {
              if (tc.result && typeof tc.result === 'object' && 'github' in tc.result) {
                  newGithubState = (tc.result as any).github;
              }
          });
      }
      this.setState({
        ...this.state,
        messages: [...this.state.messages, assistantMessage],
        isProcessing: false,
        files: workingFiles,
        appSchema: response.newSchema || this.state.appSchema,
        knowledgeBase: response.newKnowledgeBase || this.state.knowledgeBase,
        github: newGithubState
      });
      return Response.json({
        success: true,
        data: this.state
      });
    } catch (error: any) {
      console.error('Chat processing error:', error);
      this.setState({ ...this.state, isProcessing: false });
      // AI Gateway Configuration Error Handling for Non-Streaming
      if (error?.status === 400 && (JSON.stringify(error).includes("Please configure AI Gateway") || error?.message?.includes("Please configure AI Gateway"))) {
          const errorMessage = "⚠️ **Configuration Error**: Cloudflare AI Gateway is not configured correctly. Please check your settings.";
          const errorMsg = createMessage('assistant', errorMessage);
          this.setState({
            ...this.state,
            messages: [...this.state.messages, errorMsg]
          });
          return Response.json({
            success: true,
            data: this.state
          });
      }
      return Response.json({
        success: false,
        error: API_RESPONSES.PROCESSING_ERROR
      }, { status: 500 });
    }
  }
  private handleClearMessages(): Response {
    this.setState({
      ...this.state,
      messages: [],
      usage: { ...this.state.usage, stepCount: 0 } // Reset usage on clear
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
      return Response.json({ success: false, error: 'Files data is required' }, { status: 400 });
    }
    this.setState({ ...this.state, files: files });
    return Response.json({ success: true, data: this.state });
  }
  private handleSetupSession(body: { templateId: string }): Response {
    const { templateId } = body;
    if (!templateId) return Response.json({ success: false, error: 'Template ID is required' }, { status: 400 });
    const template = getTemplate(templateId);
    if (!template) return Response.json({ success: false, error: 'Invalid template ID' }, { status: 400 });
    const newFiles = { ...this.state.files, ...template.files };
    const systemMsg = createMessage('system', `Project initialized with template: ${template.name}`);
    this.setState({
      ...this.state,
      files: newFiles,
      appSchema: template.schema,
      messages: [...this.state.messages, systemMsg]
    });
    return Response.json({ success: true, data: this.state });
  }
  private handleUpdateSchema(body: { schema: AppSchema }): Response {
    const { schema } = body;
    if (!schema) {
      return Response.json({ success: false, error: 'Schema is required' }, { status: 400 });
    }
    // Update state
    this.setState({
      ...this.state,
      appSchema: schema
    });
    // Log system message to inform AI of the manual override
    const targetNames = schema.targets?.map(t => t.name).join(', ') || 'None';
    const constraintCount = schema.constraints?.length || 0;
    const systemMsg = createMessage('system', 
      `User manually updated the App Schema.\nTargets: ${targetNames}\nConstraints: ${constraintCount} defined.\n\nYou must respect these new settings in future generations.`
    );
    this.setState({
      ...this.state,
      messages: [...this.state.messages, systemMsg]
    });
    return Response.json({ success: true, data: this.state });
  }
  private handleUndo(): Response {
    if (this.state.snapshots.length === 0) {
      return Response.json({ success: false, error: 'No snapshots available to undo' }, { status: 400 });
    }
    const lastSnapshot = this.state.snapshots[this.state.snapshots.length - 1];
    const remainingSnapshots = this.state.snapshots.slice(0, -1);
    const undoMsg = createMessage('system', 'Undo successful. Reverted to previous state.');
    this.setState({
      ...this.state,
      files: lastSnapshot.files,
      appSchema: lastSnapshot.appSchema,
      snapshots: remainingSnapshots,
      messages: [...this.state.messages, undoMsg]
    });
    return Response.json({ success: true, data: this.state });
  }
  private handleUpdateSettings(body: { customInstructions?: string; safetySettings?: SafetySettings; userSettings?: UserSettings }): Response {
    const { customInstructions, safetySettings, userSettings } = body;
    const updates: Partial<ChatState> = {};
    if (customInstructions !== undefined) updates.customInstructions = customInstructions;
    if (safetySettings !== undefined) updates.safetySettings = safetySettings;
    if (userSettings !== undefined) {
      updates.userSettings = { ...this.state.userSettings, ...userSettings };
    }
    this.setState({ ...this.state, ...updates });
    return Response.json({
      success: true,
      data: this.state
    });
  }
  private handleTogglePin(body: { fileId: string; isPinned: boolean }): Response {
    const { fileId, isPinned } = body;
    if (!fileId) {
      return Response.json({ success: false, error: 'File ID is required' }, { status: 400 });
    }
    let currentPinned = this.state.pinnedFileIds || [];
    if (isPinned) {
      if (!currentPinned.includes(fileId)) {
        currentPinned = [...currentPinned, fileId];
      }
    } else {
      currentPinned = currentPinned.filter(id => id !== fileId);
    }
    this.setState({ ...this.state, pinnedFileIds: currentPinned });
    return Response.json({ success: true, data: this.state });
  }
  private handleUpdateKnowledgeBase(body: { knowledgeBase: KnowledgeBase }): Response {
    const { knowledgeBase } = body;
    if (!knowledgeBase) {
      return Response.json({ success: false, error: 'Knowledge Base data is required' }, { status: 400 });
    }
    this.setState({ ...this.state, knowledgeBase });
    return Response.json({ success: true, data: this.state });
  }
}