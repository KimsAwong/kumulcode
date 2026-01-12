import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Layout, Clock, MoreHorizontal, ArrowRight, Sparkles, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { chatService } from '@/lib/chat';
import type { SessionInfo } from '../../worker/types';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
export function HomePage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [prompt, setPrompt] = useState('');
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
      // Create a new session with the prompt as the first message/title context
      const response = await chatService.createSession(
        prompt ? undefined : 'New Project', // Let backend generate title if prompt exists
        undefined,
        prompt
      );
      if (response.success && response.data) {
        navigate(`/workspace/${response.data.sessionId}`);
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
  const getProjectColor = (index: number) => {
    const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 'bg-pink-500'];
    return colors[index % colors.length];
  };
  return (
    <AppLayout>
      <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
        <div className="absolute top-4 right-4 z-50">
          <ThemeToggle className="relative" />
        </div>
        {/* Hero Section */}
        <div className="relative py-20 md:py-32 px-4 text-center">
          <div className="absolute inset-0 bg-gradient-mesh opacity-10 pointer-events-none" />
          <div className="relative z-10 max-w-3xl mx-auto space-y-8 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/50 border border-accent text-sm font-medium text-muted-foreground mb-4">
              <Sparkles className="w-4 h-4 text-blue-500" />
              <span>AI-Powered App Architect</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight text-balance">
              Build your next idea <br />
              <span className="text-gradient">in seconds</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-pretty">
              Describe your application in plain English, and Aether will architect, build, and deploy it for you.
            </p>
            <form onSubmit={handleCreateProject} className="max-w-lg mx-auto flex gap-2 mt-8">
              <Input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="What do you want to build?"
                className="h-12 text-lg px-4 bg-background/50 backdrop-blur border-muted-foreground/20 focus-visible:ring-blue-500"
                disabled={isCreating}
              />
              <Button 
                type="submit" 
                size="lg" 
                className="h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium min-w-[120px]"
                disabled={isCreating}
              >
                {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Create <ArrowRight className="ml-2 w-4 h-4" /></>}
              </Button>
            </form>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* New Project Card */}
              <Card 
                className="group relative border-dashed border-2 hover:border-blue-500/50 hover:bg-accent/50 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[200px]"
                onClick={handleCreateProject}
              >
                <div className="w-12 h-12 rounded-full bg-accent group-hover:bg-blue-500/10 flex items-center justify-center mb-4 transition-colors">
                  <Plus className="w-6 h-6 text-muted-foreground group-hover:text-blue-500" />
                </div>
                <h3 className="font-medium text-lg">New Project</h3>
                <p className="text-sm text-muted-foreground mt-1">Start from scratch</p>
              </Card>
              {/* Existing Projects */}
              {sessions.map((session, index) => (
                <Card 
                  key={session.id} 
                  className="group hover:shadow-lg transition-all cursor-pointer border-muted/40 bg-card/50 backdrop-blur-sm"
                  onClick={() => navigate(`/workspace/${session.id}`)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className={`w-10 h-10 rounded-lg ${getProjectColor(index)} flex items-center justify-center text-white shadow-lg shadow-black/5`}>
                        <Layout className="w-5 h-5" />
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 -mr-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500"
                        onClick={(e) => handleDeleteSession(e, session.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <CardTitle className="mt-4 text-xl truncate">{session.title}</CardTitle>
                    <CardDescription className="line-clamp-2 mt-2">
                      Created {new Date(session.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="pt-4 border-t border-muted/20 text-xs text-muted-foreground flex justify-between items-center">
                    <span>Active {formatDistanceToNow(session.lastActive)} ago</span>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-500 font-medium flex items-center gap-1">
                      Open <ArrowRight className="w-3 h-3" />
                    </span>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}