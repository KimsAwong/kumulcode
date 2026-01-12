import type { FileSystemItem, AppSchema } from './types';
export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  files: Record<string, FileSystemItem>;
  schema: AppSchema;
}
const REACT_STARTER_FILES: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  // Configuration Files
  'package-json': {
    id: 'package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "name": "aether-app",
      "private": true,
      "version": "0.0.0",
      "type": "module",
      "scripts": {
        "dev": "vite",
        "build": "tsc && vite build",
        "preview": "vite preview"
      },
      "dependencies": {
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "lucide-react": "^0.344.0",
        "clsx": "^2.1.0",
        "tailwind-merge": "^2.2.1",
        "framer-motion": "^11.0.8",
        "react-router-dom": "^6.22.3"
      },
      "devDependencies": {
        "@types/react": "^18.3.3",
        "@types/react-dom": "^18.3.0",
        "@vitejs/plugin-react": "^4.2.1",
        "autoprefixer": "^10.4.19",
        "postcss": "^8.4.38",
        "tailwindcss": "^3.4.3",
        "typescript": "^5.2.2",
        "vite": "^5.2.0"
      }
    }, null, 2)
  },
  'vite-config': {
    id: 'vite-config',
    name: 'vite.config.ts',
    type: 'file',
    parentId: 'root',
    content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
})`
  },
  'tsconfig': {
    id: 'tsconfig',
    name: 'tsconfig.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "files": [],
      "references": [
        { "path": "./tsconfig.app.json" },
        { "path": "./tsconfig.node.json" }
      ]
    }, null, 2)
  },
  'tsconfig-app': {
    id: 'tsconfig-app',
    name: 'tsconfig.app.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "compilerOptions": {
        "target": "ES2020",
        "useDefineForClassFields": true,
        "lib": ["ES2020", "DOM", "DOM.Iterable"],
        "module": "ESNext",
        "skipLibCheck": true,
        "moduleResolution": "bundler",
        "allowImportingTsExtensions": true,
        "isolatedModules": true,
        "moduleDetection": "force",
        "noEmit": true,
        "jsx": "react-jsx",
        "strict": true,
        "noUnusedLocals": true,
        "noUnusedParameters": true,
        "noFallthroughCasesInSwitch": true
      },
      "include": ["src"]
    }, null, 2)
  },
  'tsconfig-node': {
    id: 'tsconfig-node',
    name: 'tsconfig.node.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "compilerOptions": {
        "target": "ES2022",
        "lib": ["ES2023"],
        "module": "ESNext",
        "skipLibCheck": true,
        "moduleResolution": "bundler",
        "allowImportingTsExtensions": true,
        "isolatedModules": true,
        "moduleDetection": "force",
        "noEmit": true
      },
      "include": ["vite.config.ts"]
    }, null, 2)
  },
  'tailwind-config': {
    id: 'tailwind-config',
    name: 'tailwind.config.js',
    type: 'file',
    parentId: 'root',
    content: `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}`
  },
  'postcss-config': {
    id: 'postcss-config',
    name: 'postcss.config.js',
    type: 'file',
    parentId: 'root',
    content: `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}`
  },
  'index-html': {
    id: 'index-html',
    name: 'index.html',
    type: 'file',
    parentId: 'root',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Aether App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`
  },
  // Source Folder
  'src-folder': {
    id: 'src-folder',
    name: 'src',
    type: 'folder',
    parentId: 'root',
    isOpen: true
  },
  'main-tsx': {
    id: 'main-tsx',
    name: 'main.tsx',
    type: 'file',
    parentId: 'src-folder',
    content: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`
  },
  'app-tsx': {
    id: 'app-tsx',
    name: 'App.tsx',
    type: 'file',
    parentId: 'src-folder',
    content: `import React from 'react';
import { Rocket, CheckCircle2 } from 'lucide-react';
export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="relative">
          <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full" />
          <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-500/20 mb-4">
            <Rocket className="w-12 h-12" />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            Ready for Liftoff
          </h1>
          <p className="text-slate-400 text-lg">
            Your React application is set up and ready to go. Start editing to build something amazing.
          </p>
        </div>
        <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm text-left space-y-3">
          <div className="flex items-center gap-3 text-slate-300">
            <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
            <span>Vite + React configured</span>
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
            <span>Tailwind CSS installed</span>
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
            <span>Lucide Icons ready</span>
          </div>
        </div>
        <p className="text-xs text-slate-600 font-mono">
          Edit src/App.tsx to get started
        </p>
      </div>
    </div>
  );
}`
  },
  'index-css': {
    id: 'index-css',
    name: 'index.css',
    type: 'file',
    parentId: 'src-folder',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;
:root {
  font-family: Inter, system-ui, Avenir, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  font-weight: 400;
}
body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}`
  },
  'vite-env': {
    id: 'vite-env',
    name: 'vite-env.d.ts',
    type: 'file',
    parentId: 'src-folder',
    content: `/// <reference types="vite/client" />`
  }
};
const REACT_STARTER_SCHEMA: AppSchema = {
  metadata: {
    name: "React Starter App",
    description: "A modern React application with Vite and Tailwind CSS",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "React",
      language: "TypeScript",
      styling: "Tailwind CSS",
      buildTool: "Vite",
      uiLibrary: "None",
      stateManagement: "None"
    },
    backend: {
      runtime: "None",
      framework: "None",
      language: "None",
      type: "serverless",
      apiType: "None"
    },
    database: {
      type: "None",
      orm: "None",
      provider: "None"
    },
    infrastructure: {
      provider: "Netlify",
      type: "Static",
      deployment: "Manual"
    }
  },
  targets: [{ name: 'web', framework: 'React', language: 'TypeScript' }],
  constraints: [],
  navigation: {
    routes: [
      {
        path: "/",
        component: "App",
        label: "Home",
        exact: true
      }
    ]
  },
  components: [
    {
      name: "App",
      description: "Main application component serving as the landing page",
      path: "src/App.tsx"
    }
  ],
  backend: {
    endpoints: []
  },
  database: {
    models: []
  },
  features: [
    {
      name: "Vite Configuration",
      description: "Fast build tool and development server",
      status: "completed",
      priority: "high"
    },
    {
      name: "Tailwind CSS",
      description: "Utility-first CSS framework for styling",
      status: "completed",
      priority: "high"
    }
  ]
};
// --- SaaS Starter Definitions ---
const SAAS_STARTER_FILES: Record<string, FileSystemItem> = {
  ...REACT_STARTER_FILES,
  // Overwrite package.json to include extra deps
  'package-json': {
    id: 'package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "name": "aether-saas",
      "private": true,
      "version": "0.1.0",
      "type": "module",
      "scripts": {
        "dev": "vite",
        "build": "tsc && vite build",
        "preview": "vite preview"
      },
      "dependencies": {
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "lucide-react": "^0.344.0",
        "clsx": "^2.1.0",
        "tailwind-merge": "^2.2.1",
        "framer-motion": "^11.0.8",
        "react-router-dom": "^6.22.3",
        "react-hook-form": "^7.51.0",
        "@hookform/resolvers": "^3.3.4",
        "zod": "^3.22.4"
      },
      "devDependencies": {
        "@types/react": "^18.3.3",
        "@types/react-dom": "^18.3.0",
        "@vitejs/plugin-react": "^4.2.1",
        "autoprefixer": "^10.4.19",
        "postcss": "^8.4.38",
        "tailwindcss": "^3.4.3",
        "typescript": "^5.2.2",
        "vite": "^5.2.0"
      }
    }, null, 2)
  },
  // Create folders
  'src-lib': { id: 'src-lib', name: 'lib', type: 'folder', parentId: 'src-folder', isOpen: true },
  'src-contexts': { id: 'src-contexts', name: 'contexts', type: 'folder', parentId: 'src-folder', isOpen: true },
  'src-types': { id: 'src-types', name: 'types', type: 'folder', parentId: 'src-folder', isOpen: true },
  'src-pages': { id: 'src-pages', name: 'pages', type: 'folder', parentId: 'src-folder', isOpen: true },
  'src-components': { id: 'src-components', name: 'components', type: 'folder', parentId: 'src-folder', isOpen: true },
  'src-components-ui': { id: 'src-components-ui', name: 'ui', type: 'folder', parentId: 'src-components', isOpen: true },
  // Types
  'types-index': {
    id: 'types-index',
    name: 'index.ts',
    type: 'file',
    parentId: 'src-types',
    content: `export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  createdAt: string;
}
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}`
  },
  // Mock DB
  'lib-db': {
    id: 'lib-db',
    name: 'db.ts',
    type: 'file',
    parentId: 'src-lib',
    content: `// Simple LocalStorage wrapper to simulate a database
export const db = {
  get: <T>(table: string): T[] => {
    try {
      const data = localStorage.getItem(table);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('DB Read Error', e);
      return [];
    }
  },
  set: <T>(table: string, data: T[]): void => {
    try {
      localStorage.setItem(table, JSON.stringify(data));
    } catch (e) {
      console.error('DB Write Error', e);
    }
  },
  insert: <T extends { id: string }>(table: string, item: T): T => {
    const items = db.get<T>(table);
    items.push(item);
    db.set(table, items);
    return item;
  },
  findById: <T extends { id: string }>(table: string, id: string): T | undefined => {
    const items = db.get<T>(table);
    return items.find(i => i.id === id);
  }
};`
  },
  // Mock Auth Service
  'lib-auth': {
    id: 'lib-auth',
    name: 'auth.ts',
    type: 'file',
    parentId: 'src-lib',
    content: `import { User } from '../types';
import { db } from './db';
const SESSION_KEY = 'app_session';
const USERS_TABLE = 'users';
export const auth = {
  async signIn(email: string): Promise<User> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    // Mock login - in real app, verify password
    let user = db.get<User>(USERS_TABLE).find(u => u.email === email);
    if (!user) {
      // Auto-register for demo purposes
      user = {
        id: crypto.randomUUID(),
        email,
        name: email.split('@')[0],
        role: 'user',
        createdAt: new Date().toISOString()
      };
      db.insert(USERS_TABLE, user);
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },
  async signOut(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 400));
    localStorage.removeItem(SESSION_KEY);
  },
  async getSession(): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const session = localStorage.getItem(SESSION_KEY);
    return session ? JSON.parse(session) : null;
  }
};`
  },
  // Auth Context
  'auth-context': {
    id: 'auth-context',
    name: 'AuthContext.tsx',
    type: 'file',
    parentId: 'src-contexts',
    content: `import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, AuthState } from '../types';
import { auth } from '../lib/auth';
interface AuthContextType extends AuthState {
  signIn: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true
  });
  useEffect(() => {
    auth.getSession().then(user => {
      setState({
        user,
        isAuthenticated: !!user,
        isLoading: false
      });
    });
  }, []);
  const signIn = async (email: string) => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const user = await auth.signIn(email);
      setState({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  };
  const signOut = async () => {
    setState(prev => ({ ...prev, isLoading: true }));
    await auth.signOut();
    setState({ user: null, isAuthenticated: false, isLoading: false });
  };
  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};`
  },
  // Protected Route Component
  'protected-route': {
    id: 'protected-route',
    name: 'ProtectedRoute.tsx',
    type: 'file',
    parentId: 'src-components',
    content: `import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Loader2 } from 'lucide-react';
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-4 text-center">
        <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-gray-500 mb-4">Please sign in to view this page.</p>
      </div>
    );
  }
  return <>{children}</>;
}`
  },
  // Main App Entry
  'app-tsx': {
    id: 'app-tsx',
    name: 'App.tsx',
    type: 'file',
    parentId: 'src-folder',
    content: `import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Shield, LogOut, User as UserIcon, LayoutDashboard } from 'lucide-react';
function Dashboard() {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-xl text-blue-600">
          <Shield className="w-6 h-6" />
          <span>SaaS Starter</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <UserIcon className="w-4 h-4" />
            {user?.name}
          </div>
          <button 
            onClick={() => signOut()}
            className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <h3 className="font-semibold text-gray-900 mb-2">User Profile</h3>
            <pre className="bg-gray-50 p-4 rounded-lg text-xs overflow-auto">
              {JSON.stringify(user, null, 2)}
            </pre>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border md:col-span-2">
            <h3 className="font-semibold text-gray-900 mb-4">Dashboard Content</h3>
            <div className="h-48 bg-gray-50 rounded-lg border border-dashed border-gray-200 flex items-center justify-center text-gray-400">
              Your app content goes here
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await signIn(email);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-gray-500 mt-2">Sign in to access your dashboard</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="you@example.com"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p className="text-xs text-center text-gray-400 mt-6">
          Demo Mode: Enter any email to sign in
        </p>
      </div>
    </div>
  );
}
function AppContent() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Dashboard /> : <Login />;
}
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}`
  }
};
const SAAS_STARTER_SCHEMA: AppSchema = {
  metadata: {
    name: "SaaS Starter",
    description: "Enterprise-ready template with Auth, Database & API patterns",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "React",
      language: "TypeScript",
      styling: "Tailwind CSS",
      buildTool: "Vite",
      uiLibrary: "shadcn/ui",
      stateManagement: "Context API"
    },
    backend: {
      runtime: "Browser",
      framework: "Mock Service",
      language: "TypeScript",
      type: "serverless",
      apiType: "REST"
    },
    database: {
      type: "NoSQL",
      orm: "None",
      provider: "LocalStorage"
    },
    infrastructure: {
      provider: "Vercel",
      type: "Serverless",
      deployment: "Automated"
    }
  },
  targets: [{ name: 'web', framework: 'React', language: 'TypeScript' }],
  auth: {
    provider: 'Custom',
    strategy: 'Context API',
    roles: [
      { role: 'admin', permissions: ['read:all', 'write:all'] },
      { role: 'user', permissions: ['read:own', 'write:own'] }
    ]
  },
  constraints: [],
  navigation: {
    routes: [
      { path: "/", component: "Dashboard", label: "Dashboard", exact: true },
      { path: "/login", component: "Login", label: "Login" }
    ]
  },
  components: [
    { name: "App", description: "Root component with AuthProvider", path: "src/App.tsx" },
    { name: "ProtectedRoute", description: "Route wrapper for auth checks", path: "src/components/ProtectedRoute.tsx" }
  ],
  backend: {
    endpoints: [
      { method: "POST", path: "/api/auth/login", description: "Simulated login endpoint" },
      { method: "GET", path: "/api/user/me", description: "Get current user session" }
    ]
  },
  database: {
    models: [
      {
        name: "User",
        fields: {
          id: "string",
          email: "string",
          name: "string",
          role: "'user' | 'admin'",
          createdAt: "string"
        }
      }
    ]
  },
  features: [
    { name: "Authentication", description: "Mock auth service with context", status: "completed", priority: "high" },
    { name: "Database", description: "LocalStorage wrapper for data persistence", status: "completed", priority: "high" },
    { name: "TypeScript", description: "Strict typing for all models", status: "completed", priority: "high" }
  ]
};
// --- Monorepo Starter Definitions ---
const MONOREPO_STARTER_FILES: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  'package-json': {
    id: 'package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "name": "aether-monorepo",
      "private": true,
      "workspaces": [
        "apps/*",
        "packages/*"
      ],
      "scripts": {
        "build": "turbo run build",
        "dev": "turbo run dev",
        "lint": "turbo run lint"
      },
      "devDependencies": {
        "turbo": "latest"
      }
    }, null, 2)
  },
  'apps': { id: 'apps', name: 'apps', type: 'folder', parentId: 'root', isOpen: true },
  'packages': { id: 'packages', name: 'packages', type: 'folder', parentId: 'root', isOpen: true },
  // apps/web
  'apps-web': { id: 'apps-web', name: 'web', type: 'folder', parentId: 'apps', isOpen: true },
  'apps-web-pkg': {
    id: 'apps-web-pkg',
    name: 'package.json',
    type: 'file',
    parentId: 'apps-web',
    content: JSON.stringify({
      "name": "web",
      "version": "0.0.0",
      "private": true,
      "scripts": {
        "dev": "vite",
        "build": "tsc && vite build"
      },
      "dependencies": {
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "ui": "*"
      },
      "devDependencies": {
        "@vitejs/plugin-react": "^4.2.1",
        "vite": "^5.2.0"
      }
    }, null, 2)
  },
  'apps-web-src': { id: 'apps-web-src', name: 'src', type: 'folder', parentId: 'apps-web', isOpen: true },
  'apps-web-app': {
    id: 'apps-web-app',
    name: 'App.tsx',
    type: 'file',
    parentId: 'apps-web-src',
    content: `import React from 'react';
import { Button } from 'ui';
export default function App() {
  return (
    <div className="p-4">
      <h1>Web App</h1>
      <Button onClick={() => alert('Clicked!')}>Shared Button</Button>
    </div>
  );
}`
  },
  'apps-web-main': {
    id: 'apps-web-main',
    name: 'main.tsx',
    type: 'file',
    parentId: 'apps-web-src',
    content: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`
  },
  'apps-web-css': {
    id: 'apps-web-css',
    name: 'index.css',
    type: 'file',
    parentId: 'apps-web-src',
    content: `body { margin: 0; font-family: system-ui, sans-serif; }`
  },
  'apps-web-index': {
    id: 'apps-web-index',
    name: 'index.html',
    type: 'file',
    parentId: 'apps-web',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Web App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`
  },
  'apps-web-vite': {
    id: 'apps-web-vite',
    name: 'vite.config.ts',
    type: 'file',
    parentId: 'apps-web',
    content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
})`
  },
  // apps/mobile (Expo)
  'apps-mobile': { id: 'apps-mobile', name: 'mobile', type: 'folder', parentId: 'apps', isOpen: true },
  'apps-mobile-pkg': {
    id: 'apps-mobile-pkg',
    name: 'package.json',
    type: 'file',
    parentId: 'apps-mobile',
    content: JSON.stringify({
      "name": "mobile",
      "version": "0.0.0",
      "private": true,
      "scripts": {
        "start": "expo start",
        "android": "expo start --android",
        "ios": "expo start --ios"
      },
      "dependencies": {
        "expo": "~50.0.0",
        "react-native": "0.73.0",
        "react": "18.2.0",
        "ui": "*"
      }
    }, null, 2)
  },
  'apps-mobile-app': {
    id: 'apps-mobile-app',
    name: 'App.tsx',
    type: 'file',
    parentId: 'apps-mobile',
    content: `import React from 'react';
import { Text, View } from 'react-native';
export default function App() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Mobile App (Expo)</Text>
    </View>
  );
}`
  },
  // apps/desktop (Electron)
  'apps-desktop': { id: 'apps-desktop', name: 'desktop', type: 'folder', parentId: 'apps', isOpen: true },
  'apps-desktop-pkg': {
    id: 'apps-desktop-pkg',
    name: 'package.json',
    type: 'file',
    parentId: 'apps-desktop',
    content: JSON.stringify({
      "name": "desktop",
      "version": "0.0.0",
      "main": "main.js",
      "scripts": {
        "start": "electron ."
      },
      "devDependencies": {
        "electron": "^28.0.0"
      }
    }, null, 2)
  },
  'apps-desktop-main': {
    id: 'apps-desktop-main',
    name: 'main.js',
    type: 'file',
    parentId: 'apps-desktop',
    content: `const { app, BrowserWindow } = require('electron')
const createWindow = () => {
  const win = new BrowserWindow({
    width: 800,
    height: 600
  })
  win.loadFile('index.html')
}
app.whenReady().then(() => {
  createWindow()
})`
  },
  'apps-desktop-index': {
    id: 'apps-desktop-index',
    name: 'index.html',
    type: 'file',
    parentId: 'apps-desktop',
    content: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <title>Desktop App</title>
    <style>body { font-family: system-ui; padding: 20px; }</style>
  </head>
  <body>
    <h1>Hello from Electron!</h1>
    <p>Welcome to your desktop application.</p>
  </body>
</html>`
  },
  // apps/api (Node/Express)
  'apps-api': { id: 'apps-api', name: 'api', type: 'folder', parentId: 'apps', isOpen: true },
  'apps-api-pkg': {
    id: 'apps-api-pkg',
    name: 'package.json',
    type: 'file',
    parentId: 'apps-api',
    content: JSON.stringify({
      "name": "api",
      "version": "0.0.0",
      "scripts": {
        "start": "node index.js",
        "dev": "nodemon index.js"
      },
      "dependencies": {
        "express": "^4.18.2",
        "cors": "^2.8.5"
      }
    }, null, 2)
  },
  'apps-api-index': {
    id: 'apps-api-index',
    name: 'index.js',
    type: 'file',
    parentId: 'apps-api',
    content: `const express = require('express');
const app = express();
const port = 3000;
app.get('/', (req, res) => {
  res.json({ message: 'Hello from API' });
});
app.listen(port, () => {
  console.log(\`API running on port \${port}\`);
});`
  },
  // packages/ui
  'packages-ui': { id: 'packages-ui', name: 'ui', type: 'folder', parentId: 'packages', isOpen: true },
  'packages-ui-pkg': {
    id: 'packages-ui-pkg',
    name: 'package.json',
    type: 'file',
    parentId: 'packages-ui',
    content: JSON.stringify({
      "name": "ui",
      "version": "0.0.0",
      "main": "./index.tsx",
      "types": "./index.tsx",
      "dependencies": {
        "react": "^18.3.1"
      }
    }, null, 2)
  },
  'packages-ui-index': {
    id: 'packages-ui-index',
    name: 'index.tsx',
    type: 'file',
    parentId: 'packages-ui',
    content: `import React from 'react';
export * from './Button';`
  },
  'packages-ui-button': {
    id: 'packages-ui-button',
    name: 'Button.tsx',
    type: 'file',
    parentId: 'packages-ui',
    content: `import React from 'react';
export const Button = ({ children, onClick }: { children: React.ReactNode, onClick?: () => void }) => {
  return (
    <button 
      onClick={onClick}
      style={{ padding: '8px 16px', background: 'blue', color: 'white', borderRadius: '4px' }}
    >
      {children}
    </button>
  );
};`
  }
};
const MONOREPO_STARTER_SCHEMA: AppSchema = {
  metadata: {
    name: "Monorepo Starter",
    description: "Multi-platform workspace (Web, Mobile, Desktop, API)",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "React, React Native, Electron",
      language: "TypeScript",
      styling: "None",
      buildTool: "Turbo",
      uiLibrary: "None",
      stateManagement: "None"
    },
    backend: {
      runtime: "Node.js",
      framework: "Express",
      language: "JavaScript",
      type: "server",
      apiType: "REST"
    },
    database: {
      type: "None",
      orm: "None",
      provider: "None"
    },
    infrastructure: {
      provider: "Vercel",
      type: "Serverless",
      deployment: "Automated"
    }
  },
  targets: [
    { name: 'web', framework: 'React', language: 'TypeScript' },
    { name: 'android', framework: 'React Native', language: 'TypeScript' },
    { name: 'ios', framework: 'React Native', language: 'TypeScript' },
    { name: 'desktop', framework: 'Electron', language: 'JavaScript' },
    { name: 'api', framework: 'Express', language: 'JavaScript' }
  ],
  constraints: [],
  navigation: {
    routes: []
  },
  components: [],
  backend: {
    endpoints: [
      { method: "GET", path: "/", description: "API Health Check" }
    ]
  },
  database: {
    models: []
  },
  features: [
    { name: "Workspaces", description: "Yarn/NPM/Bun workspaces configuration", status: "completed", priority: "high" },
    { name: "Shared UI", description: "Isolated UI component package", status: "completed", priority: "high" },
    { name: "Multi-Platform", description: "Web, Mobile, and Desktop apps configured", status: "completed", priority: "high" }
  ]
};
// --- Vue Starter Definitions ---
const VUE_STARTER_FILES: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  'package-json': {
    id: 'package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "name": "vue-starter",
      "private": true,
      "version": "0.0.0",
      "type": "module",
      "scripts": {
        "dev": "vite",
        "build": "vue-tsc && vite build",
        "preview": "vite preview"
      },
      "dependencies": {
        "vue": "^3.4.0"
      },
      "devDependencies": {
        "@vitejs/plugin-vue": "^5.0.0",
        "typescript": "^5.2.0",
        "vite": "^5.2.0",
        "vue-tsc": "^2.0.0"
      }
    }, null, 2)
  },
  'vite-config': {
    id: 'vite-config',
    name: 'vite.config.ts',
    type: 'file',
    parentId: 'root',
    content: `import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins: [vue()],
})`
  },
  'index-html': {
    id: 'index-html',
    name: 'index.html',
    type: 'file',
    parentId: 'root',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Vite + Vue + TS</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>`
  },
  'src-folder': {
    id: 'src-folder',
    name: 'src',
    type: 'folder',
    parentId: 'root',
    isOpen: true
  },
  'main-ts': {
    id: 'main-ts',
    name: 'main.ts',
    type: 'file',
    parentId: 'src-folder',
    content: `import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
createApp(App).mount('#app')`
  },
  'style-css': {
    id: 'style-css',
    name: 'style.css',
    type: 'file',
    parentId: 'src-folder',
    content: `body {
  margin: 0;
  font-family: Inter, system-ui, Avenir, Helvetica, Arial, sans-serif;
}`
  },
  'app-vue': {
    id: 'app-vue',
    name: 'App.vue',
    type: 'file',
    parentId: 'src-folder',
    content: `<script setup lang="ts">
import { ref } from 'vue'
const count = ref(0)
</script>
<template>
  <div class="container">
    <h1>Vue + Vite</h1>
    <div class="card">
      <button type="button" @click="count++">count is {{ count }}</button>
      <p>
        Edit
        <code>src/App.vue</code> to test HMR
      </p>
    </div>
  </div>
</template>
<style scoped>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}
.card {
  padding: 2em;
}
</style>`
  }
};
const VUE_STARTER_SCHEMA: AppSchema = {
  metadata: {
    name: "Vue Starter",
    description: "Vue 3 + Vite + TypeScript boilerplate",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "Vue",
      language: "TypeScript",
      styling: "CSS",
      buildTool: "Vite",
      uiLibrary: "None",
      stateManagement: "Ref/Reactive"
    },
    backend: {
      runtime: "None",
      framework: "None",
      language: "None",
      type: "serverless",
      apiType: "None"
    },
    database: {
      type: "None",
      orm: "None",
      provider: "None"
    },
    infrastructure: {
      provider: "Vercel",
      type: "Static",
      deployment: "Manual"
    }
  },
  targets: [{ name: 'web', framework: 'Vue', language: 'TypeScript' }],
  constraints: [],
  navigation: { routes: [] },
  components: [
    { name: "App", description: "Root Vue component", path: "src/App.vue" }
  ],
  backend: { endpoints: [] },
  database: { models: [] },
  features: [
    { name: "Vue 3", description: "Progressive JavaScript Framework", status: "completed", priority: "high" },
    { name: "Vite", description: "Next Generation Frontend Tooling", status: "completed", priority: "high" }
  ]
};
// --- Svelte Starter Definitions ---
const SVELTE_STARTER_FILES: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  'package-json': {
    id: 'package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'root',
    content: JSON.stringify({
      "name": "svelte-starter",
      "private": true,
      "version": "0.0.0",
      "type": "module",
      "scripts": {
        "dev": "vite",
        "build": "vite build",
        "preview": "vite preview",
        "check": "svelte-check --tsconfig ./tsconfig.json"
      },
      "dependencies": {
        "svelte": "^4.2.0"
      },
      "devDependencies": {
        "@sveltejs/vite-plugin-svelte": "^3.0.0",
        "svelte-check": "^3.6.0",
        "tslib": "^2.6.0",
        "typescript": "^5.2.0",
        "vite": "^5.2.0"
      }
    }, null, 2)
  },
  'vite-config': {
    id: 'vite-config',
    name: 'vite.config.ts',
    type: 'file',
    parentId: 'root',
    content: `import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [svelte()],
})`
  },
  'index-html': {
    id: 'index-html',
    name: 'index.html',
    type: 'file',
    parentId: 'root',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Vite + Svelte + TS</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>`
  },
  'src-folder': {
    id: 'src-folder',
    name: 'src',
    type: 'folder',
    parentId: 'root',
    isOpen: true
  },
  'main-ts': {
    id: 'main-ts',
    name: 'main.ts',
    type: 'file',
    parentId: 'src-folder',
    content: `import './app.css'
import App from './App.svelte'
const app = new App({
  target: document.getElementById('app')!,
})
export default app`
  },
  'app-css': {
    id: 'app-css',
    name: 'app.css',
    type: 'file',
    parentId: 'src-folder',
    content: `body {
  margin: 0;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
}`
  },
  'app-svelte': {
    id: 'app-svelte',
    name: 'App.svelte',
    type: 'file',
    parentId: 'src-folder',
    content: `<script lang="ts">
  let count = 0
  const increment = () => {
    count += 1
  }
</script>
<main>
  <div class="card">
    <h1>Svelte + Vite</h1>
    <button on:click={increment}>
      count is {count}
    </button>
    <p>
      Edit <code>src/App.svelte</code> to test HMR
    </p>
  </div>
</main>
<style>
  main {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
  }
  .card {
    padding: 2em;
    text-align: center;
  }
</style>`
  }
};
const SVELTE_STARTER_SCHEMA: AppSchema = {
  metadata: {
    name: "Svelte Starter",
    description: "Svelte 4 + Vite + TypeScript boilerplate",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "Svelte",
      language: "TypeScript",
      styling: "CSS",
      buildTool: "Vite",
      uiLibrary: "None",
      stateManagement: "Stores"
    },
    backend: {
      runtime: "None",
      framework: "None",
      language: "None",
      type: "serverless",
      apiType: "None"
    },
    database: {
      type: "None",
      orm: "None",
      provider: "None"
    },
    infrastructure: {
      provider: "Vercel",
      type: "Static",
      deployment: "Manual"
    }
  },
  targets: [{ name: 'web', framework: 'Svelte', language: 'TypeScript' }],
  constraints: [],
  navigation: { routes: [] },
  components: [
    { name: "App", description: "Root Svelte component", path: "src/App.svelte" }
  ],
  backend: { endpoints: [] },
  database: { models: [] },
  features: [
    { name: "Svelte 4", description: "Cybernetically enhanced web apps", status: "completed", priority: "high" },
    { name: "Vite", description: "Next Generation Frontend Tooling", status: "completed", priority: "high" }
  ]
};
// --- Python + React Starter Definitions ---
const PYTHON_REACT_FILES: Record<string, FileSystemItem> = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, isOpen: true },
  'readme': {
    id: 'readme',
    name: 'README.md',
    type: 'file',
    parentId: 'root',
    content: `# Python + React Fullstack App
This project is structured as a monorepo with a React frontend and a Python (FastAPI) backend.
## Structure
- \`frontend/\`: React application (Vite + TypeScript)
- \`backend/\`: Python application (FastAPI)
## Getting Started
### Frontend
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`
### Backend
\`\`\`bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
\`\`\`
`
  },
  'frontend': { id: 'frontend', name: 'frontend', type: 'folder', parentId: 'root', isOpen: true },
  'backend': { id: 'backend', name: 'backend', type: 'folder', parentId: 'root', isOpen: true },
  // Frontend Files (Simplified React Starter)
  'fe-package-json': {
    id: 'fe-package-json',
    name: 'package.json',
    type: 'file',
    parentId: 'frontend',
    content: JSON.stringify({
      "name": "frontend",
      "private": true,
      "version": "0.0.0",
      "type": "module",
      "scripts": {
        "dev": "vite",
        "build": "tsc && vite build",
        "preview": "vite preview"
      },
      "dependencies": {
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "lucide-react": "^0.344.0"
      },
      "devDependencies": {
        "@vitejs/plugin-react": "^4.2.1",
        "vite": "^5.2.0"
      }
    }, null, 2)
  },
  'fe-vite-config': {
    id: 'fe-vite-config',
    name: 'vite.config.ts',
    type: 'file',
    parentId: 'frontend',
    content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})`
  },
  'fe-index-html': {
    id: 'fe-index-html',
    name: 'index.html',
    type: 'file',
    parentId: 'frontend',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React + Python</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`
  },
  'fe-src': { id: 'fe-src', name: 'src', type: 'folder', parentId: 'frontend', isOpen: true },
  'fe-main': {
    id: 'fe-main',
    name: 'main.tsx',
    type: 'file',
    parentId: 'fe-src',
    content: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`
  },
  'fe-app': {
    id: 'fe-app',
    name: 'App.tsx',
    type: 'file',
    parentId: 'fe-src',
    content: `import React, { useEffect, useState } from 'react';
import { Server, Layout } from 'lucide-react';
export default function App() {
  const [message, setMessage] = useState('Loading...');
  useEffect(() => {
    // In a real app, this would hit the Python backend
    // For preview, we'll simulate it or use the mock service
    setTimeout(() => setMessage('Hello from FastAPI!'), 1000);
  }, []);
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-slate-900 p-6 text-white text-center">
          <h1 className="text-2xl font-bold">Python + React</h1>
          <p className="text-slate-400 mt-2">Fullstack Architecture</p>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
            <div className="p-2 bg-blue-100 rounded-full text-blue-600">
              <Layout className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900">Frontend</h3>
              <p className="text-sm text-blue-700">React + Vite</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
            <div className="p-2 bg-amber-100 rounded-full text-amber-600">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-amber-900">Backend</h3>
              <p className="text-sm text-amber-700">Python (FastAPI)</p>
            </div>
          </div>
          <div className="text-center pt-4 border-t">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">API Status</p>
            <p className="font-mono text-sm bg-slate-100 py-2 px-4 rounded inline-block">
              {message}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}`
  },
  'fe-css': {
    id: 'fe-css',
    name: 'index.css',
    type: 'file',
    parentId: 'fe-src',
    content: `body { margin: 0; font-family: system-ui, sans-serif; }`
  },
  // Backend Files
  'be-main': {
    id: 'be-main',
    name: 'main.py',
    type: 'file',
    parentId: 'backend',
    content: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()
# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
def read_root():
    return {"message": "Hello from FastAPI!"}
@app.get("/api/health")
def health_check():
    return {"status": "healthy"}
`
  },
  'be-reqs': {
    id: 'be-reqs',
    name: 'requirements.txt',
    type: 'file',
    parentId: 'backend',
    content: `fastapi==0.109.0
uvicorn==0.27.0
sqlalchemy==2.0.25
pydantic==2.6.0
`
  }
};
const PYTHON_REACT_SCHEMA: AppSchema = {
  metadata: {
    name: "Python Fullstack",
    description: "React frontend with Python (FastAPI) backend",
    version: "0.1.0"
  },
  pipelineStatus: 'complete',
  techStack: {
    frontend: {
      framework: "React",
      language: "TypeScript",
      styling: "Tailwind CSS",
      buildTool: "Vite",
      uiLibrary: "None",
      stateManagement: "Context"
    },
    backend: {
      runtime: "Python",
      framework: "FastAPI",
      language: "Python",
      type: "server",
      apiType: "REST"
    },
    database: {
      type: "SQLite",
      orm: "SQLAlchemy",
      provider: "Local"
    },
    infrastructure: {
      provider: "Docker",
      type: "Container",
      deployment: "Manual"
    }
  },
  targets: [
    { name: 'web', framework: 'React', language: 'TypeScript' },
    { name: 'api', framework: 'FastAPI', language: 'Python' }
  ],
  constraints: [],
  navigation: {
    routes: [
      { path: "/", component: "App", label: "Home", exact: true }
    ]
  },
  components: [
    { name: "App", description: "Main dashboard component", path: "frontend/src/App.tsx" }
  ],
  backend: {
    endpoints: [
      { method: "GET", path: "/", description: "Root endpoint" },
      { method: "GET", path: "/api/health", description: "Health check" }
    ]
  },
  database: {
    models: []
  },
  features: [
    { name: "FastAPI", description: "High performance Python API", status: "completed", priority: "high" },
    { name: "React Integration", description: "Proxy setup in Vite", status: "completed", priority: "high" }
  ]
};
export const TEMPLATES: Record<string, ProjectTemplate> = {
  'react-starter': {
    id: 'react-starter',
    name: 'React Starter',
    description: 'Vite + React + Tailwind CSS boilerplate',
    files: REACT_STARTER_FILES,
    schema: REACT_STARTER_SCHEMA
  },
  'saas-starter': {
    id: 'saas-starter',
    name: 'SaaS Starter',
    description: 'Auth, Database & API patterns pre-configured',
    files: SAAS_STARTER_FILES,
    schema: SAAS_STARTER_SCHEMA
  },
  'monorepo-starter': {
    id: 'monorepo-starter',
    name: 'Monorepo Starter',
    description: 'Multi-platform workspace (Web, Mobile, Desktop, API)',
    files: MONOREPO_STARTER_FILES,
    schema: MONOREPO_STARTER_SCHEMA
  },
  'vue-starter': {
    id: 'vue-starter',
    name: 'Vue Starter',
    description: 'Vue 3 + Vite + TypeScript boilerplate',
    files: VUE_STARTER_FILES,
    schema: VUE_STARTER_SCHEMA
  },
  'svelte-starter': {
    id: 'svelte-starter',
    name: 'Svelte Starter',
    description: 'Svelte 4 + Vite + TypeScript boilerplate',
    files: SVELTE_STARTER_FILES,
    schema: SVELTE_STARTER_SCHEMA
  },
  'python-react-starter': {
    id: 'python-react-starter',
    name: 'Python Fullstack',
    description: 'React frontend + Python (FastAPI) backend',
    files: PYTHON_REACT_FILES,
    schema: PYTHON_REACT_SCHEMA
  }
};
export function getTemplate(templateId: string): ProjectTemplate | null {
  return TEMPLATES[templateId] || null;
}