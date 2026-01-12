import type { GitHubFile } from './types';
export class GitHubManager {
  private baseUrl = 'https://api.github.com';
  private token: string;
  private userAgent = 'Aether-AI-Architect';
  constructor(token: string) {
    this.token = token;
  }
  private getHeaders(): Record<string, string> {
    return {
      'Authorization': `Bearer ${this.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': this.userAgent,
      'Content-Type': 'application/json'
    };
  }
  async validateToken(): Promise<{ login: string; scopes: string[] }> {
    const response = await fetch(`${this.baseUrl}/user`, {
      headers: this.getHeaders()
    });
    if (!response.ok) {
      throw new Error(`Invalid GitHub token: ${response.statusText}`);
    }
    const data = await response.json() as { login: string };
    const scopesHeader = response.headers.get('x-oauth-scopes') || '';
    const scopes = scopesHeader.split(',').map(s => s.trim());
    return { login: data.login, scopes };
  }
  async createRepository(name: string, description: string, isPrivate: boolean): Promise<{ html_url: string; full_name: string; default_branch: string }> {
    const response = await fetch(`${this.baseUrl}/user/repos`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        name,
        description,
        private: isPrivate,
        auto_init: true // Initialize with README to create main branch
      })
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to create repository: ${error.message}`);
    }
    return await response.json() as { html_url: string; full_name: string; default_branch: string };
  }
  async getBranchSha(owner: string, repo: string, branch: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/ref/heads/${branch}`, {
      headers: this.getHeaders()
    });
    if (!response.ok) {
      throw new Error(`Failed to get branch SHA: ${response.statusText}`);
    }
    const data = await response.json() as { object: { sha: string } };
    return data.object.sha;
  }
  async createBlobs(owner: string, repo: string, files: GitHubFile[]): Promise<Map<string, string>> {
    const blobMap = new Map<string, string>();
    // Process in chunks to avoid rate limits
    const chunkSize = 5;
    for (let i = 0; i < files.length; i += chunkSize) {
      const chunk = files.slice(i, i + chunkSize);
      await Promise.all(chunk.map(async (file) => {
        try {
          const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/blobs`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify({
              content: file.content,
              encoding: 'utf-8'
            })
          });
          if (!response.ok) {
            console.error(`Failed to create blob for ${file.path}: ${response.statusText}`);
            return;
          }
          const data = await response.json() as { sha: string };
          blobMap.set(file.path, data.sha);
        } catch (error) {
          console.error(`Error creating blob for ${file.path}:`, error);
        }
      }));
    }
    return blobMap;
  }
  async createTree(owner: string, repo: string, blobs: Map<string, string>, baseTreeSha?: string): Promise<string> {
    const tree = Array.from(blobs.entries()).map(([path, sha]) => ({
      path,
      mode: '100644', // Standard file mode
      type: 'blob',
      sha
    }));
    const body: any = { tree };
    if (baseTreeSha) {
      body.base_tree = baseTreeSha;
    }
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/trees`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to create tree: ${error.message}`);
    }
    const data = await response.json() as { sha: string };
    return data.sha;
  }
  async createCommit(owner: string, repo: string, message: string, treeSha: string, parentSha?: string): Promise<string> {
    const body: any = {
      message,
      tree: treeSha,
    };
    if (parentSha) {
      body.parents = [parentSha];
    }
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/commits`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to create commit: ${error.message}`);
    }
    const data = await response.json() as { sha: string };
    return data.sha;
  }
  async updateRef(owner: string, repo: string, branch: string, commitSha: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({
        sha: commitSha,
        force: true // Force update to handle potential conflicts by overwriting (simplified for this agent)
      })
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to update ref: ${error.message}`);
    }
  }
  async createBranch(owner: string, repo: string, newBranch: string, baseSha: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/refs`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        ref: `refs/heads/${newBranch}`,
        sha: baseSha
      })
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to create branch: ${error.message}`);
    }
  }
  async createPullRequest(owner: string, repo: string, title: string, body: string, head: string, base: string): Promise<{ html_url: string }> {
    const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/pulls`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        title,
        body,
        head,
        base
      })
    });
    if (!response.ok) {
      const error = await response.json() as { message: string };
      throw new Error(`Failed to create PR: ${error.message}`);
    }
    return await response.json() as { html_url: string };
  }
  /**
   * High-level workflow to push changes
   */
  async pushChanges(owner: string, repo: string, branch: string, files: GitHubFile[], message: string): Promise<{ commitSha: string }> {
    // 1. Get latest commit SHA (if branch exists)
    let parentSha: string | undefined;
    let baseTreeSha: string | undefined;
    try {
      parentSha = await this.getBranchSha(owner, repo, branch);
      // Get the tree of the parent commit to use as base (for incremental updates)
      const commitResp = await fetch(`${this.baseUrl}/repos/${owner}/${repo}/git/commits/${parentSha}`, { headers: this.getHeaders() });
      if (commitResp.ok) {
        const commitData = await commitResp.json() as { tree: { sha: string } };
        baseTreeSha = commitData.tree.sha;
      }
    } catch (e) {
      // Branch might not exist or empty repo
      console.log(`Branch ${branch} not found or empty, starting fresh.`);
    }
    // 2. Create blobs
    const blobs = await this.createBlobs(owner, repo, files);
    // 3. Create tree
    const treeSha = await this.createTree(owner, repo, blobs, baseTreeSha);
    // 4. Create commit
    const commitSha = await this.createCommit(owner, repo, message, treeSha, parentSha);
    // 5. Update ref
    if (parentSha) {
      await this.updateRef(owner, repo, branch, commitSha);
    } else {
      // If no parent, we might need to create the ref if it doesn't exist, or update if it was just initialized
      try {
        await this.updateRef(owner, repo, branch, commitSha);
      } catch {
        // Try creating ref if update failed (e.g. new branch)
        await this.createBranch(owner, repo, branch, commitSha);
      }
    }
    return { commitSha };
  }
}