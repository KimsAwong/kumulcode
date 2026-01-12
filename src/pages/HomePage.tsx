import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Layout, Clock, MoreHorizontal, ArrowRight, Sparkles, Loader2, Trash2, Box, Pencil, Square, LayoutTemplate, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { chatService } from '@/lib/chat';
import type { SessionInfo } from '../../worker/types';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
export function HomePage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<'blank' | 'react-starter' | 'saas-starter'>('blank');
  // Rename state
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [sessionToRename, setSessionToRename] = useState<SessionInfo | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  useEffect(() => {
    loadSessions();
  }, []);
  const loadSessions = async () => {
    try {
      const response = await chatService.listSessions();
      if (response.success && response.data) {
        setSessions(response.data);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      toast.error('Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return;
    setIsCreating(true);
    try {
      let defaultTitle = 'New Project';
      if (selectedTemplate === 'react-starter') defaultTitle = 'React Starter Project';
      if (selectedTemplate === 'saas-starter') defaultTitle = 'SaaS Starter Project';
      // 1. Create the session
      const response = await chatService.createSession(
        prompt ? undefined : defaultTitle,
        undefined,
        prompt
      );
      if (response.success && response.data) {
        const sessionId = response.data.sessionId;
        // 2. If a template is selected, apply it
        if (selectedTemplate !== 'blank') {
          await chatService.setupSession(sessionId, selectedTemplate);
        }
        // 3. Navigate to workspace
        navigate(`/workspace/${sessionId}`);
      } else {
        toast.error('Failed to create project');
      }
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error('Failed to create project');
    } finally {
      setIsCreating(false);
    }
  };
  const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      const response = await chatService.deleteSession(sessionId);
      if (response.success) {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        toast.success('Project deleted');
      } else {
        toast.error('Failed to delete project');
      }
    } catch (error) {
      toast.error('Failed to delete project');
    }
  };
  const openRenameDialog = (e: React.MouseEvent, session: SessionInfo) => {
    e.stopPropagation();
    setSessionToRename(session);
    setNewTitle(session.title);
    setIsRenameOpen(true);
  };
  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToRename || !newTitle.trim()) return;
    setIsRenaming(true);
    try {
      const response = await chatService.updateSessionTitle(sessionToRename.id, newTitle);
      if (response.success) {
        setSessions(prev => prev.map(s => 
          s.id === sessionToRename.id ? { ...s, title: newTitle } : s
        ));
        toast.success('Project renamed');
        setIsRenameOpen(false);
      } else {
        toast.error('Failed to rename project');
      }
    } catch (error) {
      toast.error('Failed to rename project');
    } finally {
      setIsRenaming(false);
    }
  };
  const getProjectColor = (index: number) => {
    const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 'bg-pink-500'];
    return colors[index % colors.length];
  };
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };
  return (
    <AppLayout>
      <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
        <div className="absolute top-4 right-4 z-50">
          <ThemeToggle className="relative" />
        </div>
        {/* Hero Section */}
        <div className="relative py-16 md:py-24 px-4 text-center">
          <div className="absolute inset-0 bg-gradient-mesh opacity-10 pointer-events-none" />
          <div className="relative z-10 max-w-3xl mx-auto space-y-8 animate-fade-in">
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/50 border border-accent text-sm font-medium text-muted-foreground mb-4"
            >
              <Sparkles className="w-4 h-4 text-blue-500" />
              <span>AI-Powered App Architect</span>
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl md:text-7xl font-display font-bold tracking-tight text-balance"
            >
              Build your next idea <br />
              <span className="text-gradient">in seconds</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-xl text-muted-foreground max-w-2xl mx-auto text-pretty"
            >
              Describe your application in plain English, and Aether will architect, build, and deploy it for you.
            </motion.p>
            {/* Template Selection */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mt-8"
            >
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-4 transition-all hover:border-blue-500/50 hover:bg-accent/50 text-left",
                  selectedTemplate === 'blank' ? "border-blue-500 bg-blue-500/5" : "border-muted bg-background"
                )}
                onClick={() => setSelectedTemplate('blank')}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className={cn("p-2 rounded-lg", selectedTemplate === 'blank' ? "bg-blue-500 text-white" : "bg-muted text-muted-foreground")}>
                    <Square className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">Blank Canvas</span>
                </div>
                <p className="text-xs text-muted-foreground">Start from scratch. Best for custom prompts.</p>
              </div>
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-4 transition-all hover:border-blue-500/50 hover:bg-accent/50 text-left",
                  selectedTemplate === 'react-starter' ? "border-blue-500 bg-blue-500/5" : "border-muted bg-background"
                )}
                onClick={() => setSelectedTemplate('react-starter')}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className={cn("p-2 rounded-lg", selectedTemplate === 'react-starter' ? "bg-blue-500 text-white" : "bg-muted text-muted-foreground")}>
                    <LayoutTemplate className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">React Starter</span>
                </div>
                <p className="text-xs text-muted-foreground">Pre-configured with Vite, Tailwind & Shadcn.</p>
              </div>
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-4 transition-all hover:border-blue-500/50 hover:bg-accent/50 text-left",
                  selectedTemplate === 'saas-starter' ? "border-blue-500 bg-blue-500/5" : "border-muted bg-background"
                )}
                onClick={() => setSelectedTemplate('saas-starter')}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className={cn("p-2 rounded-lg", selectedTemplate === 'saas-starter' ? "bg-blue-500 text-white" : "bg-muted text-muted-foreground")}>
                    <Shield className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">SaaS Starter</span>
                </div>
                <p className="text-xs text-muted-foreground">Auth, Database & API patterns pre-configured.</p>
              </div>
            </motion.div>
            <motion.form 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              onSubmit={handleCreateProject}
              className="max-w-lg mx-auto flex gap-2 mt-6"
            >
              <Input 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={selectedTemplate === 'blank' ? "What do you want to build?" : "Describe your app (optional)..."}
                className="h-12 text-lg px-4 bg-background/50 backdrop-blur border-muted-foreground/20 focus-visible:ring-blue-500 shadow-sm"
                disabled={isCreating}
              />
              <Button 
                type="submit" 
                size="lg"
                className="h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium min-w-[120px] shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                disabled={isCreating}
              >
                {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Create <ArrowRight className="ml-2 w-4 h-4" /></>}
              </Button>
            </motion.form>
          </div>
        </div>
        {/* Projects Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Clock className="w-5 h-5 text-muted-foreground" />
              Recent Projects
            </h2>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <motion.div 
              variants={container}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {/* New Project Card */}
              <motion.div variants={item}>
                <Card 
                  className="group relative border-dashed border-2 hover:border-blue-500/50 hover:bg-accent/50 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[200px] h-full"
                  onClick={handleCreateProject}
                >
                  <div className="w-12 h-12 rounded-full bg-accent group-hover:bg-blue-500/10 flex items-center justify-center mb-4 transition-colors duration-300">
                    <Plus className="w-6 h-6 text-muted-foreground group-hover:text-blue-500 transition-colors duration-300" />
                  </div>
                  <h3 className="font-medium text-lg">New Project</h3>
                  <p className="text-sm text-muted-foreground mt-1">Start from scratch</p>
                </Card>
              </motion.div>
              {/* Existing Projects */}
              <AnimatePresence>
                {sessions.map((session, index) => (
                  <motion.div key={session.id} variants={item} layout>
                    <Card 
                      className="group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer border-muted/40 bg-card/50 backdrop-blur-sm h-full flex flex-col"
                      onClick={() => navigate(`/workspace/${session.id}`)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div className={`w-10 h-10 rounded-lg ${getProjectColor(index)} flex items-center justify-center text-white shadow-lg shadow-black/5`}>
                            <Layout className="w-5 h-5" />
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => openRenameDialog(e, session)}>
                                <Pencil className="w-4 h-4 mr-2" />
                                Rename
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600 focus:text-red-600"
                                onClick={(e) => handleDeleteSession(e, session.id)}
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <CardTitle className="mt-4 text-xl truncate">{session.title}</CardTitle>
                        <CardDescription className="line-clamp-2 mt-2">
                          Created {new Date(session.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="pt-4 mt-auto border-t border-muted/20 text-xs text-muted-foreground flex justify-between items-center">
                        <span>Active {formatDistanceToNow(session.lastActive)} ago</span>
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-500 font-medium flex items-center gap-1">
                          Open <ArrowRight className="w-3 h-3" />
                        </span>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
              {sessions.length === 0 && !isLoading && (
                <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-2 flex items-center justify-center p-8 border rounded-xl bg-muted/10 border-dashed">
                  <div className="text-center space-y-3">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto">
                      <Box className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <h3 className="font-medium">No projects yet</h3>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                      Create your first project to start building with AI.
                    </p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>
      </div>
      {/* Rename Dialog */}
      <Dialog open={isRenameOpen} onOpenChange={setIsRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Project</DialogTitle>
            <DialogDescription>
              Enter a new name for your project.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Project Name</Label>
                <Input
                  id="name"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="My Awesome App"
                  autoFocus
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsRenameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isRenaming || !newTitle.trim()}>
                {isRenaming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}