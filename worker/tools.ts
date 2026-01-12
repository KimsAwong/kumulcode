import type { WeatherResult, ErrorResult, FileSystemItem, AppSchema, SafetySettings, KnowledgeBase, Pattern, RepositoryMetadata, UserSettings } from './types';
import { mcpManager } from './mcp-client.ts';
import type { Env } from './core-utils.ts';
import { generateFileTreeString, extractImports, resolvePath } from './utils.ts';
import { RepositoryLearner } from './repository-learner.ts';
export type ToolResult = WeatherResult | { content: string } | ErrorResult | { schema: AppSchema } | { knowledgeBase: KnowledgeBase };
interface SerpApiResponse {
  knowledge_graph?: { title?: string; description?: string; source?: { link?: string } };
  answer_box?: { answer?: string; snippet?: string; title?: string; link?: string };
  organic_results?: Array<{ title?: string; link?: string; snippet?: string }>;
  local_results?: Array<{ title?: string; address?: string; phone?: string; rating?: number }>;
  error?: string;
}
const customTools = [
  {
    type: 'function' as const,
    function: {
      name: 'get_weather',
      description: 'Get current weather information for a location',
      parameters: {
        type: 'object',
        properties: { location: { type: 'string', description: 'The city or location name' } },
        required: ['location']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'web_search',
      description: 'Search the web using Google or fetch content from a specific URL',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query for Google search' },
          url: { type: 'string', description: 'Specific URL to fetch content from (alternative to search)' },
          num_results: { type: 'number', description: 'Number of search results to return (default: 5, max: 10)', default: 5 }
        },
        required: []
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_file',
      description: 'Create, update, read, delete, or list files in the project. Use this to build the application.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['write', 'read', 'delete', 'list'],
            description: 'The action to perform. "write" creates or updates a file. "list" shows the file tree.'
          },
          path: {
            type: 'string',
            description: 'The file path (e.g., "src/components/Button.tsx"). Required for write, read, delete.'
          },
          content: {
            type: 'string',
            description: 'The content of the file. Required for "write" action.'
          }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_schema',
      description: 'Read, update, or replace the Application Schema. This schema is the blueprint of the app. ALWAYS update this before writing code to plan the architecture.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['read', 'update', 'replace'],
            description: 'The action to perform. "read" gets current schema. "update" merges new fields. "replace" overwrites entirely.'
          },
          schema: {
            type: 'object',
            description: 'The partial or full AppSchema object. Required for "update" and "replace".'
          }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'search_files',
      description: 'Search for a string pattern across all files in the project. Useful for finding dependencies, imports, or specific code usage before refactoring.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The string or pattern to search for.'
          }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'analyze_dependencies',
      description: 'Analyze the dependency graph for a specific file to understand impact before refactoring. Returns imports and dependents.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'The file path to analyze (e.g., "src/components/Button.tsx").'
          }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'ask_clarification',
      description: 'Ask the user for clarification when requirements are vague or ambiguous. Do not guess. Use this to request specific details or preferences.',
      parameters: {
        type: 'object',
        properties: {
          question: { type: 'string', description: 'The question to ask the user.' },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of options for multiple choice answers (optional).'
          },
          multiselect: { type: 'boolean', description: 'Allow selecting multiple options (optional).' }
        },
        required: ['question']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'learn_repository',
      description: 'Analyze a public GitHub repository to extract architectural patterns, components, or logic. Checks licenses and detects frameworks.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'The GitHub repository URL (e.g., https://github.com/owner/repo)' },
          focus: { type: 'string', description: 'Optional focus area (e.g., "auth logic", "component structure")' }
        },
        required: ['url']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_knowledge',
      description: 'Manage the Knowledge Base. Save extracted patterns or update repository metadata.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['add_pattern', 'remove_pattern', 'add_repo', 'remove_repo'],
            description: 'The action to perform.'
          },
          pattern: {
            type: 'object',
            description: 'The Pattern object to add (required for add_pattern).'
          },
          repository: {
            type: 'object',
            description: 'The RepositoryMetadata object to add (required for add_repo).'
          },
          id: {
            type: 'string',
            description: 'The ID of the pattern or repo to remove.'
          }
        },
        required: ['action']
      }
    }
  }
];
export async function getToolDefinitions() {
  const mcpTools = await mcpManager.getToolDefinitions();
  return [...customTools, ...mcpTools];
}
// --- Security Validation ---
function validateSecurity(content: string): string | null {
  const suspiciousPatterns = [
    { regex: /eval\s*\(/, message: "Usage of eval() is forbidden." },
    { regex: /new\s+Function\s*\(/, message: "Usage of new Function() is forbidden." },
    { regex: /document\.write\s*\(/, message: "Usage of document.write() is forbidden." },
    { regex: /process\.env\.(?!NODE_ENV|PUBLIC_)\w+/, message: "Direct access to process.env secrets on client-side is unsafe." },
    { regex: /['"]sk-[a-zA-Z0-9]{20,}['"]/, message: "Potential hardcoded API key detected." },
    { regex: /['"]AKIA[0-9A-Z]{16}['"]/, message: "Potential AWS Access Key detected." }
  ];
  for (const pattern of suspiciousPatterns) {
    if (pattern.regex.test(content)) {
      return pattern.message;
    }
  }
  return null;
}
// --- File System Helpers ---
function getPathParts(path: string): string[] {
  return path.split('/').filter(p => p.length > 0);
}
function findItemByPath(files: Record<string, FileSystemItem>, path: string): FileSystemItem | null {
  const parts = getPathParts(path);
  let currentParentId: string | null = 'root';
  if (!files['root']) return null;
  let currentItem: FileSystemItem | null = files['root'];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const child = Object.values(files).find(
      f => f.parentId === currentParentId && f.name === part
    );
    if (!child) return null;
    currentItem = child;
    currentParentId = child.id;
  }
  return currentItem;
}
function generateId(): string {
  return crypto.randomUUID();
}
function ensureDirectoryExists(files: Record<string, FileSystemItem>, path: string): string {
  const parts = getPathParts(path);
  parts.pop(); // Remove filename
  let currentParentId: string | null = 'root';
  if (!files['root']) {
    files['root'] = { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true };
  }
  for (const part of parts) {
    const existing: FileSystemItem | undefined = Object.values(files).find(
      f => f.parentId === currentParentId && f.name === part && f.type === 'folder'
    );
    if (existing) {
      currentParentId = existing.id;
    } else {
      const newId = generateId();
      files[newId] = {
        id: newId,
        name: part,
        type: 'folder',
        parentId: currentParentId,
        isOpen: true
      };
      currentParentId = newId;
    }
  }
  return currentParentId!;
}
function getFullPath(files: Record<string, FileSystemItem>, itemId: string): string {
  const item = files[itemId];
  if (!item) return '';
  if (item.parentId === 'root' || !item.parentId) return item.name;
  const parentPath = getFullPath(files, item.parentId);
  return parentPath ? `${parentPath}/${item.name}` : item.name;
}
function getLanguage(path: string): string {
  if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'typescript';
  if (path.endsWith('.js') || path.endsWith('.jsx')) return 'javascript';
  if (path.endsWith('.py')) return 'python';
  if (path.endsWith('.vue')) return 'vue';
  if (path.endsWith('.svelte')) return 'svelte';
  return 'unknown';
}
// --- Helper for Deep Merge ---
function isObject(item: any) {
  return (item && typeof item === 'object' && !Array.isArray(item));
}
function deepMerge(target: any, source: any) {
  const output = Object.assign({}, target);
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  return output;
}
// --- Search Helpers ---
const createSearchUrl = (query: string, apiKey: string, numResults: number) => {
  const url = new URL('https://serpapi.com/search');
  url.searchParams.set('engine', 'google');
  url.searchParams.set('q', query);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('num', Math.min(numResults, 10).toString());
  return url.toString();
};
const formatSearchResults = (data: SerpApiResponse, query: string, numResults: number): string => {
  const results: string[] = [];
  if (data.knowledge_graph?.title && data.knowledge_graph.description) {
    results.push(`**${data.knowledge_graph.title}**\n${data.knowledge_graph.description}`);
    if (data.knowledge_graph.source?.link) results.push(`Source: ${data.knowledge_graph.source.link}`);
  }
  if (data.answer_box) {
    const { answer, snippet, title, link } = data.answer_box;
    if (answer) results.push(`**Answer**: ${answer}`);
    else if (snippet) results.push(`**${title || 'Answer'}**: ${snippet}`);
    if (link) results.push(`Source: ${link}`);
  }
  if (data.organic_results?.length) {
    results.push('\n**Search Results:**');
    data.organic_results.slice(0, numResults).forEach((result, index) => {
      if (result.title && result.link) {
        const text = [`${index + 1}. **${result.title}**`];
        if (result.snippet) text.push(`   ${result.snippet}`);
        text.push(`   Link: ${result.link}`);
        results.push(text.join('\n'));
      }
    });
  }
  return results.length ? `🔍 Search results for "${query}":\n\n${results.join('\n\n')}`
    : `No results found for "${query}".`;
};
async function performWebSearch(query: string, apiKey: string, numResults = 5): Promise<string> {
  if (!apiKey) {
    return `🔍 Web search requires SerpAPI key.`;
  }
  try {
    const response = await fetch(createSearchUrl(query, apiKey, numResults), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WebBot/1.0)', 'Accept': 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`SerpAPI returned ${response.status}`);
    const data: SerpApiResponse = await response.json();
    if (data.error) throw new Error(`SerpAPI error: ${data.error}`);
    return formatSearchResults(data, query, numResults);
  } catch (error) {
    return `Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}
const extractTextFromHtml = (html: string): string => html
  .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
async function fetchWebContent(url: string): Promise<string> {
  try {
    new URL(url);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WebBot/1.0)' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/')) throw new Error('Unsupported content type');
    const html = await response.text();
    const text = extractTextFromHtml(html);
    return text.length ? `Content from ${url}:\n\n${text.slice(0, 4000)}${text.length > 4000 ? '...' : ''}`
      : `No readable content found at ${url}`;
  } catch (error) {
    throw new Error(`Failed to fetch: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
// --- Main Execution ---
export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  context?: {
    files: Record<string, FileSystemItem>,
    schema?: AppSchema,
    env?: Env,
    safetySettings?: SafetySettings,
    knowledgeBase?: KnowledgeBase,
    userSettings?: UserSettings
  }
): Promise<ToolResult> {
  try {
    switch (name) {
      case 'get_weather':
        return {
          location: args.location as string,
          temperature: Math.floor(Math.random() * 40) - 10,
          condition: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'][Math.floor(Math.random() * 4)],
          humidity: Math.floor(Math.random() * 100)
        };
      case 'web_search': {
        const { query, url, num_results = 5 } = args;
        if (context?.safetySettings?.strictMode && !context.safetySettings.allowExternalRequests) {
          return { error: 'External web requests are disabled in Strict Mode.' };
        }
        if (typeof url === 'string') {
          const content = await fetchWebContent(url);
          return { content };
        }
        if (typeof query === 'string') {
          const apiKey = context?.env?.SERPAPI_KEY || '';
          const content = await performWebSearch(query, apiKey, num_results as number);
          return { content };
        }
        return { error: 'Either query or url parameter is required' };
      }
      case 'manage_file': {
        if (!context || !context.files) {
          return { error: 'File system context not available' };
        }
        const action = args.action as string;
        const path = args.path as string;
        const content = args.content as string;
        if (action === 'list') {
          const tree = generateFileTreeString(context.files);
          return { content: `Project Files:\n${tree}` };
        }
        if (!path) return { error: 'Path is required for this action' };
        if (action === 'read') {
          const item = findItemByPath(context.files, path);
          if (!item) return { error: `File not found: ${path}` };
          if (item.type === 'folder') return { error: `Path is a directory: ${path}` };
          return { content: item.content || '(empty)' };
        }
        if (action === 'write') {
          if (typeof content !== 'string') return { error: 'Content is required for write' };
          // SECURITY CHECK
          if (context.safetySettings?.strictMode) {
            const securityError = validateSecurity(content);
            if (securityError) {
              return { error: `Security Violation: ${securityError}` };
            }
          }
          const parentId = ensureDirectoryExists(context.files, path);
          const filename = getPathParts(path).pop()!;
          const existing = Object.values(context.files).find(
            f => f.parentId === parentId && f.name === filename
          );
          if (existing) {
            if (existing.type === 'folder') return { error: `Cannot write to folder: ${path}` };
            existing.content = content;
            return { content: `Updated file: ${path}` };
          } else {
            const newId = generateId();
            context.files[newId] = {
              id: newId,
              name: filename,
              type: 'file',
              parentId,
              content
            };
            return { content: `Created file: ${path}` };
          }
        }
        if (action === 'delete') {
          const item = findItemByPath(context.files, path);
          if (!item) return { error: `File not found: ${path}` };
          delete context.files[item.id];
          return { content: `Deleted: ${path}` };
        }
        return { error: `Unknown action: ${action}` };
      }
      case 'manage_schema': {
        if (!context) {
          return { error: 'Context not available' };
        }
        const action = args.action as string;
        const newSchema = args.schema as AppSchema;
        if (action === 'read') {
          return {
            content: context.schema
              ? JSON.stringify(context.schema, null, 2)
              : 'No schema defined yet.'
          };
        }
        if (action === 'replace') {
          if (!newSchema) return { error: 'Schema object required for replace' };
          return {
            content: 'Schema replaced successfully',
            schema: newSchema
          };
        }
        if (action === 'update') {
          if (!newSchema) return { error: 'Schema object required for update' };
          const currentSchema = context.schema || {
            metadata: { name: 'Untitled', description: '', version: '0.1.0' },
            navigation: { routes: [] },
            components: [],
            backend: { endpoints: [] },
            database: { models: [] },
            features: []
          };
          const updatedSchema = deepMerge(currentSchema, newSchema);
          return {
            content: 'Schema updated successfully',
            schema: updatedSchema
          };
        }
        return { error: `Unknown action: ${action}` };
      }
      case 'search_files': {
        if (!context || !context.files) {
          return { error: 'File system context not available' };
        }
        const query = args.query as string;
        if (!query) return { error: 'Query is required' };
        const matches: string[] = [];
        Object.values(context.files).forEach(file => {
          if (file.type === 'file' && file.content && file.content.includes(query)) {
            const fullPath = getFullPath(context.files, file.id);
            matches.push(fullPath);
          }
        });
        if (matches.length === 0) {
          return { content: `No matches found for "${query}"` };
        }
        return { content: `Found "${query}" in the following files:\n${matches.join('\n')}` };
      }
      case 'analyze_dependencies': {
        if (!context || !context.files) {
          return { error: 'File system context not available' };
        }
        const targetPath = args.path as string;
        if (!targetPath) return { error: 'Path is required' };
        // Find target file
        const targetItem = findItemByPath(context.files, targetPath);
        if (!targetItem) return { error: `File not found: ${targetPath}` };
        if (targetItem.type === 'folder') return { error: `Target is a directory: ${targetPath}` };
        // 1. Forward Dependencies (Imports)
        const targetLang = getLanguage(targetPath);
        const rawImports = extractImports(targetItem.content || '', targetLang);
        const dependencies = rawImports.map(imp => resolvePath(targetPath, imp));
        // 2. Reverse Dependencies (Imported By)
        const dependents: string[] = [];
        const targetPathNoExt = targetPath.replace(/\.[^/.]+$/, "");
        Object.values(context.files).forEach(file => {
          if (file.type !== 'file' || file.id === targetItem.id) return;
          const filePath = getFullPath(context.files, file.id);
          if (!filePath) return;
          const fileLang = getLanguage(filePath);
          const fileImports = extractImports(file.content || '', fileLang);
          for (const imp of fileImports) {
            const resolved = resolvePath(filePath, imp);
            // Check match (ignoring extension)
            const resolvedNoExt = resolved.replace(/\.[^/.]+$/, "");
            if (resolvedNoExt === targetPathNoExt) {
              dependents.push(filePath);
              break;
            }
          }
        });
        return {
          content: JSON.stringify({
            file: targetPath,
            dependencies,
            dependents
          }, null, 2)
        };
      }
      case 'ask_clarification': {
        const q = args.question as string;
        return { content: `Asked user: "${q}"` };
      }
      case 'learn_repository': {
        const url = args.url as string;
        if (!url) return { error: 'URL is required' };
        // Instantiate with user token if available
        const learner = new RepositoryLearner(context?.userSettings?.gitHubToken);
        try {
          const result = await learner.analyzeRepository(url);
          return { content: result.context };
        } catch (error) {
          return { error: `Failed to learn repository: ${error instanceof Error ? error.message : 'Unknown error'}` };
        }
      }
      case 'manage_knowledge': {
        if (!context || !context.knowledgeBase) {
          return { error: 'Knowledge Base context not available' };
        }
        const action = args.action as string;
        const kb = { ...context.knowledgeBase };
        if (action === 'add_pattern') {
          const pattern = args.pattern as Pattern;
          if (!pattern) return { error: 'Pattern object required' };
          pattern.id = pattern.id || crypto.randomUUID();
          kb.patterns = [...kb.patterns, pattern];
          return { content: `Pattern "${pattern.name}" added.`, knowledgeBase: kb };
        }
        if (action === 'remove_pattern') {
          const id = args.id as string;
          if (!id) return { error: 'Pattern ID required' };
          kb.patterns = kb.patterns.filter(p => p.id !== id);
          return { content: `Pattern removed.`, knowledgeBase: kb };
        }
        if (action === 'add_repo') {
          const repo = args.repository as RepositoryMetadata;
          if (!repo) return { error: 'Repository object required' };
          // Check if exists
          if (!kb.repositories.find(r => r.url === repo.url)) {
            kb.repositories = [...kb.repositories, repo];
          }
          return { content: `Repository "${repo.name}" metadata stored.`, knowledgeBase: kb };
        }
        if (action === 'remove_repo') {
          const url = args.id as string; // Using ID field for URL here for simplicity or assume ID is URL
          if (!url) return { error: 'Repository URL required' };
          kb.repositories = kb.repositories.filter(r => r.url !== url);
          return { content: `Repository removed.`, knowledgeBase: kb };
        }
        return { error: `Unknown action: ${action}` };
      }
      default: {
        const content = await mcpManager.executeTool(name, args);
        return { content };
      }
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Unknown error' };
  }
}