import type { RepositoryMetadata, LicenseInfo } from './types';
interface GitHubRepoResponse {
  name: string;
  description: string;
  html_url: string;
  default_branch: string;
  license: {
    key: string;
    name: string;
    url: string;
  } | null;
  languages_url: string;
}
interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
  url: string;
}
interface GitHubTreeResponse {
  sha: string;
  url: string;
  tree: GitHubTreeItem[];
  truncated: boolean;
}
export class RepositoryLearner {
  private baseUrl = 'https://api.github.com';
  private userAgent = 'Aether-AI-Architect';
  private token?: string;
  constructor(token?: string) {
    this.token = token;
  }
  /**
   * Parse owner and repo from a GitHub URL
   */
  private parseUrl(url: string): { owner: string; repo: string } | null {
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname !== 'github.com') return null;
      const parts = urlObj.pathname.split('/').filter(Boolean);
      if (parts.length < 2) return null;
      return { owner: parts[0], repo: parts[1] };
    } catch {
      return null;
    }
  }
  /**
   * Helper to create headers with optional auth
   */
  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'User-Agent': this.userAgent,
      'Accept': 'application/vnd.github.v3+json'
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }
  /**
   * Fetch repository metadata
   */
  async fetchRepoMetadata(url: string): Promise<RepositoryMetadata> {
    const coords = this.parseUrl(url);
    if (!coords) throw new Error('Invalid GitHub URL');
    const response = await fetch(`${this.baseUrl}/repos/${coords.owner}/${coords.repo}`, {
      headers: this.getHeaders()
    });
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        throw new Error(`GitHub API rate limit exceeded. Please add a GitHub Token in Settings.`);
      }
      throw new Error(`Failed to fetch repo metadata: ${response.statusText}`);
    }
    const data = await response.json() as GitHubRepoResponse;
    const languages = await this.fetchLanguages(data.languages_url);
    const license = this.processLicense(data.license);
    return {
      url: data.html_url,
      name: data.name,
      description: data.description || '',
      languages,
      license,
      scannedAt: Date.now(),
      defaultBranch: data.default_branch
    };
  }
  /**
   * Fetch languages used in the repo
   */
  private async fetchLanguages(url: string): Promise<Record<string, number>> {
    try {
      const response = await fetch(url, {
        headers: this.getHeaders()
      });
      if (!response.ok) return {};
      return await response.json();
    } catch {
      return {};
    }
  }
  /**
   * Process license information
   */
  private processLicense(license: GitHubRepoResponse['license']): LicenseInfo | undefined {
    if (!license) return undefined;
    const key = license.key.toLowerCase();
    const info: LicenseInfo = {
      type: license.name,
      url: license.url,
      permissions: [],
      limitations: []
    };
    // Simple heuristics for common licenses
    if (key.includes('mit')) {
      info.permissions = ['commercial-use', 'modifications', 'distribution', 'private-use'];
      info.limitations = ['liability', 'warranty'];
    } else if (key.includes('apache')) {
      info.permissions = ['commercial-use', 'modifications', 'distribution', 'patent-use', 'private-use'];
      info.limitations = ['trademark-use', 'liability', 'warranty'];
    } else if (key.includes('gpl')) {
      info.permissions = ['commercial-use', 'modifications', 'distribution', 'patent-use'];
      info.limitations = ['liability', 'warranty'];
      info.permissions.push('same-license'); // Copyleft
    } else if (key.includes('bsd')) {
      info.permissions = ['commercial-use', 'modifications', 'distribution', 'private-use'];
      info.limitations = ['liability', 'warranty'];
    }
    return info;
  }
  /**
   * Fetch file tree and content of key architectural files
   */
  async analyzeRepository(url: string): Promise<{ metadata: RepositoryMetadata; context: string }> {
    const metadata = await this.fetchRepoMetadata(url);
    const coords = this.parseUrl(url);
    if (!coords) throw new Error('Invalid URL');
    // Fetch recursive tree
    const treeUrl = `${this.baseUrl}/repos/${coords.owner}/${coords.repo}/git/trees/${metadata.defaultBranch}?recursive=1`;
    const treeResponse = await fetch(treeUrl, {
      headers: this.getHeaders()
    });
    if (!treeResponse.ok) {
      throw new Error('Failed to fetch repository tree');
    }
    const treeData = await treeResponse.json() as GitHubTreeResponse;
    // Filter for key files to fetch content
    const keyFiles = [
      'package.json', 'tsconfig.json', 'README.md', 'requirements.txt', 'pyproject.toml',
      'Cargo.toml', 'go.mod', 'docker-compose.yml', 'Dockerfile', 'next.config.js',
      'vite.config.ts', 'vite.config.js', 'tailwind.config.js', 'tailwind.config.ts'
    ];
    // Also look for some source files to understand patterns (limit to a few)
    const sourceFiles = treeData.tree
      .filter(item => item.type === 'blob' && (
        item.path.endsWith('.tsx') ||
        item.path.endsWith('.ts') ||
        item.path.endsWith('.py') ||
        item.path.endsWith('.rs') ||
        item.path.endsWith('.go')
      ))
      .slice(0, 5); // Limit to 5 source files to avoid context overflow
    const filesToFetch = treeData.tree.filter(item =>
      item.type === 'blob' && keyFiles.includes(item.path.split('/').pop() || '')
    ).concat(sourceFiles);
    let context = `REPOSITORY ANALYSIS: ${metadata.name}\n`;
    context += `Description: ${metadata.description}\n`;
    context += `Languages: ${Object.keys(metadata.languages).join(', ')}\n`;
    context += `License: ${metadata.license?.type || 'Unknown'}\n\n`;
    context += `FILE STRUCTURE (Top 50 files):\n`;
    // List structure
    treeData.tree.slice(0, 50).forEach(item => {
      context += `- ${item.path} (${item.type})\n`;
    });
    context += `...(and ${Math.max(0, treeData.tree.length - 50)} more files)\n\n`;
    context += `KEY FILE CONTENTS:\n`;
    // Fetch contents
    for (const file of filesToFetch) {
      try {
        // Use raw content URL if possible, or API blob
        // API blob returns base64, raw is easier if public
        const rawUrl = `https://raw.githubusercontent.com/${coords.owner}/${coords.repo}/${metadata.defaultBranch}/${file.path}`;
        // Note: Raw content doesn't need auth usually if public, but if private repo support is added later, we'd need API
        // For now, try raw first, fallback to API if needed (though API has size limits)
        const contentResponse = await fetch(rawUrl);
        if (contentResponse.ok) {
          const text = await contentResponse.text();
          // Truncate large files
          const truncatedText = text.length > 5000 ? text.slice(0, 5000) + '\n...(truncated)' : text;
          context += `\n--- FILE: ${file.path} ---\n${truncatedText}\n`;
        }
      } catch (e) {
        console.error(`Failed to fetch content for ${file.path}`, e);
      }
    }
    return { metadata, context };
  }
}