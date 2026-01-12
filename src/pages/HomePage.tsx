import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Layout, Clock, MoreHorizontal, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
export function HomePage() {
  const navigate = useNavigate();
  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = crypto.randomUUID();
    navigate(`/workspace/${newId}`);
  };
  const recentProjects = [
    { id: '1', name: 'E-commerce Dashboard', description: 'A modern admin dashboard for an online store', lastEdited: '2 hours ago', color: 'bg-blue-500' },
    { id: '2', name: 'Task Management App', description: 'Kanban board with drag and drop', lastEdited: '1 day ago', color: 'bg-purple-500' },
    { id: '3', name: 'Portfolio Website', description: 'Minimalist personal portfolio with blog', lastEdited: '3 days ago', color: 'bg-green-500' },
  ];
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
                placeholder="What do you want to build?" 
                className="h-12 text-lg px-4 bg-background/50 backdrop-blur border-muted-foreground/20 focus-visible:ring-blue-500"
              />
              <Button type="submit" size="lg" className="h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium">
                Create <ArrowRight className="ml-2 w-4 h-4" />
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
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              View All
            </Button>
          </div>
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
            {recentProjects.map((project) => (
              <Card key={project.id} className="group hover:shadow-lg transition-all cursor-pointer border-muted/40 bg-card/50 backdrop-blur-sm" onClick={() => navigate(`/workspace/${project.id}`)}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className={`w-10 h-10 rounded-lg ${project.color} flex items-center justify-center text-white shadow-lg shadow-black/5`}>
                      <Layout className="w-5 h-5" />
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                  <CardTitle className="mt-4 text-xl">{project.name}</CardTitle>
                  <CardDescription className="line-clamp-2 mt-2">
                    {project.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-4 border-t border-muted/20 text-xs text-muted-foreground flex justify-between items-center">
                  <span>Edited {project.lastEdited}</span>
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-500 font-medium flex items-center gap-1">
                    Open <ArrowRight className="w-3 h-3" />
                  </span>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}