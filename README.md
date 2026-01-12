# Aether: AI App Architect

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/KimsAwong/kumulcode)

Aether is an intelligent, iterative AI-powered application builder that transforms natural language descriptions into full-stack web applications. Unlike simple code generators, Aether maintains a persistent context of the project's file structure and state, allowing users to iteratively refine, modify, and expand their applications through conversation.

## 🚀 Overview

Aether leverages Cloudflare Workers for the backend and Durable Objects for maintaining 'Project State'—a living representation of the generated codebase. The frontend features a sophisticated split-screen interface: a chat console for interaction and a live, sandboxed preview environment to visualize the generated application in real-time.

### Key Features

- **Natural Language to Code**: Describe your app in plain English, and Aether generates the full-stack code (Frontend + Backend).
- **Iterative Development**: Supports modification and refinement of existing code, not just one-off generation.
- **Persistent Context**: Uses Cloudflare Durable Objects to maintain project state, file structure, and conversation history.
- **Virtual File System**: A robust in-memory file system that allows the AI to create, read, update, and delete files dynamically.
- **Live Preview**: Real-time visualization of the generated application alongside the code.
- **Model Context Protocol (MCP)**: Integrated with MCP for standardized server and tool communication.

## 🛠️ Technology Stack

**Frontend:**
- **Framework**: React + Vite
- **Styling**: Tailwind CSS, shadcn/ui
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **State Management**: Zustand

**Backend & Infrastructure:**
- **Runtime**: Cloudflare Workers
- **State Persistence**: Cloudflare Durable Objects (Agents SDK)
- **AI Integration**: OpenAI SDK via Cloudflare AI Gateway
- **Protocol**: Model Context Protocol (MCP)

## 📋 Prerequisites

- **Node.js**: v18 or higher
- **Bun**: This project uses `bun` for package management.
- **Cloudflare Account**: Required for deploying Workers and Durable Objects.

## ⚡ Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd aether-app-architect
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Configuration

This project requires access to an AI Gateway. You need to configure your environment variables in `wrangler.jsonc` or via Wrangler secrets.

Ensure you have the following variables set:
- `CF_AI_BASE_URL`: Your Cloudflare AI Gateway URL.
- `CF_AI_API_KEY`: Your API Key.

### 4. Run Development Server

Start the local development server. This will start both the Vite frontend and the Cloudflare Worker proxy.

```bash
bun run dev
```

The application will be available at `http://localhost:5173`.

## 🏗️ Architecture

Aether follows a modern, edge-native architecture:

1.  **User Prompt**: The user enters a request in the frontend chat interface.
2.  **Chat Agent**: The request is routed to a specific `ChatAgent` Durable Object.
3.  **AI Processing**: The agent constructs a context window with the current Virtual File System state and sends it to the LLM.
4.  **Operation Generation**: The AI generates file operations (Create, Update, Delete).
5.  **State Update**: The Durable Object persists these changes to its transactional storage.
6.  **Live Preview**: The frontend receives the updated file state and renders the application in the preview pane.

## 🚀 Deployment

You can deploy this project directly to Cloudflare Workers using the button below or via the command line.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/KimsAwong/kumulcode)

### Manual Deployment

To deploy manually using Wrangler:

```bash
bun run deploy
```

This command builds the frontend and deploys the worker assets to your Cloudflare account.

## 📂 Project Structure

```
├── src/                # Frontend React application
│   ├── components/     # UI components (shadcn/ui)
│   ├── lib/            # Utilities and API clients
│   ├── pages/          # Application views
│   └── hooks/          # Custom React hooks
├── worker/             # Cloudflare Worker & Durable Objects
│   ├── agent.ts        # Main Chat Agent logic
│   ├── app-controller.ts # Session management
│   ├── tools.ts        # AI Tools definitions
│   └── userRoutes.ts   # API Routes
└── wrangler.jsonc      # Cloudflare configuration
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1.  Fork the project
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.