import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Paperclip, Mic, Bug, Loader2, HelpCircle, Sparkles, Zap, Layers, Layout, AlertTriangle, Wrench, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { chatService } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
import { useLogStore } from '@/lib/log-store';
import { BuildProgress } from './BuildProgress';
import { GridPattern } from '@/components/ui/grid-pattern';
import { useSpeechRecognition } from '@/hooks/use-speech-recognition';
import type { Message, ClarificationArgs } from '../../../worker/types';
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
interface ChatPanelProps {
  projectId?: string;
}
export function ChatPanel({ projectId }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [attachDebug, setAttachDebug] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const handleSubmitRef = useRef<((e?: React.FormEvent, customContent?: string) => Promise<void>) | null>(null);
  // Voice Recognition
  const { 
    isListening, 
    transcript, 
    startListening, 
    stopListening, 
    resetTranscript,
    hasRecognitionSupport 
  } = useSpeechRecognition();
  // Store input before voice session to append correctly
  const inputBeforeVoice = useRef('');
  // Zustand selectors
  const setFiles = useVirtualFS(s => s.setFiles);
  const setSchema = useVirtualFS(s => s.setSchema);
  const setSnapshots = useVirtualFS(s => s.setSnapshots);
  const setKnowledgeBase = useVirtualFS(s => s.setKnowledgeBase);
  const setGitHub = useVirtualFS(s => s.setGitHub);
  const hasErrors = useLogStore(s => s.logs.some(l => l.method === 'error'));
  const logs = useLogStore(s => s.logs);
  // Sync voice transcript to input
  useEffect(() => {
    if (isListening) {
      // When listening starts, we capture the current input once (handled in toggle)
      // Here we just update the display
      const prefix = inputBeforeVoice.current ? inputBeforeVoice.current + ' ' : '';
      setInput(prefix + transcript);
    }
  }, [transcript, isListening]);
  const toggleVoice = () => {
    if (isListening) {
      stopListening();
      // Transcript is already in input via effect
    } else {
      inputBeforeVoice.current = input;
      startListening();
    }
  };
  const handleSubmit = useCallback(async (e?: React.FormEvent, customContent?: string) => {
    e?.preventDefault();
    // Stop listening if active
    if (isListening) {
      stopListening();
    }
    const contentToSend = customContent || input.trim();
    if (!contentToSend || isTyping) return;
    let finalContent = contentToSend;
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
    resetTranscript(); // Clear voice transcript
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
        if (response.data.files) setFiles(response.data.files);
        if (response.data.appSchema) setSchema(response.data.appSchema);
        if (response.data.snapshots) setSnapshots(response.data.snapshots);
        if (response.data.knowledgeBase) setKnowledgeBase(response.data.knowledgeBase);
        if (response.data.github) setGitHub(response.data.github);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsTyping(false);
      setStreamingContent('');
    }
  }, [input, isTyping, attachDebug, hasErrors, setFiles, setSchema, setSnapshots, setKnowledgeBase, setGitHub, isListening, stopListening, resetTranscript]);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);
  useEffect(() => {
    const handleTrigger = (e: CustomEvent<string>) => {
      if (handleSubmitRef.current) {
        handleSubmitRef.current(undefined, e.detail);
      }
    };
    window.addEventListener('aether-trigger-message', handleTrigger as EventListener);
    return () => window.removeEventListener('aether-trigger-message', handleTrigger as EventListener);
  }, []);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, streamingContent]);
  useEffect(() => {
    if (!hasErrors) {
      setAttachDebug(false);
    }
  }, [hasErrors]);
  useEffect(() => {
    const loadMessages = async () => {
      if (projectId && chatService.getSessionId() !== projectId) {
        return;
      }
      const response = await chatService.getMessages();
      if (response.success && response.data) {
        setMessages(response.data.messages);
        if (response.data.files) setFiles(response.data.files);
        if (response.data.appSchema) setSchema(response.data.appSchema);
        if (response.data.snapshots) setSnapshots(response.data.snapshots);
        if (response.data.knowledgeBase) setKnowledgeBase(response.data.knowledgeBase);
        if (response.data.github) setGitHub(response.data.github);
      }
    };
    loadMessages();
  }, [setFiles, setSchema, setSnapshots, setKnowledgeBase, setGitHub, projectId]);
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
  };
  const handleAutoFix = () => {
    const errorLogs = logs.filter(l => l.method === 'error');
    if (errorLogs.length === 0) return;
    const logContext = errorLogs.map(l => `[${l.method.toUpperCase()}] ${l.data.join(' ')}`).join('\n');
    const prompt = `I've detected the following runtime errors in the application. Please analyze them and fix the code:\n\n${logContext}`;
    handleSubmit(undefined, prompt);
  };
  const lastMessage = messages[messages.length - 1];
  const clarificationCall = lastMessage?.role === 'assistant' && lastMessage.toolCalls?.find(tc => tc.name === 'ask_clarification');
  return (
    <div className="flex flex-col h-full relative overflow-hidden bg-background/50 backdrop-blur-sm">
      <GridPattern
        width={30}
        height={30}
        x={-1}
        y={-1}
        className="absolute inset-0 z-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
      />
      <ScrollArea className="flex-1 p-4 relative z-10">
        <div className="space-y-6 max-w-3xl mx-auto pb-4 min-h-[calc(100vh-12rem)]">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[50vh] text-center space-y-8 animate-fade-in py-12">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                <div className="relative w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/20">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
              </motion.div>
              <div className="space-y-3 max-w-md">
                <h2 className="text-3xl font-display font-bold tracking-tight">
                  Architect Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-500">Ambition</span>
                </h2>
                <p className="text-muted-foreground text-lg">
                  Describe your vision, and KumulCode will construct the reality.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                <Button
                  variant="outline"
                  className="h-auto py-4 px-4 justify-start text-left hover:border-indigo-500/50 hover:bg-indigo-500/5 group"
                  onClick={() => handleSuggestionClick("Build a modern SaaS dashboard with a sidebar and charts")}
                >
                  <div className="mr-3 p-2 rounded-lg bg-indigo-500/10 text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <Layout className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">SaaS Dashboard</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Sidebar, charts, and tables</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 px-4 justify-start text-left hover:border-purple-500/50 hover:bg-purple-500/5 group"
                  onClick={() => handleSuggestionClick("Create a landing page for an AI startup with hero section")}
                >
                  <div className="mr-3 p-2 rounded-lg bg-purple-500/10 text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">Landing Page</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Hero, features, and pricing</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 px-4 justify-start text-left hover:border-blue-500/50 hover:bg-blue-500/5 group"
                  onClick={() => handleSuggestionClick("Build a Kanban board with drag and drop functionality")}
                >
                  <div className="mr-3 p-2 rounded-lg bg-blue-500/10 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">Kanban Board</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Drag & drop task management</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto py-4 px-4 justify-start text-left hover:border-emerald-500/50 hover:bg-emerald-500/5 group"
                  onClick={() => handleSuggestionClick("Create a personal portfolio with a blog section")}
                >
                  <div className="mr-3 p-2 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">Portfolio</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Showcase work and blog</div>
                  </div>
                </Button>
              </div>
            </div>
          ) : (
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
                    msg.role === 'assistant' ? "bg-indigo-600 border-indigo-600" : "bg-zinc-800"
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
                        : "bg-muted/80 backdrop-blur-sm border rounded-tl-sm"
                    )}>
                      {msg.content && <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <BuildProgress toolCalls={msg.toolCalls} />
                      )}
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
          )}
          {isTyping && streamingContent && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <Avatar className="w-8 h-8 border bg-indigo-600 border-indigo-600 shrink-0">
                <AvatarFallback className="bg-transparent text-white">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/80 backdrop-blur-sm border px-4 py-3 rounded-2xl rounded-tl-sm max-w-[85%]">
                <p className="whitespace-pre-wrap leading-relaxed text-sm">
                  {streamingContent}
                  <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-indigo-500 animate-pulse" />
                </p>
              </div>
            </motion.div>
          )}
          {isTyping && !streamingContent && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <Avatar className="w-8 h-8 border bg-indigo-600 border-indigo-600 shrink-0">
                <AvatarFallback className="bg-transparent text-white">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/80 backdrop-blur-sm border px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating response...</span>
              </div>
            </motion.div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>
      <div className="p-4 bg-background/80 backdrop-blur-md border-t relative z-20">
        <div className="max-w-3xl mx-auto relative space-y-2">
          <AnimatePresence>
            {hasErrors && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="flex items-center justify-between p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-sm"
              >
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-medium">Runtime Errors Detected</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 border-red-500/30 hover:bg-red-500/10 hover:text-red-600"
                  onClick={handleAutoFix}
                  disabled={isTyping}
                >
                  <Wrench className="w-3 h-3" />
                  Auto-Fix
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          <form onSubmit={handleSubmit} className={cn(
            "relative flex items-end gap-2 bg-muted/50 p-2 rounded-xl border focus-within:ring-1 focus-within:ring-ring focus-within:border-ring transition-all shadow-sm",
            isListening && "ring-2 ring-red-500/50 border-red-500/50 bg-red-500/5"
          )}>
            <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0">
              <Paperclip className="w-4 h-4" />
            </Button>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? "Listening..." : (clarificationCall ? "Answer the question above..." : "Describe the app you want to build...")}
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
              {hasRecognitionSupport && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className={cn(
                          "h-9 w-9 transition-all duration-200",
                          isListening ? "text-red-500 bg-red-500/10 hover:bg-red-500/20 animate-pulse" : "text-muted-foreground hover:text-foreground"
                        )}
                        onClick={toggleVoice}
                        disabled={isTyping}
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isListening ? "Stop Listening" : "Voice Input"}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              {input.trim() ? (
                <Button type="submit" size="icon" className="h-9 w-9 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm" disabled={isTyping}>
                  <Send className="w-4 h-4" />
                </Button>
              ) : null}
            </div>
          </form>
          <p className="text-[10px] text-center text-muted-foreground mt-2">
            KumulCode can make mistakes. Review generated code carefully.
          </p>
        </div>
      </div>
    </div>
  );
}