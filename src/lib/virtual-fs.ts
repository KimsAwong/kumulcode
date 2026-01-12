import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
export type FileType = 'file' | 'folder';
export interface FileSystemItem {
  id: string;
  name: string;
  type: FileType;
  parentId: string | null;
  content?: string;
  isOpen?: boolean;
}
interface VirtualFSStore {
  files: Record<string, FileSystemItem>;
  selectedFileId: string | null;
  createFile: (name: string, parentId: string | null, content?: string) => string;
  createFolder: (name: string, parentId: string | null) => string;
  selectFile: (id: string | null) => void;
  toggleFolder: (id: string) => void;
  updateFileContent: (id: string, content: string) => void;
  deleteItem: (id: string) => void;
}
// Initial mock data to populate the explorer
const initialFiles: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  'src': { id: 'src', name: 'src', type: 'folder', parentId: 'root', isOpen: true },
  'components': { id: 'components', name: 'components', type: 'folder', parentId: 'src', isOpen: false },
  'App.tsx': { 
    id: 'App.tsx', 
    name: 'App.tsx', 
    type: 'file', 
    parentId: 'src', 
    content: `import React from 'react';
import { Button } from '@/components/ui/button';
export default function App() {
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Hello World</h1>
      <Button>Click me</Button>
    </div>
  );
}` 
  },
  'index.css': { 
    id: 'index.css', 
    name: 'index.css', 
    type: 'file', 
    parentId: 'src', 
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;` 
  },
  'main.tsx': { 
    id: 'main.tsx', 
    name: 'main.tsx', 
    type: 'file', 
    parentId: 'src', 
    content: `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);` 
  },
  'package.json': {
    id: 'package.json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: `{
  "name": "my-app",
  "version": "1.0.0",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
}`
  }
};
export const useVirtualFS = create<VirtualFSStore>((set) => ({
  files: initialFiles,
  selectedFileId: 'App.tsx',
  createFile: (name, parentId, content = '') => {
    const id = uuidv4();
    set((state) => ({
      files: {
        ...state.files,
        [id]: { id, name, type: 'file', parentId, content }
      }
    }));
    return id;
  },
  createFolder: (name, parentId) => {
    const id = uuidv4();
    set((state) => ({
      files: {
        ...state.files,
        [id]: { id, name, type: 'folder', parentId, isOpen: true }
      }
    }));
    return id;
  },
  selectFile: (id) => set({ selectedFileId: id }),
  toggleFolder: (id) => set((state) => {
    const file = state.files[id];
    if (!file || file.type !== 'folder') return state;
    return {
      files: {
        ...state.files,
        [id]: { ...file, isOpen: !file.isOpen }
      }
    };
  }),
  updateFileContent: (id, content) => set((state) => {
    const file = state.files[id];
    if (!file || file.type !== 'file') return state;
    return {
      files: {
        ...state.files,
        [id]: { ...file, content }
      }
    };
  }),
  deleteItem: (id) => set((state) => {
    const newFiles = { ...state.files };
    delete newFiles[id];
    // Note: In a real implementation, we would recursively delete children
    return { files: newFiles };
  }),
}));