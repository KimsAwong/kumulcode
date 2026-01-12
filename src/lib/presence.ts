import { useState, useEffect, useCallback, useRef } from 'react';
import type { PresenceInfo } from '../../worker/types';
const COLORS = [
  'bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-yellow-500', 
  'bg-lime-500', 'bg-green-500', 'bg-emerald-500', 'bg-teal-500', 
  'bg-cyan-500', 'bg-sky-500', 'bg-blue-500', 'bg-indigo-500', 
  'bg-violet-500', 'bg-purple-500', 'bg-fuchsia-500', 'bg-pink-500', 
  'bg-rose-500'
];
const NAMES = [
  'Anonymous Axolotl', 'Busy Beaver', 'Clever Cat', 'Daring Dog', 
  'Eager Elephant', 'Friendly Fox', 'Gentle Giraffe', 'Happy Hippo', 
  'Inventive Iguana', 'Jolly Jellyfish', 'Kind Koala', 'Lucky Lion', 
  'Merry Monkey', 'Noble Narwhal', 'Optimistic Owl', 'Playful Penguin', 
  'Quiet Quokka', 'Rapid Rabbit', 'Smart Squirrel', 'Thoughtful Tiger'
];
// Generate a persistent identity for this client
const getIdentity = (): PresenceInfo => {
  const stored = localStorage.getItem('aether_identity');
  if (stored) {
    return JSON.parse(stored);
  }
  const identity: PresenceInfo = {
    id: crypto.randomUUID(),
    name: NAMES[Math.floor(Math.random() * NAMES.length)],
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    lastActive: Date.now()
  };
  localStorage.setItem('aether_identity', JSON.stringify(identity));
  return identity;
};
export function usePresence(sessionId: string | undefined) {
  const [activeUsers, setActiveUsers] = useState<PresenceInfo[]>([]);
  const [currentUser] = useState<PresenceInfo>(getIdentity());
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeat = useCallback(async () => {
    if (!sessionId) return;
    try {
      const response = await fetch(`/api/sessions/${sessionId}/presence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentUser)
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          setActiveUsers(data.data);
        }
      }
    } catch (error) {
      console.error('Presence heartbeat failed:', error);
    }
  }, [sessionId, currentUser]);
  const leave = useCallback(async () => {
    if (!sessionId) return;
    try {
      // Use sendBeacon for reliable leave on unload
      const url = `/api/sessions/${sessionId}/presence/${currentUser.id}`;
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url);
      } else {
        await fetch(url, { method: 'DELETE' });
      }
    } catch (error) {
      console.error('Presence leave failed:', error);
    }
  }, [sessionId, currentUser.id]);
  useEffect(() => {
    if (!sessionId) {
      setActiveUsers([]);
      return;
    }
    // Initial join
    heartbeat();
    // Periodic heartbeat (every 5 seconds)
    intervalRef.current = setInterval(heartbeat, 5000);
    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      leave();
    };
  }, [sessionId, heartbeat, leave]);
  return { activeUsers, currentUser };
}