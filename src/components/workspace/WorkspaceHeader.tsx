import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, Check, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
interface WorkspaceHeaderProps {
  title: string;
  onRename: (newTitle: string) => Promise<void>;
  onDownload: () => void;
  isSaving?: boolean;
}
export function WorkspaceHeader({ title, onRename, onDownload, isSaving }: WorkspaceHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const [isRenaming, setIsRenaming] = useState(false);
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
    </header>
  );
}