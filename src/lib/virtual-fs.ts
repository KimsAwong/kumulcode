import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { AppSchema, Snapshot, KnowledgeBase, GitHubState } from '../../worker/types';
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
  appSchema?: AppSchema;
  snapshots: Snapshot[];
  selectedFileId: string | null;
  pinnedFileIds: string[];
  knowledgeBase?: KnowledgeBase;
  github?: GitHubState;
  setFiles: (files: Record<string, FileSystemItem>) => void;
  setSchema: (schema: AppSchema | undefined) => void;
  setSnapshots: (snapshots: Snapshot[]) => void;
  createFile: (name: string, parentId: string | null, content?: string) => string;
  createFolder: (name: string, parentId: string | null) => string;
  renameItem: (id: string, newName: string) => void;
  selectFile: (id: string | null) => void;
  toggleFolder: (id: string) => void;
  updateFileContent: (id: string, content: string) => void;
  deleteItem: (id: string) => void;
  togglePin: (id: string) => void;
  setPinnedFiles: (ids: string[]) => void;
  setKnowledgeBase: (kb: KnowledgeBase) => void;
  setGitHub: (state: GitHubState) => void;
}
// Initial empty state (will be hydrated from backend)
const initialFiles: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true }
};
export const useVirtualFS = create<VirtualFSStore>((set) => ({
  files: initialFiles,
  appSchema: undefined,
  snapshots: [],
  selectedFileId: null,
  pinnedFileIds: [],
  knowledgeBase: { repositories: [], patterns: [] },
  github: { branch: 'main' },
  setFiles: (files) => set({ files }),
  setSchema: (schema) => set({ appSchema: schema }),
  setSnapshots: (snapshots) => set({ snapshots }),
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
  renameItem: (id, newName) => set((state) => {
    const file = state.files[id];
    if (!file) return state;
    return {
      files: {
        ...state.files,
        [id]: { ...file, name: newName }
      }
    };
  }),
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
    return { files: newFiles };
  }),
  togglePin: (id) => set((state) => {
    const isPinned = state.pinnedFileIds.includes(id);
    return {
      pinnedFileIds: isPinned
        ? state.pinnedFileIds.filter(pid => pid !== id)
        : [...state.pinnedFileIds, id]
    };
  }),
  setPinnedFiles: (ids) => set({ pinnedFileIds: ids }),
  setKnowledgeBase: (kb) => set({ knowledgeBase: kb }),
  setGitHub: (github) => set({ github }),
}));