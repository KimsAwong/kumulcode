import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Paperclip, Mic, Wrench, ChevronDown, ChevronRight, Terminal, CheckCircle2, Loader2, Bug, Search, Layout, FileText, Eye, List, Pencil, Trash2, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { chatService, renderToolCall } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
import { useLogStore } from '@/lib/log-store';
import type { Message, ToolCall, ClarificationArgs } from '../../../worker/types';
// Helper component for tool calls
function ToolCallItem({ toolCall }: { toolCall: ToolCall }) {
  const isFileOp = toolCall.name === 'manage_file';
  const isSchemaOp = toolCall.name === 'manage_schema';
  const isSearchOp = toolCall.name === 'search_files';
  const isClarification = toolCall.name === 'ask_clarification';
  const args = toolCall.arguments as any;
  // Determine styles based on operation
  let icon = <Terminal className="w-3 h-3 opacity-50" />;
  let headerClass = "bg-black/5 dark:bg-white/5 border-b border-black/5 dark:border-white/5";
  let badgeClass = "bg-gray-500/20 text-gray-600 dark:text-gray-400";
  let badgeText = "";
  if (isFileOp) {
    if (args.action === 'write') {
      icon = <Pencil className="w-3 h-3 text-green-500" />;
      headerClass = "bg-green-500/10 border-b border-green-500/10";
      badgeClass = "bg-green-500/20 text-green-700 dark:text-green-400";
      badgeText = "WRITE";
    } else if (args.action === 'read') {
      icon = <Eye className="w-3 h-3 text-blue-500" />;
      headerClass = "bg-blue-500/10 border-b border-blue-500/10";
      badgeClass = "bg-blue-500/20 text-blue-700 dark:text-blue-400";
      badgeText = "READ";
    } else if (args.action === 'delete') {
      icon = <Trash2 className="w-3 h-3 text-red-500" />;
      headerClass = "bg-red-500/10 border-b border-red-500/10";
      badgeClass = "bg-red-500/20 text-red-700 dark:text-red-400";
      badgeText = "DELETE";
    } else if (args.action === 'list') {
      icon = <List className="w-3 h-3 text-gray-500" />;
      badgeText = "LIST";
    }
  } else if (isSchemaOp) {
    icon = <Layout className="w-3 h-3 text-orange-500" />;
    headerClass = "bg-orange-500/10 border-b border-orange-500/10";
    badgeClass = "bg-orange-500/20 text-orange-700 dark:text-orange-400";
    badgeText = args.action?.toUpperCase() || "SCHEMA";
  } else if (isSearchOp) {
    icon = <Search className="w-3 h-3 text-purple-500" />;
    headerClass = "bg-purple-500/10 border-b border-purple-500/10";
    badgeClass = "bg-purple-500/20 text-purple-700 dark:text-purple-400";
    badgeText = "SEARCH";
  } else if (isClarification) {
    icon = <HelpCircle className="w-3 h-3 text-yellow-500" />;
    headerClass = "bg-yellow-500/10 border-b border-yellow-500/10";
    badgeClass = "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400";
    badgeText = "ASK";
  }
  return (
    <div className="text-xs font-mono bg-black/5 dark:bg-black/30 rounded border border-black/5 dark:border-white/10 overflow-hidden my-1">
      <div className={cn("flex items-center gap-2 px-2 py-1.5", headerClass)}>
        {icon}
        <span className="font-semibold opacity-70">{toolCall.name}</span>
        {badgeText && (
          <span className={cn("ml-auto px-1.5 py-0.5 rounded text-[10px] uppercase font-bold", badgeClass)}>
            {badgeText}
          </span>
        )}
      </div>
      <div className="p-2 space-y-1 overflow-x-auto">
        {isFileOp ? (
          <>
            <div className="flex gap-2">
              <span className="opacity-50 select-none">$</span>
              <span className="text-blue-600 dark:text-blue-400 font-medium">{args.path}</span>
            </div>
            {args.content && (
              <div className="opacity-60 pl-4 border-l-2 border-white/10 mt-1 line-clamp-3 italic text-[10px]">
                {args.content.slice(0, 100)}...
              </div>
            )}
          </>
        ) : isSearchOp ? (
          <div className="flex gap-2">
            <span className="opacity-50 select-none">Query:</span>
            <span className="text-purple-600 dark:text-purple-400 font-medium">"{args.query}"</span>
          </div>
        ) : isClarification ? (
          <div className="flex gap-2">
            <span className="opacity-50 select-none">Q:</span>
            <span className="text-yellow-600 dark:text-yellow-400 font-medium">"{args.question}"</span>
          </div>
        ) : (
          <div className="space-y-1">
            {Object.entries(args).map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <span className="opacity-50 select-none">{key}:</span>
                <span className="opacity-80 truncate max-w-[200px]">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </span>
              </div>
            ))}
          </div>
        )}
        {toolCall.result && (
          <div className="mt-2 pt-2 border-t border-dashed border-white/10 text-green-600 dark:text-green-400 flex items-start gap-1.5">
            <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0" />
            <span className="opacity-90">{renderToolCall(toolCall)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
function ThinkingProcess({ toolCalls }: { toolCalls: ToolCall[] }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!toolCalls || toolCalls.length === 0) return null;
  // Filter out clarification calls from the summary count if desired, or keep them
  // Generate summary
  const fileOps = toolCalls.filter(t => t.name === 'manage_file');
  const writes = fileOps.filter(t => (t.arguments as any).action === 'write').length;
  const reads = fileOps.filter(t => (t.arguments as any).action === 'read').length;
  const searches = toolCalls.filter(t => t.name === 'search_files').length;
  const schemaOps = toolCalls.filter(t => t.name === 'manage_schema').length;
  const clarifications = toolCalls.filter(t => t.name === 'ask_clarification').length;
  const parts = [];
  if (writes) parts.push(`Updated ${writes} file${writes > 1 ? 's' : ''}`);
  if (reads) parts.push(`Read ${reads} file${reads > 1 ? 's' : ''}`);
  if (searches) parts.push(`Searched ${searches} time${searches > 1 ? 's' : ''}`);
  if (schemaOps) parts.push(`Updated schema`);
  if (clarifications) parts.push(`Asked for clarification`);
  const summary = parts.length > 0 ? parts.join(', ') : `Executed ${toolCalls.length} operation${toolCalls.length > 1 ? 's' : ''}`;
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full my-2">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground w-full justify-start gap-2 bg-muted/30 hover:bg-muted/50 border border-transparent hover:border-border transition-all">
          {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          <div className="flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" />
            <span className="font-medium">Thinking Process</span>
            <span className="opacity-50 mx-1">•</span>
            <span className="font-normal opacity-70">{summary}</span>
          </div>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 pl-2 pr-1 py-2 animate-accordion-down">
        {toolCalls.map((tool, idx) => (
          <ToolCallItem key={tool.id || idx} toolCall={tool} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
interface ClarificationCardProps {
  args: ClarificationArgs;
  onAnswer: (answer: string) => void;
}
function ClarificationCard({ args, onAnswer }: ClarificationCardProps) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [customAnswer, setCustomAnswer] = useState('');
  const handleOptionClick = (option: string) => {
    if (args.multiselect) {
      if (selectedOptions.includes(option)) {
        setSelectedOptions(selectedOptions.filter(o => o !== option));
      } else {
        setSelectedOptions([...selectedOptions, option]);
      }
    } else {
      onAnswer(option);
    }
  };
  const handleSubmit = () => {
    if (args.multiselect && selectedOptions.length > 0) {
      onAnswer(selectedOptions.join(', '));
    } else if (customAnswer.trim()) {
      onAnswer(customAnswer);
    }
  };
  return (
    <Card className="w-full mt-4 border-blue-500/30 bg-blue-500/5 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
          <HelpCircle className="w-5 h-5" />
          <CardTitle className="text-base">Clarification Needed</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm font-medium">{args.question}</p>
        {args.options && args.options.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {args.options.map((option, idx) => (
              <Button
                key={idx}
                variant={selectedOptions.includes(option) ? "default" : "outline"}
                size="sm"
                onClick={() => handleOptionClick(option)}
                className={cn(
                  "text-xs h-auto py-1.5 px-3 whitespace-normal text-left",
                  selectedOptions.includes(option) ? "bg-blue-600 hover:bg-blue-700" : "hover:border-blue-500/50"
                )}
              >
                {option}
              </Button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <Textarea
            placeholder={args.options ? "Or type your own answer..." : "Type your answer here..."}
            value={customAnswer}
            onChange={(e) => setCustomAnswer(e.target.value)}
            className="min-h-[60px] text-sm resize-none"
          />
        </div>
      </CardContent>
      <CardFooter className="pt-0 justify-end">
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={!customAnswer.trim() && selectedOptions.length === 0}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Submit Answer
        </Button>
      </CardFooter>
    </Card>
  );
}
export function ChatPanel() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [attachDebug, setAttachDebug] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Zustand selectors
  const setFiles = useVirtualFS(s => s.setFiles);
  const setSchema = useVirtualFS(s => s.setSchema);
  const setSnapshots = useVirtualFS(s => s.setSnapshots);
  // Check for error logs efficiently
  const hasErrors = useLogStore(s => s.logs.some(l => l.method === 'error'));
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, streamingContent]);
  // Reset attachDebug if no errors exist
  useEffect(() => {
    if (!hasErrors) {
      setAttachDebug(false);
    }
  }, [hasErrors]);
  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      const response = await chatService.getMessages();
      if (response.success && response.data) {
        setMessages(response.data.messages);
        if (response.data.files) {
          setFiles(response.data.files);
        }
        if (response.data.appSchema) {
          setSchema(response.data.appSchema);
        }
        if (response.data.snapshots) {
          setSnapshots(response.data.snapshots);
        }
      }
    };
    loadMessages();
  }, [setFiles, setSchema, setSnapshots]);
  const handleSubmit = async (e?: React.FormEvent, customContent?: string) => {
    e?.preventDefault();
    const contentToSend = customContent || input.trim();
    if (!contentToSend || isTyping) return;
    let finalContent = contentToSend;
    // Append debug logs if attached
    if (attachDebug && hasErrors && !customContent) {
      const allLogs = useLogStore.getState().logs;
      const errorLogs = allLogs.filter(l => l.method === 'error');
      if (errorLogs.length > 0) {
        const logContext = errorLogs.map(l => `[${l.method.toUpperCase()}] ${l.data.join(' ')}`).join('\n');
        finalContent += `\n\n[CONTEXT: Recent Console Errors]\n${logContext}`;
      }
      setAttachDebug(false);
    }
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: finalContent,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setStreamingContent('');
    try {
      const response = await chatService.sendMessage(
        userMsg.content!,
        undefined,
        (chunk) => {
          setStreamingContent(prev => prev + chunk);
        }
      );
      if (response.success && response.data) {
        setMessages(response.data.messages);
        if (response.data.files) {
          setFiles(response.data.files);
        }
        if (response.data.appSchema) {
          setSchema(response.data.appSchema);
        }
        if (response.data.snapshots) {
          setSnapshots(response.data.snapshots);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsTyping(false);
      setStreamingContent('');
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  // Check if the last message is a clarification request
  const lastMessage = messages[messages.length - 1];
  const clarificationCall = lastMessage?.role === 'assistant' && lastMessage.toolCalls?.find(tc => tc.name === 'ask_clarification');
  return (
    <div className="flex flex-col h-full h-screen bg-background">
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-6 max-w-3xl mx-auto pb-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={cn(
                  "flex gap-4",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <Avatar className={cn(
                  "w-8 h-8 border shrink-0",
                  msg.role === 'assistant' ? "bg-blue-600 border-blue-600" : "bg-zinc-800"
                )}>
                  {msg.role === 'assistant' ? (
                    <AvatarImage src="/bot-avatar.png" className="p-1.5 invert" />
                  ) : null}
                  <AvatarFallback className={msg.role === 'assistant' ? "bg-transparent text-white" : ""}>
                    {msg.role === 'assistant' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </AvatarFallback>
                </Avatar>
                <div className={cn(
                  "flex flex-col max-w-[85%] min-w-0",
                  msg.role === 'user' ? "items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-4 py-3 rounded-2xl text-sm shadow-sm w-full",
                    msg.role === 'user'
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-muted/50 border rounded-tl-sm"
                  )}>
                    {msg.content && <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>}
                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <ThinkingProcess toolCalls={msg.toolCalls} />
                    )}
                    {/* Render Clarification Card if it's the last message and has the tool call */}
                    {msg === lastMessage && clarificationCall && (
                      <ClarificationCard
                        args={clarificationCall.arguments as unknown as ClarificationArgs}
                        onAnswer={(answer) => handleSubmit(undefined, answer)}
                      />
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 opacity-50 px-1">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {/* Streaming Message Indicator */}
          {isTyping && streamingContent && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <Avatar className="w-8 h-8 border bg-blue-600 border-blue-600 shrink-0">
                <AvatarFallback className="bg-transparent text-white">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/50 border px-4 py-3 rounded-2xl rounded-tl-sm max-w-[85%]">
                <p className="whitespace-pre-wrap leading-relaxed text-sm">
                  {streamingContent}
                  <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-blue-500 animate-pulse" />
                </p>
              </div>
            </motion.div>
          )}
          {/* Loading Indicator (if no streaming content yet) */}
          {isTyping && !streamingContent && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <Avatar className="w-8 h-8 border bg-blue-600 border-blue-600 shrink-0">
                <AvatarFallback className="bg-transparent text-white">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/50 border px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating response...</span>
              </div>
            </motion.div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>
      <div className="p-4 bg-background border-t">
        <div className="max-w-3xl mx-auto relative">
          <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-muted/30 p-2 rounded-xl border focus-within:ring-1 focus-within:ring-ring focus-within:border-ring transition-all">
            <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0">
              <Paperclip className="w-4 h-4" />
            </Button>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={clarificationCall ? "Answer the question above..." : "Describe the app you want to build..."}
              className="min-h-[44px] max-h-32 w-full resize-none bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-2 py-2.5 text-sm"
              rows={1}
              disabled={isTyping}
            />
            <div className="flex gap-1 shrink-0">
              {hasErrors && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className={cn(
                          "h-9 w-9 transition-colors",
                          attachDebug ? "text-red-500 bg-red-500/10 hover:bg-red-500/20" : "text-muted-foreground hover:text-red-500"
                        )}
                        onClick={() => setAttachDebug(!attachDebug)}
                      >
                        <Bug className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {attachDebug ? "Detach console errors" : "Attach console errors"}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              {input.trim() ? (
                <Button type="submit" size="icon" className="h-9 w-9 bg-blue-600 hover:bg-blue-700 text-white shadow-sm" disabled={isTyping}>
                  <Send className="w-4 h-4" />
                </Button>
              ) : (
                <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-foreground">
                  <Mic className="w-4 h-4" />
                </Button>
              )}
            </div>
          </form>
          <p className="text-[10px] text-center text-muted-foreground mt-2">
            Aether can make mistakes. Review generated code carefully.
          </p>
        </div>
      </div>
    </div>
  );
}