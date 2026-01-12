import { FileSystemItem } from './virtual-fs';
export interface SandpackFile {
  code: string;
  active?: boolean;
  hidden?: boolean;
}
export type SandpackFiles = Record<string, SandpackFile | string>;
/**
 * Recursively builds file paths from the flat VFS structure
 */
export const buildFilePaths = (files: Record<string, FileSystemItem>): SandpackFiles => {
  const sandpackFiles: SandpackFiles = {};
  // Helper to build full path for an item
  const getFullPath = (itemId: string): string | null => {
    const item = files[itemId];
    if (!item) return null;
    if (item.parentId === 'root' || !item.parentId) return `/${item.name}`;
    const parentPath = getFullPath(item.parentId);
    return parentPath ? `${parentPath}/${item.name}` : null;
  };
  // Iterate through all files (not folders) and build their paths
  Object.values(files).forEach(file => {
    if (file.type === 'file') {
      const path = getFullPath(file.id);
      if (path) {
        sandpackFiles[path] = {
          code: file.content || '',
        };
      }
    }
  });
  return sandpackFiles;
};
/**
 * Extracts dependencies from package.json content
 */
export const getDependencies = (files: Record<string, FileSystemItem>): Record<string, string> => {
  try {
    // Find package.json
    const packageJsonFile = Object.values(files).find(
      f => f.name === 'package.json' && (f.parentId === 'root' || !f.parentId)
    );
    if (!packageJsonFile || !packageJsonFile.content) {
      return {};
    }
    const packageJson = JSON.parse(packageJsonFile.content);
    return {
      ...(packageJson.dependencies || {}),
      ...(packageJson.devDependencies || {})
    };
  } catch (error) {
    console.warn('Failed to parse package.json for dependencies:', error);
    return {};
  }
};