export interface ApiResponse<T = unknown> { success: boolean; data?: T; error?: string; }
export interface WeatherResult {
  location: string;
  temperature: number;
  condition: string;
  humidity: number;
}
export interface MCPResult {
  content: string;
}
export interface ErrorResult {
  error: string;
}
export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string | null;
  timestamp: number;
  id: string;
  toolCalls?: ToolCall[];
  tool_call_id?: string;
}
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}
export interface ClarificationArgs {
  question: string;
  options?: string[];
  multiselect?: boolean;
}
export type FileType = 'file' | 'folder';
export interface FileSystemItem {
  id: string;
  name: string;
  type: FileType;
  parentId: string | null;
  content?: string;
  isOpen?: boolean;
}
// --- App Schema Definitions ---
export type PipelineStatus = 'planning' | 'spec-defined' | 'building' | 'complete';
export interface SchemaRoute {
  path: string;
  component: string;
  label?: string;
  exact?: boolean;
  description?: string;
}
export interface SchemaComponent {
  name: string;
  description: string;
  props?: Record<string, string>;
  path?: string;
}
export interface SchemaEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description: string;
  parameters?: Record<string, string>;
}
export interface SchemaModel {
  name: string;
  description?: string;
  fields: Record<string, string>;
}
export interface SchemaFeature {
  name: string;
  description: string;
  status: 'planned' | 'in-progress' | 'completed';
  priority?: 'low' | 'medium' | 'high';
}
export interface TechStack {
  frontend: {
    framework: string;
    language: string;
    styling: string;
    buildTool: string;
    uiLibrary: string;
    stateManagement: string;
  };
  backend: {
    runtime: string;
    framework: string;
    language: string;
    type: 'serverless' | 'server';
    apiType: string;
  };
  database: {
    type: string;
    orm: string;
    provider: string;
  };
  infrastructure: {
    provider: string;
    type: string;
    deployment: string;
  };
}
// --- New Schema Fields for Phase 56 ---
export interface PlatformTarget {
  name: 'web' | 'ios' | 'android' | 'desktop' | 'api';
  framework?: string; // e.g., 'React', 'React Native', 'Electron'
  language?: string; // e.g., 'TypeScript', 'Swift', 'Kotlin'
}
export interface AuthRule {
  role: string;
  permissions: string[];
}
export interface AuthConfig {
  provider: string; // e.g., 'Supabase', 'Firebase', 'Custom'
  strategy: string; // e.g., 'JWT', 'Session', 'OAuth'
  roles: AuthRule[];
}
export interface ProjectConstraint {
  type: 'technical' | 'business' | 'security';
  description: string;
  severity: 'warning' | 'error';
}
// --- Migration Types ---
export interface SchemaVersion {
  currentVersion: string; // e.g., "1.0.0" (semver)
  appliedMigrations: string[]; // e.g., ["migration-v0.1-to-v0.2"]
  lastMigratedAt: number; // timestamp
}
export interface AppSchema {
  metadata: {
    name: string;
    description: string;
    version: string;
    theme?: string;
  };
  pipelineStatus?: PipelineStatus;
  lastUpdated?: number;
  techStack: TechStack;
  // New Fields
  targets: PlatformTarget[];
  auth?: AuthConfig;
  constraints: ProjectConstraint[];
  navigation: {
    routes: SchemaRoute[];
  };
  components: SchemaComponent[];
  backend: {
    endpoints: SchemaEndpoint[];
  };
  database: {
    models: SchemaModel[];
  };
  features: SchemaFeature[];
  schemaVersion?: SchemaVersion; // Track schema version
}
export interface Snapshot {
  files: Record<string, FileSystemItem>;
  appSchema?: AppSchema;
  timestamp: number;
  schemaVersion?: SchemaVersion; // Track snapshot version
}
export interface Migration {
  id: string; // Unique ID for the migration
  fromVersion: string; // Semantic version string
  toVersion: string; // Semantic version string
  description: string;
  apply: (snapshot: Snapshot, appSchema: AppSchema) => { updatedSnapshot: Snapshot, updatedAppSchema: AppSchema };
}
export interface SafetySettings {
  strictMode: boolean; // Enforces stricter system prompts regarding scope
  maxStepsPerSession: number; // Cost control
  allowExternalRequests: boolean; // Security constraint
}
export interface UsageStats {
  stepCount: number;
  tokenCount: number; // Estimated
  lastReset: number;
}
// --- Knowledge Base Definitions ---
export interface LicenseInfo {
  type: string; // e.g., "MIT", "Apache-2.0"
  url?: string;
  permissions: string[];
  limitations: string[];
}
export interface Pattern {
  id: string;
  name: string;
  description: string;
  category: 'architecture' | 'component' | 'utility' | 'hook' | 'algorithm';
  content: string; // The abstract pattern logic or code snippet
  sourceRepo: string; // URL of the source repo
  tags: string[];
}
export interface RepositoryMetadata {
  url: string;
  name: string;
  description: string;
  languages: Record<string, number>; // Language -> Bytes or Percentage
  license?: LicenseInfo;
  scannedAt: number;
  defaultBranch: string;
}
export interface KnowledgeBase {
  repositories: RepositoryMetadata[];
  patterns: Pattern[];
}
export interface UserSettings {
  gitHubToken?: string;
}
// --- GitHub Integration Types ---
export interface GitHubState {
  repoUrl?: string;
  owner?: string;
  repo?: string;
  branch?: string;
  lastCommitSha?: string;
  isPrivate?: boolean;
}
export interface GitHubFile {
  path: string;
  content: string;
}
export interface ChatState {
  messages: Message[];
  sessionId: string;
  isProcessing: boolean;
  model: string;
  streamingMessage?: string;
  files: Record<string, FileSystemItem>;
  appSchema?: AppSchema;
  snapshots: Snapshot[];
  customInstructions?: string;
  safetySettings: SafetySettings;
  usage: UsageStats;
  pinnedFileIds: string[]; // List of file IDs that are pinned to context
  knowledgeBase: KnowledgeBase; // New Knowledge Base field
  userSettings: UserSettings; // User-specific settings (e.g. tokens)
  github?: GitHubState; // GitHub integration state
}
export interface SessionInfo {
  id: string;
  title: string;
  createdAt: number;
  lastActive: number;
}
export interface Tool {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, unknown>;
    required: string[];
  };
}
export interface PresenceInfo {
  id: string;
  name: string;
  color: string;
  lastActive: number;
}