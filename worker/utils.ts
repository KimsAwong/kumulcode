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