import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Github, CheckCircle2, AlertCircle, Loader2, GitBranch, GitPullRequest, UploadCloud, Plus } from 'lucide-react';
import { useVirtualFS } from '@/lib/virtual-fs';
import { chatService } from '@/lib/chat';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
interface GitHubDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function GitHubDialog({ open, onOpenChange }: GitHubDialogProps) {
  const githubState = useVirtualFS(s => s.github);
  const [token, setToken] = useState('');
  const [repoName, setRepoName] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [commitMessage, setCommitMessage] = useState('');
  const [branchName, setBranchName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('connection');
  // Load token from settings if available (via a separate check or just let user re-enter)
  // For security, we might not want to pre-fill the token input if it's write-only in UI
  const handleSaveToken = async () => {
    if (!token.trim()) return;
    setIsSubmitting(true);
    try {
      await chatService.updateProjectSettings(undefined, undefined, { gitHubToken: token });
      // Trigger a connect action to validate
      const prompt = "I have updated my GitHub token. Please verify the connection using manage_github action='connect'.";
      window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
      toast.success('Token saved. Verifying...');
      setToken('');
    } catch (error) {
      toast.error('Failed to save token');
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleCreateRepo = () => {
    if (!repoName.trim()) return;
    const prompt = `Create a new ${isPrivate ? 'private' : 'public'} GitHub repository named '${repoName}' and link it to this project.`;
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
    onOpenChange(false);
  };
  const handlePush = () => {
    const msg = commitMessage.trim() || 'Update from KumulCode';
    const prompt = `Push the current code to GitHub with message: "${msg}".`;
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
    onOpenChange(false);
  };
  const handleCreateBranch = () => {
    if (!branchName.trim()) return;
    const prompt = `Create a new branch named '${branchName}' from the current branch.`;
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
    onOpenChange(false);
  };
  const isConnected = !!githubState?.owner; // Rough check if we have repo info, implies connection worked at some point
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Github className="w-5 h-5" />
            GitHub Integration
          </DialogTitle>
          <DialogDescription>
            Manage your code lifecycle with native GitHub integration.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="connection">Connection</TabsTrigger>
            <TabsTrigger value="repository">Repository</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
          </TabsList>
          <TabsContent value="connection" className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="token">Personal Access Token</Label>
              <Input
                id="token"
                type="password"
                placeholder="ghp_..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Token requires <code>repo</code> scope.
              </p>
            </div>
            <Button onClick={handleSaveToken} disabled={isSubmitting || !token} className="w-full">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save & Connect
            </Button>
            {githubState?.owner && (
              <div className="flex items-center gap-2 p-3 bg-green-500/10 text-green-600 rounded-md text-sm mt-2">
                <CheckCircle2 className="w-4 h-4" />
                Connected to {githubState.owner}/{githubState.repo || '...'}
              </div>
            )}
          </TabsContent>
          <TabsContent value="repository" className="space-y-4 py-4">
            {githubState?.repoUrl ? (
              <div className="space-y-4">
                <div className="p-4 border rounded-lg bg-muted/30">
                  <div className="font-medium flex items-center gap-2">
                    <Github className="w-4 h-4" />
                    {githubState.owner}/{githubState.repo}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Branch: <span className="font-mono text-foreground">{githubState.branch}</span>
                  </div>
                  <a 
                    href={githubState.repoUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-xs text-blue-500 hover:underline mt-2 block"
                  >
                    View on GitHub
                  </a>
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Repository is linked. Go to Actions to push code.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="repo-name">Repository Name</Label>
                  <Input
                    id="repo-name"
                    placeholder="my-awesome-app"
                    value={repoName}
                    onChange={(e) => setRepoName(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="private-mode">Private Repository</Label>
                  <Switch
                    id="private-mode"
                    checked={isPrivate}
                    onCheckedChange={setIsPrivate}
                  />
                </div>
                <Button onClick={handleCreateRepo} disabled={!repoName} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Repository
                </Button>
              </div>
            )}
          </TabsContent>
          <TabsContent value="actions" className="space-y-4 py-4">
            {!githubState?.repoUrl ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
                <p>No repository linked.</p>
                <Button variant="link" onClick={() => setActiveTab('repository')}>
                  Link a repository first
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label>Push Changes</Label>
                  <Textarea 
                    placeholder="Commit message..." 
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    className="h-20 resize-none"
                  />
                  <Button onClick={handlePush} className="w-full gap-2">
                    <UploadCloud className="w-4 h-4" />
                    Push to {githubState.branch}
                  </Button>
                </div>
                <div className="space-y-3 pt-4 border-t">
                  <Label>Branch Management</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="New branch name" 
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                    />
                    <Button variant="outline" onClick={handleCreateBranch}>
                      <GitBranch className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="pt-2">
                  <Button variant="outline" className="w-full gap-2" onClick={() => {
                    const prompt = "Create a Pull Request for the current branch.";
                    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
                    onOpenChange(false);
                  }}>
                    <GitPullRequest className="w-4 h-4" />
                    Create Pull Request
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}