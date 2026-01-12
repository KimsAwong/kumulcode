import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Paperclip, Mic, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { chatService, renderToolCall } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
import type { Message } from '../../../worker/types';
export function ChatPanel() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  // Zustand selectors
  const setFiles = useVirtualFS(s => s.setFiles);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, streamingContent]);
  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      const response = await chatService.getMessages();
      if (response.success && response.data) {
        setMessages(response.data.messages);
        if (response.data.files) {
          setFiles(response.data.files);
        }
      }
    };
    loadMessages();
  }, [setFiles]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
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
  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 border-b flex items-center justify-between bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm">Aether Architect</h2>
            <p className="text-xs text-muted-foreground">AI Assistant</p>
          </div>
        </div>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-6 max-w-3xl mx-auto">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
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
                  "w-8 h-8 border",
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
                  "flex flex-col max-w-[85%]",
                  msg.role === 'user' ? "items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-4 py-3 rounded-2xl text-sm shadow-sm",
                    msg.role === 'user'
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-muted/50 border rounded-tl-sm"
                  )}>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-current/10">
                        <div className="flex items-center gap-1 mb-2 text-xs opacity-70 font-medium">
                          <Wrench className="w-3 h-3" />
                          Actions taken:
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {msg.toolCalls.map((tool, idx) => (
                            <Badge key={idx} variant="secondary" className="text-[10px] px-2 py-0.5 h-5 bg-background/50 backdrop-blur border">
                              {renderToolCall(tool)}
                            </Badge>
                          ))}
                        </div>
                      </div>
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
              <Avatar className="w-8 h-8 border bg-blue-600 border-blue-600">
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
              <Avatar className="w-8 h-8 border bg-blue-600 border-blue-600">
                <AvatarFallback className="bg-transparent text-white">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/50 border px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce" />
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
              placeholder="Describe the app you want to build..."
              className="min-h-[44px] max-h-32 w-full resize-none bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-2 py-2.5 text-sm"
              rows={1}
              disabled={isTyping}
            />
            <div className="flex gap-1 shrink-0">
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