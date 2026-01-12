import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  FileCode,
  Search,
  Layout,
  HelpCircle,
  Terminal,
  Eye,
  Trash2,
  List,
  Network
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ToolCall } from '../../../worker/types';
interface BuildProgressProps {
  toolCalls: ToolCall[];
  isProcessing?: boolean;
}
export function BuildProgress({ toolCalls, isProcessing = false }: BuildProgressProps) {
  if (!toolCalls || toolCalls.length === 0) return null;
  const getStepInfo = (tool: ToolCall) => {
    const args = tool.arguments as any;
    switch (tool.name) {
      case 'manage_schema':
        return {
          icon: <Layout className="w-4 h-4 text-orange-500" />,
          text: "Planning architecture",
          subtext: args.action === 'update' ? 'Updating schema' : 'Defining new schema'
        };
      case 'manage_file':
        if (args.action === 'write') {
          return {
            icon: <FileCode className="w-4 h-4 text-green-500" />,
            text: `Creating ${args.path.split('/').pop()}`,
            subtext: args.path
          };
        }
        if (args.action === 'read') {
          return {
            icon: <Eye className="w-4 h-4 text-blue-500" />,
            text: `Reading ${args.path.split('/').pop()}`,
            subtext: args.path
          };
        }
        if (args.action === 'delete') {
          return {
            icon: <Trash2 className="w-4 h-4 text-red-500" />,
            text: `Deleting ${args.path.split('/').pop()}`,
            subtext: args.path
          };
        }
        return {
          icon: <List className="w-4 h-4 text-gray-500" />,
          text: "Listing files",
          subtext: "Checking project structure"
        };
      case 'search_files':
        return {
          icon: <Search className="w-4 h-4 text-purple-500" />,
          text: "Analyzing codebase",
          subtext: `Searching for "${args.query}"`
        };
      case 'analyze_dependencies':
        return {
          icon: <Network className="w-4 h-4 text-indigo-500" />,
          text: "Analyzing impact",
          subtext: `Mapping dependencies for ${args.path.split('/').pop()}`
        };
      case 'ask_clarification':
        return {
          icon: <HelpCircle className="w-4 h-4 text-yellow-500" />,
          text: "Asking for clarification",
          subtext: "Waiting for user input"
        };
      default:
        return {
          icon: <Terminal className="w-4 h-4 text-gray-500" />,
          text: "Processing",
          subtext: tool.name
        };
    }
  };
  return (
    <div className="my-3 space-y-2">
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 px-1">
        Build Progress
      </div>
      <div className="bg-card/50 border rounded-lg overflow-hidden divide-y divide-border/50">
        {toolCalls.map((tool, idx) => {
          const info = getStepInfo(tool);
          const isLast = idx === toolCalls.length - 1;
          // If it has a result, it's done. If it's the last one and we are processing, it might be active.
          // But usually tool calls in history are completed.
          const isDone = !!tool.result;
          return (
            <motion.div
              key={tool.id || idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="flex items-start gap-3 p-3 text-sm hover:bg-accent/30 transition-colors"
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-green-500/80" />
                ) : (
                  <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-foreground/90 flex items-center gap-2">
                  {info.icon}
                  <span className="truncate">{info.text}</span>
                </div>
                {info.subtext && (
                  <div className="text-xs text-muted-foreground truncate mt-0.5 font-mono opacity-80">
                    {info.subtext}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}