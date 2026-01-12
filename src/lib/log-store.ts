import { create } from 'zustand';
export interface LogEntry {
  method: 'log' | 'warn' | 'error' | 'info';
  data: string[];
  id: string;
  timestamp: number;
}
interface LogStore {
  logs: LogEntry[];
  addLog: (log: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  setLogs: (logs: LogEntry[]) => void;
  clearLogs: () => void;
}
export const useLogStore = create<LogStore>((set) => ({
  logs: [],
  addLog: (log) => set((state) => ({
    logs: [...state.logs, { ...log, id: crypto.randomUUID(), timestamp: Date.now() }].slice(-100)
  })),
  setLogs: (logs) => set({ logs }),
  clearLogs: () => set({ logs: [] }),
}));