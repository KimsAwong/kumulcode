import { DurableObject } from 'cloudflare:workers';
import type { SessionInfo, PresenceInfo } from './types';
import type { Env } from './core-utils';
// 🤖 AI Extension Point: Add session management features
export class AppController extends DurableObject<Env> {
  private sessions = new Map<string, SessionInfo>();
  private presence = new Map<string, PresenceInfo[]>();
  private loaded = false;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }
  private async ensureLoaded(): Promise<void> {
    if (!this.loaded) {
      const stored = await this.ctx.storage.get<Record<string, SessionInfo>>('sessions') || {};
      this.sessions = new Map(Object.entries(stored));
      this.loaded = true;
    }
  }
  private async persist(): Promise<void> {
    await this.ctx.storage.put('sessions', Object.fromEntries(this.sessions));
  }
  async addSession(sessionId: string, title?: string): Promise<void> {
    await this.ensureLoaded();
    const now = Date.now();
    this.sessions.set(sessionId, {
      id: sessionId,
      title: title || `Chat ${new Date(now).toLocaleDateString()}`,
      createdAt: now,
      lastActive: now
    });
    await this.persist();
  }
  async removeSession(sessionId: string): Promise<boolean> {
    await this.ensureLoaded();
    const deleted = this.sessions.delete(sessionId);
    if (deleted) {
      this.presence.delete(sessionId);
      await this.persist();
    }
    return deleted;
  }
  async updateSessionActivity(sessionId: string): Promise<void> {
    await this.ensureLoaded();
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastActive = Date.now();
      await this.persist();
    }
  }
  async updateSessionTitle(sessionId: string, title: string): Promise<boolean> {
    await this.ensureLoaded();
    const session = this.sessions.get(sessionId);
    if (session) {
      session.title = title;
      await this.persist();
      return true;
    }
    return false;
  }
  async listSessions(): Promise<SessionInfo[]> {
    await this.ensureLoaded();
    return Array.from(this.sessions.values()).sort((a, b) => b.lastActive - a.lastActive);
  }
  async getSessionCount(): Promise<number> {
    await this.ensureLoaded();
    return this.sessions.size;
  }
  async getSession(sessionId: string): Promise<SessionInfo | null> {
    await this.ensureLoaded();
    return this.sessions.get(sessionId) || null;
  }
  async clearAllSessions(): Promise<number> {
    await this.ensureLoaded();
    const count = this.sessions.size;
    this.sessions.clear();
    this.presence.clear();
    await this.persist();
    return count;
  }
  // --- Presence Management ---
  async updatePresence(sessionId: string, user: PresenceInfo): Promise<PresenceInfo[]> {
    let users = this.presence.get(sessionId) || [];
    const now = Date.now();
    // Update or add user
    const existingIndex = users.findIndex(u => u.id === user.id);
    if (existingIndex >= 0) {
      users[existingIndex] = { ...user, lastActive: now };
    } else {
      users.push({ ...user, lastActive: now });
    }
    // Cleanup stale users (inactive for > 30 seconds)
    users = users.filter(u => now - u.lastActive < 30000);
    this.presence.set(sessionId, users);
    return users;
  }
  async getPresence(sessionId: string): Promise<PresenceInfo[]> {
    let users = this.presence.get(sessionId) || [];
    const now = Date.now();
    // Cleanup stale users on read
    const activeUsers = users.filter(u => now - u.lastActive < 30000);
    if (activeUsers.length !== users.length) {
      this.presence.set(sessionId, activeUsers);
    }
    return activeUsers;
  }
  async removePresence(sessionId: string, userId: string): Promise<PresenceInfo[]> {
    let users = this.presence.get(sessionId) || [];
    users = users.filter(u => u.id !== userId);
    this.presence.set(sessionId, users);
    return users;
  }
}