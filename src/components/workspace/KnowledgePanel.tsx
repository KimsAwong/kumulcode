import React, { useState } from 'react';
import { BookOpen, Github, Search, Plus, Trash2, ExternalLink, Code, Layers, Shield, AlertTriangle, CheckCircle2, Loader2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { CodeBlock } from '@/components/ui/code-block';
import { useVirtualFS } from '@/lib/virtual-fs';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Pattern } from '../../../worker/types';
export function KnowledgePanel() {
  const knowledgeBase = useVirtualFS(s => s.knowledgeBase);
  const [repoUrl, setRepoUrl] = useState('');
  const [isLearning, setIsLearning] = useState(false);
  const [previewPattern, setPreviewPattern] = useState<Pattern | null>(null);
  const handleLearn = () => {
    if (!repoUrl.trim()) return;
    setIsLearning(true);
    // Trigger the learning process via chat message
    const prompt = `Please analyze the repository at ${repoUrl}. Extract useful patterns and add them to the knowledge base.`;
    // Dispatch event to ChatPanel
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
    setRepoUrl('');
    toast.info("Learning initiated", {
      description: "The AI is analyzing the repository..."
    });
    // Reset loading state after a delay (actual completion is async via chat)
    setTimeout(() => setIsLearning(false), 2000);
  };
  const handleApplyPattern = (patternName: string) => {
    const prompt = `Apply the "${patternName}" pattern to the current project. Adapt it to our tech stack.`;
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
    setPreviewPattern(null);
  };
  const getLicenseColor = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('mit') || t.includes('apache') || t.includes('bsd')) return 'bg-green-500/10 text-green-500 border-green-500/20';
    if (t.includes('gpl') || t.includes('agpl')) return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
    return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
  };
  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b bg-muted/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Knowledge Base</h2>
            <p className="text-xs text-muted-foreground">Manage learned patterns and repositories</p>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="https://github.com/owner/repo"
              className="pl-9 bg-background"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLearn()}
            />
          </div>
          <Button onClick={handleLearn} disabled={isLearning || !repoUrl} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {isLearning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Learn
          </Button>
        </div>
      </div>
      <Tabs defaultValue="patterns" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 pt-2">
          <TabsList className="w-full justify-start h-9 bg-muted/50 p-1">
            <TabsTrigger value="patterns" className="text-xs">Patterns ({knowledgeBase?.patterns.length || 0})</TabsTrigger>
            <TabsTrigger value="repos" className="text-xs">Repositories ({knowledgeBase?.repositories.length || 0})</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="patterns" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full p-4">
            <div className="grid gap-4">
              {knowledgeBase?.patterns.map((pattern) => (
                <Card key={pattern.id} className="group hover:border-indigo-500/30 transition-colors">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-base flex items-center gap-2">
                          {pattern.name}
                          <Badge variant="outline" className="text-[10px] font-normal capitalize">
                            {pattern.category}
                          </Badge>
                        </CardTitle>
                        <CardDescription className="text-xs line-clamp-2">
                          {pattern.description}
                        </CardDescription>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => setPreviewPattern(pattern)}
                          title="View Code"
                        >
                          <Eye className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => handleApplyPattern(pattern.name)}
                          title="Apply Pattern"
                        >
                          <Layers className="w-4 h-4 text-indigo-500" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="bg-muted/50 rounded-md p-2 text-xs font-mono text-muted-foreground line-clamp-3">
                      {pattern.content}
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0 flex justify-between items-center">
                    <div className="flex gap-1">
                      {pattern.tags.map(tag => (
                        <span key={tag} className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <a
                      href={pattern.sourceRepo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  </CardFooter>
                </Card>
              ))}
              {(!knowledgeBase?.patterns || knowledgeBase.patterns.length === 0) && (
                <div className="text-center py-12 text-muted-foreground">
                  <Code className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No patterns extracted yet.</p>
                  <p className="text-xs mt-1">Learn a repository to extract reusable logic.</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
        <TabsContent value="repos" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full p-4">
            <div className="grid gap-4">
              {knowledgeBase?.repositories.map((repo) => (
                <Card key={repo.url} className="overflow-hidden">
                  <div className="flex items-center justify-between p-4 border-b bg-muted/10">
                    <div className="flex items-center gap-3">
                      <Github className="w-5 h-5" />
                      <div>
                        <h3 className="font-medium text-sm">{repo.name}</h3>
                        <a href={repo.url} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:underline">
                          {repo.url.replace('https://github.com/', '')}
                        </a>
                      </div>
                    </div>
                    {repo.license && (
                      <Badge variant="outline" className={cn("text-[10px] font-normal", getLicenseColor(repo.license.type))}>
                        <Shield className="w-3 h-3 mr-1" />
                        {repo.license.type}
                      </Badge>
                    )}
                  </div>
                  <CardContent className="p-4 space-y-4">
                    <p className="text-sm text-muted-foreground">{repo.description}</p>
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">Languages</div>
                      <div className="flex h-2 w-full rounded-full overflow-hidden bg-muted">
                        {Object.entries(repo.languages).map(([lang, bytes], idx) => {
                          const total = Object.values(repo.languages).reduce((a, b) => a + b, 0);
                          const percent = (bytes / total) * 100;
                          // Simple deterministic color generation
                          const colors = ['bg-blue-500', 'bg-yellow-500', 'bg-red-500', 'bg-green-500', 'bg-purple-500'];
                          return (
                            <div
                              key={lang}
                              className={colors[idx % colors.length]}
                              style={{ width: `${percent}%` }}
                              title={`${lang}: ${percent.toFixed(1)}%`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {Object.keys(repo.languages).slice(0, 4).map(lang => (
                          <span key={lang} className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50" />
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!knowledgeBase?.repositories || knowledgeBase.repositories.length === 0) && (
                <div className="text-center py-12 text-muted-foreground">
                  <Search className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No repositories learned.</p>
                  <p className="text-xs mt-1">Enter a GitHub URL above to start learning.</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
      {/* Pattern Preview Dialog */}
      <Dialog open={!!previewPattern} onOpenChange={(open) => !open && setPreviewPattern(null)}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewPattern?.name}
              <Badge variant="outline" className="text-xs font-normal capitalize">
                {previewPattern?.category}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {previewPattern?.description}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden border rounded-md">
            <ScrollArea className="h-full">
              <CodeBlock
                code={previewPattern?.content || ''}
                language="typescript"
                showLineNumbers={true}
              />
            </ScrollArea>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPreviewPattern(null)}>
              Close
            </Button>
            <Button
              onClick={() => previewPattern && handleApplyPattern(previewPattern.name)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Layers className="w-4 h-4 mr-2" />
              Apply Pattern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}