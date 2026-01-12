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