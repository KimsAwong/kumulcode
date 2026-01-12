import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Paperclip, Mic, Bug, Loader2, HelpCircle } from 'lucide-react';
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
                      <BuildProgress toolCalls={msg.toolCalls} />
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
          <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-muted/30 p-2 rounded-xl border focus-within:ring-1 focus-within:ring-ring focus-within:border-ring transition-all shadow-sm">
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