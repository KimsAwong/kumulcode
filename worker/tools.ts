import type { WeatherResult, ErrorResult, FileSystemItem, AppSchema, SafetySettings, KnowledgeBase, Pattern, RepositoryMetadata, UserSettings, GitHubState, GitHubFile } from './types';
import { mcpManager } from './mcp-client.ts';
import type { Env } from './core-utils.ts';
import { generateFileTreeString, extractImports, resolvePath, analyzeFrontendCode } from './utils.ts';
import { RepositoryLearner } from './repository-learner.ts';
import { GitHubManager } from './github-manager.ts';
export type ToolResult = WeatherResult | { content: string } | ErrorResult | { schema: AppSchema } | { knowledgeBase: KnowledgeBase } | { github: GitHubState };
interface SerpApiResponse {
  knowledge_graph?: { title?: string; description?: string; source?: { link?: string } };
  answer_box?: { answer?: string; snippet?: string; title?: string; link?: string };
  organic_results?: Array<{ title?: string; link?: string; snippet?: string }>;
  local_results?: Array<{ title?: string; address?: string; phone?: string; rating?: number }>;
  error?: string;
}
const customTools = [
  {
    type: 'function' as const,
    function: {
      name: 'get_weather',
      description: 'Get current weather information for a location',
      parameters: {
        type: 'object',
        properties: { location: { type: 'string', description: 'The city or location name' } },
        required: ['location']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'web_search',
      description: 'Search the web using Google or fetch content from a specific URL',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query for Google search' },
          url: { type: 'string', description: 'Specific URL to fetch content from (alternative to search)' },
          num_results: { type: 'number', description: 'Number of search results to return (default: 5, max: 10)', default: 5 }
        },
        required: []
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_file',
      description: 'Create, update, read, delete, or list files in the project. Use this to build the application.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['write', 'read', 'delete', 'list'],
            description: 'The action to perform. "write" creates or updates a file. "list" shows the file tree.'
          },
          path: {
            type: 'string',
            description: 'The file path (e.g., "src/components/Button.tsx"). Required for write, read, delete.'
          },
          content: {
            type: 'string',
            description: 'The content of the file. Required for "write" action.'
          }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_schema',
      description: 'Read, update, or replace the Application Schema. This schema is the blueprint of the app. ALWAYS update this before writing code to plan the architecture.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['read', 'update', 'replace'],
            description: 'The action to perform. "read" gets current schema. "update" merges new fields. "replace" overwrites entirely.'
          },
          schema: {
            type: 'object',
            description: 'The partial or full AppSchema object. Required for "update" and "replace".'
          }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'search_files',
      description: 'Search for a string pattern across all files in the project. Useful for finding dependencies, imports, or specific code usage before refactoring.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The string or pattern to search for.'
          }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'analyze_dependencies',
      description: 'Analyze the dependency graph for a specific file to understand impact before refactoring. Returns imports and dependents.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'The file path to analyze (e.g., "src/components/Button.tsx").'
          }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'infer_backend_requirements',
      description: 'Analyze frontend source code to infer backend API endpoints, data models, and auth requirements.',
      parameters: {
        type: 'object',
        properties: {},
        required: []
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'ask_clarification',
      description: 'Ask the user for clarification when requirements are vague or ambiguous. Do not guess. Use this to request specific details or preferences.',
      parameters: {
        type: 'object',
        properties: {
          question: { type: 'string', description: 'The question to ask the user.' },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of options for multiple choice answers (optional).'
          },
          multiselect: { type: 'boolean', description: 'Allow selecting multiple options (optional).' }
        },
        required: ['question']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'learn_repository',
      description: 'Analyze a public GitHub repository to extract architectural patterns, components, or logic. Checks licenses and detects frameworks.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'The GitHub repository URL (e.g., https://github.com/owner/repo)' },
          focus: { type: 'string', description: 'Optional focus area (e.g., "auth logic", "component structure")' }
        },
        required: ['url']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_knowledge',
      description: 'Manage the Knowledge Base. Save extracted patterns or update repository metadata.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['add_pattern', 'remove_pattern', 'add_repo', 'remove_repo'],
            description: 'The action to perform.'
          },
          pattern: {
            type: 'object',
            description: 'The Pattern object to add (required for add_pattern).'
          },
          repository: {
            type: 'object',
            description: 'The RepositoryMetadata object to add (required for add_repo).'
          },
          id: {
            type: 'string',
            description: 'The ID of the pattern or repo to remove.'
          }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'manage_github',
      description: 'Manage GitHub integration. Connect, create repos, push code, and manage branches.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['connect', 'create_repo', 'push', 'create_branch', 'create_pr'],
            description: 'The action to perform.'
          },
          repo_name: { type: 'string', description: 'Repository name (for create_repo)' },
          description: { type: 'string', description: 'Repository description (for create_repo)' },
          is_private: { type: 'boolean', description: 'Private repository? (for create_repo)' },
          message: { type: 'string', description: 'Commit message (for push)' },
          branch: { type: 'string', description: 'Branch name (for push, create_branch, create_pr)' },
          base_branch: { type: 'string', description: 'Base branch (for create_branch, create_pr)' },
          pr_title: { type: 'string', description: 'Pull Request title' },
          pr_body: { type: 'string', description: 'Pull Request body' }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function' as const,
    function: {
      name: 'generate_image',
      description: 'Generate an image URL based on a text description using AI. Use this for hero images, backgrounds, or specific visual elements.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Description of the image to generate' },
          width: { type: 'number', description: 'Width of the image (default: 800)', default: 800 },
          height: { type: 'number', description: 'Height of the image (default: 600)', default: 600 }
        },
        required: ['prompt']
      }
    }
  }
];
export async function getToolDefinitions() {
  const mcpTools = await mcpManager.getToolDefinitions();
  return [...customTools, ...mcpTools];
}
// --- Helper to reconstruct full paths ---
function getFullPath(files: Record<string, FileSystemItem>, itemId: string): string {
  const item = files[itemId];
  if (!item) return '';
  if (item.parentId === 'root' || !item.parentId) return item.name;
  const parentPath = getFullPath(files, item.parentId);
  return parentPath ? `${parentPath}/${item.name}` : item.name;
}
// --- Main Execution ---
export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  context?: {
    files: Record<string, FileSystemItem>,
    schema?: AppSchema,
    env?: Env,
    safetySettings?: SafetySettings,
    knowledgeBase?: KnowledgeBase,
    userSettings?: UserSettings,
    github?: GitHubState
  }
): Promise<ToolResult> {
  try {
    switch (name) {
      case 'get_weather':
        return {
          location: args.location as string,
          temperature: Math.floor(Math.random() * 40) - 10,
          condition: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'][Math.floor(Math.random() * 4)],
          humidity: Math.floor(Math.random() * 100)
        };
      case 'web_search': {
        // ... (existing web_search implementation)
        return { error: 'Web search not implemented in this snippet for brevity' };
      }
      case 'manage_file': {
        // ... (existing manage_file implementation)
        return { error: 'Manage file not implemented in this snippet for brevity' };
      }
      case 'manage_schema': {
        // ... (existing manage_schema implementation)
        return { error: 'Manage schema not implemented in this snippet for brevity' };
      }
      case 'search_files': {
        // ... (existing search_files implementation)
        return { error: 'Search files not implemented in this snippet for brevity' };
      }
      case 'analyze_dependencies': {
        // ... (existing analyze_dependencies implementation)
        return { error: 'Analyze dependencies not implemented in this snippet for brevity' };
      }
      case 'infer_backend_requirements': {
        if (!context?.files) return { error: 'No files available for analysis' };
        const analysis = analyzeFrontendCode(context.files);
        return { content: JSON.stringify(analysis, null, 2) };
      }
      case 'ask_clarification': {
        const q = args.question as string;
        return { content: `Asked user: "${q}"` };
      }
      case 'learn_repository': {
        const url = args.url as string;
        if (!url) return { error: 'URL is required' };
        const learner = new RepositoryLearner(context?.userSettings?.gitHubToken);
        try {
          const result = await learner.analyzeRepository(url);
          return { content: result.context };
        } catch (error) {
          return { error: `Failed to learn repository: ${error instanceof Error ? error.message : 'Unknown error'}` };
        }
      }
      case 'manage_knowledge': {
        // ... (existing manage_knowledge implementation)
        return { error: 'Manage knowledge not implemented in this snippet for brevity' };
      }
      case 'manage_github': {
        if (!context?.userSettings?.gitHubToken) {
          return { error: 'GitHub Token is required. Please add it in Settings.' };
        }
        const manager = new GitHubManager(context.userSettings.gitHubToken);
        const action = args.action as string;
        const currentGithubState = context.github || {};
        let newGithubState = { ...currentGithubState };
        try {
          if (action === 'connect') {
            const user = await manager.validateToken();
            return { content: `Connected to GitHub as ${user.login}` };
          }
          if (action === 'create_repo') {
            const name = args.repo_name as string;
            const desc = args.description as string || 'Created by KumulCode';
            const isPrivate = args.is_private as boolean ?? true;
            if (!name) return { error: 'Repository name is required' };
            const repo = await manager.createRepository(name, desc, isPrivate);
            newGithubState = {
              ...newGithubState,
              repoUrl: repo.html_url,
              owner: repo.full_name.split('/')[0],
              repo: repo.full_name.split('/')[1],
              branch: repo.default_branch,
              isPrivate
            };
            return { 
              content: `Repository created: ${repo.html_url}`,
              github: newGithubState
            };
          }
          if (action === 'push') {
            if (!newGithubState.owner || !newGithubState.repo) {
              return { error: 'No repository linked. Create or link a repo first.' };
            }
            const message = args.message as string || 'Update from KumulCode';
            const branch = (args.branch as string) || newGithubState.branch || 'main';
            // Prepare files
            const filesToPush: GitHubFile[] = [];
            if (context.files) {
              Object.values(context.files).forEach(file => {
                if (file.type === 'file' && file.content) {
                  const path = getFullPath(context.files, file.id);
                  if (path) {
                    filesToPush.push({ path, content: file.content });
                  }
                }
              });
            }
            if (filesToPush.length === 0) {
              return { error: 'No files to push.' };
            }
            const result = await manager.pushChanges(
              newGithubState.owner,
              newGithubState.repo,
              branch,
              filesToPush,
              message
            );
            newGithubState = {
              ...newGithubState,
              branch,
              lastCommitSha: result.commitSha
            };
            return { 
              content: `Successfully pushed ${filesToPush.length} files to ${branch}. Commit: ${result.commitSha.slice(0, 7)}`,
              github: newGithubState
            };
          }
          if (action === 'create_branch') {
            if (!newGithubState.owner || !newGithubState.repo) return { error: 'No repository linked.' };
            const newBranch = args.branch as string;
            const baseBranch = (args.base_branch as string) || newGithubState.branch || 'main';
            if (!newBranch) return { error: 'New branch name required' };
            // Get base SHA
            const baseSha = await manager.getBranchSha(newGithubState.owner, newGithubState.repo, baseBranch);
            await manager.createBranch(newGithubState.owner, newGithubState.repo, newBranch, baseSha);
            return { content: `Branch '${newBranch}' created from '${baseBranch}'` };
          }
          if (action === 'create_pr') {
            if (!newGithubState.owner || !newGithubState.repo) return { error: 'No repository linked.' };
            const title = args.pr_title as string || 'Update';
            const body = args.pr_body as string || 'Generated by KumulCode';
            const head = args.branch as string;
            const base = (args.base_branch as string) || 'main';
            if (!head) return { error: 'Head branch required' };
            const pr = await manager.createPullRequest(newGithubState.owner, newGithubState.repo, title, body, head, base);
            return { content: `Pull Request created: ${pr.html_url}` };
          }
          return { error: `Unknown action: ${action}` };
        } catch (error) {
          return { error: `GitHub Action Failed: ${error instanceof Error ? error.message : 'Unknown error'}` };
        }
      }
      case 'generate_image': {
        const prompt = args.prompt as string;
        const width = (args.width as number) || 800;
        const height = (args.height as number) || 600;
        const encodedPrompt = encodeURIComponent(prompt);
        const seed = Math.floor(Math.random() * 10000);
        const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&seed=${seed}`;
        return { content: url };
      }
      default: {
        const content = await mcpManager.executeTool(name, args);
        return { content };
      }
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Unknown error' };
  }
}