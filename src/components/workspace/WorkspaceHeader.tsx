import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, Check, Loader2, Save, RotateCcw, Info, ScrollText, Keyboard, Rocket, HelpCircle, Sparkles, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
import { chatService } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
import { toast } from 'sonner';
import { ProjectInfoDialog } from './ProjectInfoDialog';
import { ProjectRulesSheet } from './ProjectRulesSheet';
import { GitHubDialog } from './GitHubDialog';
import { usePresence } from '@/lib/presence';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppSchema, GitHubState } from '../../../worker/types';
interface WorkspaceHeaderProps {
  title: string;
  onRename: (newTitle: string) => Promise<void>;
  onDownload: () => void;
  isSaving?: boolean;
  customInstructions?: string;
  onUpdateSettings?: (instructions: string) => Promise<void>;
  onDeploy?: () => void;
  appSchema?: AppSchema;
  onOpenGuide?: () => void;
  githubState?: GitHubState;
}
export function WorkspaceHeader({
  title,
  onRename,
  onDownload,
  isSaving,
  customInstructions = '',
  onUpdateSettings,
  onDeploy,
  appSchema,
  onOpenGuide,
  githubState
}: WorkspaceHeaderProps) {
  const { projectId } = useParams();
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isGitHubOpen, setIsGitHubOpen] = useState(false);
  const setFiles = useVirtualFS(s => s.setFiles);
  const setSchema = useVirtualFS(s => s.setSchema);
  const setSnapshots = useVirtualFS(s => s.setSnapshots);
  const files = useVirtualFS(s => s.files);
  const { activeUsers } = usePresence(projectId);
  useEffect(() => {
    setTempTitle(title);
  }, [title]);
  const handleRenameSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!tempTitle.trim() || tempTitle === title) {
      setIsEditing(false);
      setTempTitle(title);
      return;
    }
    setIsRenaming(true);
    try {
      await onRename(tempTitle);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to rename:', error);
      setTempTitle(title);
    } finally {
      setIsRenaming(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setTempTitle(title);
    }
  };
  const handleUndo = async () => {
    if (isUndoing) return;
    if (!confirm('Are you sure you want to undo the last AI action? This will revert files to the previous state.')) return;
    setIsUndoing(true);
    try {
      const response = await chatService.undo();
      if (response.success && response.data) {
        if (response.data.files) setFiles(response.data.files);
        if (response.data.appSchema) setSchema(response.data.appSchema);
        if (response.data.snapshots) setSnapshots(response.data.snapshots);
        toast.success('Undone last action');
      } else {
        toast.error('Failed to undo: ' + (response.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to undo:', error);
      toast.error('Failed to undo');
    } finally {
      setIsUndoing(false);
    }
  };
  const handleSaveRules = async (instructions: string) => {
    if (onUpdateSettings) {
      await onUpdateSettings(instructions);
      toast.success('Project rules updated');
    }
  };
  return (
    <header className="h-14 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-4 z-50">
      <div className="flex items-center gap-4 min-w-0">
        <Link
          to="/"
          className="flex items-center justify-center w-8 h-8 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          title="Back to Dashboard"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="h-6 w-px bg-border mx-1 hidden sm:block" />
        <div className="flex items-center gap-2 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-1">
              <Input
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                className="h-8 w-48 text-sm"
                autoFocus
                onBlur={() => handleRenameSubmit()}
                disabled={isRenaming}
              />
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => handleRenameSubmit()}
                disabled={isRenaming}
              >
                {isRenaming ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              </Button>
            </div>
          ) : (
            <div
              className="group flex items-center gap-2 cursor-pointer hover:bg-accent/50 px-2 py-1 rounded-md transition-colors min-w-0"
              onClick={() => setIsEditing(true)}
            >
              <h1 className="font-semibold text-sm truncate max-w-[200px] sm:max-w-md">
                {title}
              </h1>
              <Pencil className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
          {isSaving && (
            <span className="text-xs text-muted-foreground flex items-center gap-1 animate-pulse ml-2">
              <Save className="w-3 h-3" />
              <span className="hidden sm:inline">Saving...</span>
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* Presence Avatars */}
        {activeUsers.length > 0 && (
          <div className="flex items-center -space-x-2 mr-2">
            <TooltipProvider>
              {activeUsers.slice(0, 3).map((user) => (
                <Tooltip key={user.id}>
                  <TooltipTrigger asChild>
                    <Avatar className={cn("w-7 h-7 border-2 border-background ring-1 ring-border", user.color)}>
                      <AvatarFallback className="text-[10px] text-white bg-transparent">
                        {user.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{user.name}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
              {activeUsers.length > 3 && (
                <div className="w-7 h-7 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[10px] font-medium text-muted-foreground ring-1 ring-border z-10">
                  +{activeUsers.length - 3}
                </div>
              )}
            </TooltipProvider>
          </div>
        )}
        {/* GitHub Button */}
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 gap-2 text-muted-foreground hover:text-foreground",
            githubState?.repoUrl && "text-foreground"
          )}
          onClick={() => setIsGitHubOpen(true)}
          title="GitHub Integration"
        >
          <Github className="w-3.5 h-3.5" />
          {githubState?.repoUrl && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-green-500 rounded-full" />
          )}
        </Button>
        {/* Consolidated Help Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 gap-2 text-muted-foreground hover:text-foreground">
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs">Help</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Getting Started</DropdownMenuLabel>
            <DropdownMenuItem onClick={onOpenGuide}>
              <Sparkles className="w-4 h-4 mr-2 text-indigo-500" />
              Start Tour
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Project Tools</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setIsRulesOpen(true)}>
              <ScrollText className="w-4 h-4 mr-2" />
              Project Rules
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setIsInfoOpen(true)}>
              <Info className="w-4 h-4 mr-2" />
              Project Info
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => window.dispatchEvent(new CustomEvent('open-shortcuts'))}>
              <Keyboard className="w-4 h-4 mr-2" />
              Keyboard Shortcuts
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-2 text-muted-foreground hover:text-foreground"
          onClick={handleUndo}
          disabled={isUndoing}
          title="Undo last AI action"
        >
          {isUndoing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline text-xs">Undo</span>
        </Button>
        <div className="h-4 w-px bg-border mx-1" />
        {onDeploy && (
          <Button
            size="sm"
            className="h-8 gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 shadow-lg shadow-indigo-500/20"
            onClick={onDeploy}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">Deploy</span>
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-2 hidden sm:flex"
          onClick={onDownload}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="text-xs">Export</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 sm:hidden"
          onClick={onDownload}
          title="Export Project"
        >
          <Download className="w-4 h-4" />
        </Button>
        <ThemeToggle className="relative top-0 right-0" />
      </div>
      <ProjectInfoDialog
        open={isInfoOpen}
        onOpenChange={setIsInfoOpen}
        title={title}
        files={files}
        createdAt={Date.now()} // Fallback since we don't have exact date in header props
        appSchema={appSchema}
      />
      <ProjectRulesSheet
        open={isRulesOpen}
        onOpenChange={setIsRulesOpen}
        currentInstructions={customInstructions}
        onSave={handleSaveRules}
      />
      <GitHubDialog 
        open={isGitHubOpen} 
        onOpenChange={setIsGitHubOpen} 
      />
    </header>
  );
}