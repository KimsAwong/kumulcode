import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { FileSystemItem } from './virtual-fs';
/**
 * Generates a ZIP file from the virtual file system and triggers a download.
 */
export const downloadProjectAsZip = async (
  files: Record<string, FileSystemItem>,
  projectName: string = 'project'
) => {
  const zip = new JSZip();
  const rootFolder = zip.folder(projectName) || zip;
  // Helper to construct the full path for a file
  const getFullPath = (itemId: string): string => {
    const item = files[itemId];
    if (!item) return '';
    // If it's a root item or its parent is root
    if (!item.parentId || item.parentId === 'root') {
      return item.name;
    }
    const parentPath = getFullPath(item.parentId);
    return parentPath ? `${parentPath}/${item.name}` : item.name;
  };
  // Iterate through all items
  Object.values(files).forEach((file) => {
    // We only care about files for the zip content
    // Folders are implicitly created by the path structure
    if (file.type === 'file') {
      const fullPath = getFullPath(file.id);
      if (fullPath) {
        // Ensure we don't have leading slashes that might confuse zip
        const cleanPath = fullPath.startsWith('/') ? fullPath.slice(1) : fullPath;
        rootFolder.file(cleanPath, file.content || '');
      }
    }
  });
  // Generate and save
  try {
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, `${projectName}.zip`);
    return true;
  } catch (error) {
    console.error('Failed to generate zip:', error);
    return false;
  }
};