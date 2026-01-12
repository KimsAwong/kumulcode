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
        "framer-motion": "^11.0.8"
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
export const TEMPLATES: Record<string, ProjectTemplate> = {
  'react-starter': {
    id: 'react-starter',
    name: 'React Starter',
    description: 'Vite + React + Tailwind CSS boilerplate',
    files: REACT_STARTER_FILES,
    schema: REACT_STARTER_SCHEMA
  }
};
export function getTemplate(templateId: string): ProjectTemplate | null {
  return TEMPLATES[templateId] || null;
}