import type { Message, FileSystemItem } from './types';
export const createMessage = (
  role: Message['role'],
  content: string | null,
  toolCalls?: any[],
  tool_call_id?: string
): Message => ({
  id: crypto.randomUUID(),
  role,
  content,
  timestamp: Date.now(),
  ...(toolCalls && { toolCalls }),
  ...(tool_call_id && { tool_call_id })
});
export const createStreamResponse = (readable: ReadableStream) => new Response(readable, {
  headers: {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
  },
});
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export const createEncoder = () => new TextEncoder();
/**
 * Generates a visual string representation of the file system tree.
 * Used for context injection in AI prompts.
 */
export function generateFileTreeString(files: Record<string, FileSystemItem>, parentId: string = 'root', indent: string = ''): string {
  if (!files['root'] && parentId === 'root') return 'Empty project';
  const children = Object.values(files)
    .filter(f => f.parentId === parentId)
    .sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
  let output = '';
  for (const child of children) {
    output += `${indent}${child.name}${child.type === 'folder' ? '/' : ''}\n`;
    if (child.type === 'folder') {
      output += generateFileTreeString(files, child.id, indent + '  ');
    }
  }
  return output;
}
/**
 * Resolves a relative path against a base path.
 * e.g. resolvePath('src/components/App.tsx', './Button') -> 'src/components/Button'
 */
export function resolvePath(currentPath: string, importPath: string): string {
  if (!importPath.startsWith('.')) return importPath; // External or alias
  const currentDir = currentPath.split('/').slice(0, -1);
  const parts = importPath.split('/');
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      if (currentDir.length > 0) currentDir.pop();
    } else {
      currentDir.push(part);
    }
  }
  return currentDir.join('/');
}
/**
 * Extracts import paths from file content based on language.
 */
export function extractImports(content: string, language: string): string[] {
  const imports: Set<string> = new Set();
  const normalizedLang = language.toLowerCase();
  if (['typescript', 'javascript', 'react', 'vue', 'svelte', 'ts', 'js', 'tsx', 'jsx'].some(l => normalizedLang.includes(l))) {
    // ES Modules import
    const importRegex = /import\s+(?:[\w\s{},*]+\s+from\s+)?['"]([^'"]+)['"]/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      imports.add(match[1]);
    }
    // ES Modules export from
    const exportRegex = /export\s+(?:[\w\s{},*]+\s+from\s+)?['"]([^'"]+)['"]/g;
    while ((match = exportRegex.exec(content)) !== null) {
      imports.add(match[1]);
    }
    // CommonJS require
    const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = requireRegex.exec(content)) !== null) {
      imports.add(match[1]);
    }
    // Dynamic import
    const dynamicImportRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = dynamicImportRegex.exec(content)) !== null) {
      imports.add(match[1]);
    }
  } else if (normalizedLang.includes('python')) {
    // Python imports
    // from x import y
    const fromRegex = /^\s*from\s+([\w.]+)\s+import/gm;
    let match;
    while ((match = fromRegex.exec(content)) !== null) {
      imports.add(match[1].replace(/\./g, '/'));
    }
    // import x
    const importRegex = /^\s*import\s+([\w.]+)/gm;
    while ((match = importRegex.exec(content)) !== null) {
      imports.add(match[1].replace(/\./g, '/'));
    }
  }
  return Array.from(imports);
}
// --- Static Analysis for Backend Inference ---
export interface FrontendAnalysis {
  endpoints: Array<{ method: string; path: string; usage: string }>;
  models: Array<{ name: string; definition: string; file: string }>;
  auth: {
    headers: string[];
    tokens: string[];
    contexts: string[];
  };
}
/**
 * Analyzes frontend code to infer backend requirements.
 */
export function analyzeFrontendCode(files: Record<string, FileSystemItem>): FrontendAnalysis {
  const analysis: FrontendAnalysis = {
    endpoints: [],
    models: [],
    auth: { headers: [], tokens: [], contexts: [] }
  };
  // Helper to extract interfaces/types with brace counting
  const extractDefinitions = (content: string, fileName: string) => {
    const regex = /(?:export\s+)?(?:interface|type)\s+(\w+)/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const name = match[1];
      const startIndex = match.index;
      const openBrace = content.indexOf('{', startIndex);
      if (openBrace !== -1 && openBrace < startIndex + 50) { // Ensure brace is close to declaration
        let balance = 1;
        let endIndex = -1;
        for (let i = openBrace + 1; i < content.length; i++) {
          if (content[i] === '{') balance++;
          if (content[i] === '}') balance--;
          if (balance === 0) {
            endIndex = i;
            break;
          }
        }
        if (endIndex !== -1) {
          analysis.models.push({
            name,
            definition: content.substring(startIndex, endIndex + 1),
            file: fileName
          });
        }
      }
    }
  };
  // Iterate through all files
  Object.values(files).forEach(file => {
    if (file.type !== 'file' || !file.content) return;
    if (!/\.(ts|tsx|js|jsx)$/.test(file.name)) return;
    const content = file.content;
    // 1. Extract API Calls
    // Matches: fetch('/api...', axios.get('/api...', api.post('/api...
    const apiRegex = /(?:fetch|axios\.(?:get|post|put|delete|patch)|api\.(?:get|post|put|delete|patch)|http\.(?:get|post|put|delete|patch))\s*\(\s*(?:['"`]([^'"`]+)['"`]|`([^`]+)`)/g;
    let apiMatch;
    while ((apiMatch = apiRegex.exec(content)) !== null) {
      const path = apiMatch[1] || apiMatch[2];
      if (path && (path.startsWith('/') || path.startsWith('http'))) {
        let method = 'GET';
        const fullMatch = apiMatch[0].toLowerCase();
        if (fullMatch.includes('post')) method = 'POST';
        else if (fullMatch.includes('put')) method = 'PUT';
        else if (fullMatch.includes('delete')) method = 'DELETE';
        else if (fullMatch.includes('patch')) method = 'PATCH';
        analysis.endpoints.push({
          method,
          path,
          usage: `Found in ${file.name}`
        });
      }
    }
    // 2. Extract Models
    extractDefinitions(content, file.name);
    // 3. Auth Patterns
    if (content.includes('Authorization') || content.includes('Bearer ')) {
      analysis.auth.headers.push(`Found Authorization header usage in ${file.name}`);
    }
    if (content.includes('localStorage') && (content.includes('token') || content.includes('auth'))) {
      analysis.auth.tokens.push(`Found token storage access in ${file.name}`);
    }
    if (content.includes('AuthContext') || content.includes('useAuth')) {
      analysis.auth.contexts.push(`Found AuthContext usage in ${file.name}`);
    }
  });
  // Deduplicate endpoints
  const uniqueEndpoints = new Map();
  analysis.endpoints.forEach(e => uniqueEndpoints.set(`${e.method}:${e.path}`, e));
  analysis.endpoints = Array.from(uniqueEndpoints.values());
  return analysis;
}