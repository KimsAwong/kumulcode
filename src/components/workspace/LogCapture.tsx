import { useEffect } from 'react';
// @ts-expect-error - Sandpack types might be missing or incompatible
import { useSandpackConsole } from '@codesandbox/sandpack-react';
import { useLogStore, type LogEntry } from '@/lib/log-store';
export function LogCapture() {
  const { logs } = useSandpackConsole({ resetOnPreviewRestart: true });
  const setLogs = useLogStore(s => s.setLogs);
  useEffect(() => {
    // Map Sandpack logs to our store format
    const mappedLogs: LogEntry[] = logs.map((l: any) => ({
      method: l.method as 'log' | 'warn' | 'error' | 'info',
      data: l.data?.map((d: any) => {
        if (typeof d === 'object') {
            try {
                return JSON.stringify(d);
            } catch (e) {
                return '[Object]';
            }
        }
        return String(d);
      }) || [],
      id: l.id || crypto.randomUUID(),
      timestamp: Date.now() // Sandpack doesn't always provide timestamp, use current
    }));
    setLogs(mappedLogs);
  }, [logs, setLogs]);
  return null;
}