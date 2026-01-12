import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Layout, Clock, MoreHorizontal, ArrowRight, Sparkles, Loader2, Trash2, Box, Pencil, Square, LayoutTemplate, Shield, BookOpen } from 'lucide-react';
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
import { BrandManifesto } from '@/components/BrandManifesto';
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
  // Manifesto state
  const [isManifestoOpen, setIsManifestoOpen] = useState(false);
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
    const colors = ['bg-indigo-500', 'bg-purple-500', 'bg-violet-500', 'bg-fuchsia-500', 'bg-pink-500'];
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
        <div className="relative py-20 md:py-32 px-4 text-center overflow-hidden">
          {/* Background Elements */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-background to-background pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-4xl mx-auto space-y-8 animate-fade-in">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-sm font-medium text-indigo-400 mb-4 cursor-pointer hover:bg-indigo-500/20 transition-colors"
              onClick={() => setIsManifestoOpen(true)}
            >
              <Sparkles className="w-4 h-4" />
              <span>Introducing Demiurge</span>
              <div className="w-px h-3 bg-indigo-500/30 mx-1" />
              <span className="text-xs opacity-80 hover:underline">Read our Manifesto</span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-6xl md:text-8xl font-display font-bold tracking-tight text-balance leading-[0.9]"
            >
              Architect Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
                Ambition
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto text-pretty font-light"
            >
              Demiurge is the visionary AI architect that transforms your intent into production-ready, full-stack applications.
            </motion.p>
            {/* Template Selection */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mt-12"
            >
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-5 transition-all hover:border-indigo-500/50 hover:bg-accent/50 text-left group",
                  selectedTemplate === 'blank' ? "border-indigo-500 bg-indigo-500/5" : "border-muted bg-background/50 backdrop-blur-sm"
                )}
                onClick={() => setSelectedTemplate('blank')}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={cn("p-2 rounded-lg transition-colors", selectedTemplate === 'blank' ? "bg-indigo-500 text-white" : "bg-muted text-muted-foreground group-hover:text-foreground")}>
                    <Square className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">Blank Canvas</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Pure creation. Start with an empty void and let Demiurge architect your vision from first principles.
                </p>
              </div>
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-5 transition-all hover:border-indigo-500/50 hover:bg-accent/50 text-left group",
                  selectedTemplate === 'react-starter' ? "border-indigo-500 bg-indigo-500/5" : "border-muted bg-background/50 backdrop-blur-sm"
                )}
                onClick={() => setSelectedTemplate('react-starter')}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={cn("p-2 rounded-lg transition-colors", selectedTemplate === 'react-starter' ? "bg-indigo-500 text-white" : "bg-muted text-muted-foreground group-hover:text-foreground")}>
                    <LayoutTemplate className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">Frontend Foundation</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  A modern React + Vite + Tailwind structure. Perfect for rapid UI prototyping and visual experiments.
                </p>
              </div>
              <div 
                className={cn(
                  "cursor-pointer rounded-xl border-2 p-5 transition-all hover:border-indigo-500/50 hover:bg-accent/50 text-left group",
                  selectedTemplate === 'saas-starter' ? "border-indigo-500 bg-indigo-500/5" : "border-muted bg-background/50 backdrop-blur-sm"
                )}
                onClick={() => setSelectedTemplate('saas-starter')}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={cn("p-2 rounded-lg transition-colors", selectedTemplate === 'saas-starter' ? "bg-indigo-500 text-white" : "bg-muted text-muted-foreground group-hover:text-foreground")}>
                    <Shield className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">SaaS Architecture</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Enterprise-grade foundation with Auth, Database patterns, and API layers pre-configured.
                </p>
              </div>
            </motion.div>
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              onSubmit={handleCreateProject}
              className="max-w-xl mx-auto flex gap-2 mt-8 relative"
            >
              <div className="relative flex-1">
                <Input
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={selectedTemplate === 'blank' ? "Describe your vision..." : "Add specific requirements (optional)..."}
                  className="h-14 text-lg px-6 bg-background/80 backdrop-blur-xl border-indigo-500/20 focus-visible:ring-indigo-500 shadow-xl rounded-2xl pr-4"
                  disabled={isCreating}
                />
              </div>
              <Button 
                type="submit" 
                size="lg"
                className="h-14 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-medium min-w-[140px] shadow-lg shadow-indigo-500/25 transition-all hover:scale-105 rounded-2xl"
                disabled={isCreating}
              >
                {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Build <ArrowRight className="ml-2 w-5 h-5" /></>}
              </Button>
            </motion.form>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex justify-center gap-6 text-sm text-muted-foreground pt-4"
            >
              <button onClick={() => setIsManifestoOpen(true)} className="hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                Our Philosophy
              </button>
            </motion.div>
          </div>
        </div>
        {/* Projects Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
          <div className="flex items-center justify-between mb-8 border-b pb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2 font-display">
              <Clock className="w-5 h-5 text-muted-foreground" />
              Your Portfolio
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
                  className="group relative border-dashed border-2 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[220px] h-full bg-transparent"
                  onClick={handleCreateProject}
                >
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 group-hover:bg-indigo-500/20 flex items-center justify-center mb-4 transition-colors duration-300">
                    <Plus className="w-7 h-7 text-indigo-500 transition-colors duration-300" />
                  </div>
                  <h3 className="font-medium text-lg">New Vision</h3>
                  <p className="text-sm text-muted-foreground mt-1">Architect a new reality</p>
                </Card>
              </motion.div>
              {/* Existing Projects */}
              <AnimatePresence>
                {sessions.map((session, index) => (
                  <motion.div key={session.id} variants={item} layout>
                    <Card 
                      className="group hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer border-muted/40 bg-card/50 backdrop-blur-sm h-full flex flex-col overflow-hidden"
                      onClick={() => navigate(`/workspace/${session.id}`)}
                    >
                      <div className={`h-2 w-full ${getProjectColor(index)} opacity-80`} />
                      <CardHeader className="pb-3 pt-5">
                        <div className="flex justify-between items-start">
                          <div className={`w-10 h-10 rounded-xl ${getProjectColor(index)} bg-opacity-10 flex items-center justify-center text-white shadow-inner`}>
                            <Layout className="w-5 h-5" />
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:bg-indigo-500/10 hover:text-indigo-500">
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
                        <CardTitle className="mt-4 text-xl truncate font-display tracking-tight">{session.title}</CardTitle>
                        <CardDescription className="line-clamp-2 mt-2">
                          Created {new Date(session.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="pt-4 mt-auto border-t border-muted/20 text-xs text-muted-foreground flex justify-between items-center bg-muted/5">
                        <span>Active {formatDistanceToNow(session.lastActive)} ago</span>
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-indigo-500 font-medium flex items-center gap-1">
                          Enter Workspace <ArrowRight className="w-3 h-3" />
                        </span>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
              {sessions.length === 0 && !isLoading && (
                <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-2 flex items-center justify-center p-12 border rounded-xl bg-muted/5 border-dashed">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center mx-auto">
                      <Box className="w-8 h-8 text-muted-foreground/50" />
                    </div>
                    <h3 className="font-medium text-lg">No visions realized yet</h3>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                      The canvas is blank. Create your first project to start building with Demiurge.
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
              <Button type="submit" disabled={isRenaming || !newTitle.trim()} className="bg-indigo-600 hover:bg-indigo-700">
                {isRenaming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* Brand Manifesto Dialog */}
      <BrandManifesto open={isManifestoOpen} onOpenChange={setIsManifestoOpen} />
    </AppLayout>
  );
}