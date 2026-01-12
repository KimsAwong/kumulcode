import { SessionInfo } from '../../worker/types';
/**
 * Generates deterministic mock activity data based on session ID.
 * This ensures the chart looks consistent for the same project across renders.
 */
export const generateActivityData = (sessionId: string) => {
  // Simple hash function to seed random generator
  let hash = 0;
  for (let i = 0; i < sessionId.length; i++) {
    hash = ((hash << 5) - hash) + sessionId.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  const data = [];
  const points = 15; // 15 data points
  let currentValue = Math.abs(hash % 40) + 20; // Start between 20-60
  for (let i = 0; i < points; i++) {
    // Pseudo-random change based on hash and index
    const change = Math.sin((hash * (i + 1)) * 0.5) * 15;
    currentValue = Math.max(10, Math.min(90, currentValue + change));
    data.push({ value: Math.round(currentValue) });
  }
  return data;
};
/**
 * Calculates a complexity label based on file count.
 */
export const calculateComplexity = (fileCount: number): 'Low' | 'Medium' | 'High' => {
  if (fileCount < 5) return 'Low';
  if (fileCount < 15) return 'Medium';
  return 'High';
};
/**
 * Generates a deterministic mock file count since the list API doesn't return it yet.
 */
export const getMockFileCount = (sessionId: string): number => {
  let hash = 0;
  for (let i = 0; i < sessionId.length; i++) {
    hash = ((hash << 5) - hash) + sessionId.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash % 25) + 3; // Random count between 3 and 28
};
export const getComplexityColor = (complexity: 'Low' | 'Medium' | 'High'): string => {
  switch (complexity) {
    case 'Low': return 'bg-green-500/10 text-green-500 border-green-500/20';
    case 'Medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    case 'High': return 'bg-red-500/10 text-red-500 border-red-500/20';
    default: return 'bg-muted text-muted-foreground';
  }
};