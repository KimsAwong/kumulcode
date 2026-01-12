import React, { useMemo } from 'react';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, FileJson, FileCode, FileType, Plus, FolderPlus, Trash2, Copy, Pencil, Pin, PinOff } from 'lucide-react';
import { useVirtualFS, type FileSystemItem } from '@/lib/virtual-fs';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { chatService } from '@/lib/chat';
interface FileTreeNodeProps {
  item: FileSystemItem;
  level: number;
  files: Record<string, FileSystemItem>;
  selectedId: string | null;
  pinnedFileIds: string[];
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onTogglePin: (id: string) => void;
}
const getFileIcon = (name: string) => {
  if (name.endsWith('.tsx') || name.endsWith('.ts')) return <FileCode className="w-4 h-4 text-blue-400" />;
  if (name.endsWith('.css')) return <FileType className="w-4 h-4 text-sky-300" />;
  if (name.endsWith('.json')) return <FileJson className="w-4 h-4 text-yellow-400" />;
  return <File className="w-4 h-4 text-muted-foreground" />;
};
const FileTreeNode = ({
  item,
  level,
  files,
  selectedId,
  pinnedFileIds,
  onSelect,
  onToggle,
  onTogglePin
}: FileTreeNodeProps) => {
  const isSelected = selectedId === item.id;
  const isPinned = pinnedFileIds.includes(item.id);
  const children = useMemo(() => {
    return Object.values(files)
      .filter(f => f.parentId === item.id)
      .sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === 'folder' ? -1 : 1;
      });
  }, [files, item.id]);
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.type === 'folder') {
      onToggle(item.id);
    } else {
      onSelect(item.id);
    }
  };
  const handlePinClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onTogglePin(item.id);
  };
  return (
    <div>
      <div
        className={cn(
          "group flex items-center py-1.5 px-2 cursor-pointer hover:bg-accent/50 transition-colors text-sm select-none rounded-sm mx-1",
          isSelected && "bg-accent text-accent-foreground font-medium"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleClick}
      >
        <span className="mr-1.5 opacity-70 shrink-0">
          {item.type === 'folder' ? (
            item.isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <span className="w-3.5 h-3.5 inline-block" />
          )}
        </span>
        <span className="mr-2 shrink-0">
          {item.type === 'folder' ? (
            item.isOpen ? <FolderOpen className="w-4 h-4 text-blue-500" /> : <Folder className="w-4 h-4 text-blue-500" />
          ) : (
            getFileIcon(item.name)
          )}
        </span>
        <span className={cn("truncate flex-1", isPinned && "text-indigo-400 font-medium")}>
          {item.name}
        </span>
        {item.type === 'file' && (
          <div className={cn("ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center", isPinned && "opacity-100")}>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn("h-5 w-5 hover:bg-background/50", isPinned ? "text-indigo-400" : "text-muted-foreground")}
                    onClick={handlePinClick}
                  >
                    {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {isPinned ? "Unpin from Context" : "Pin to Context"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
      </div>
      {item.type === 'folder' && item.isOpen && (
        <div>
          {children.map(child => (
            <FileTreeNode
              key={child.id}
              item={child}
              level={level + 1}
              files={files}
              selectedId={selectedId}
              pinnedFileIds={pinnedFileIds}
              onSelect={onSelect}
              onToggle={onToggle}
              onTogglePin={onTogglePin}
            />
          ))}
        </div>
      )}
    </div>
  );
};
export function FileExplorer() {
  const files = useVirtualFS(s => s.files);
  const selectedFileId = useVirtualFS(s => s.selectedFileId);
  const pinnedFileIds = useVirtualFS(s => s.pinnedFileIds);
  const selectFile = useVirtualFS(s => s.selectFile);
  const toggleFolder = useVirtualFS(s => s.toggleFolder);
  const createFile = useVirtualFS(s => s.createFile);
  const createFolder = useVirtualFS(s => s.createFolder);
  const deleteItem = useVirtualFS(s => s.deleteItem);
  const renameItem = useVirtualFS(s => s.renameItem);
  const togglePin = useVirtualFS(s => s.togglePin);
  const rootItems = useMemo(() => {
    return Object.values(files)
      .filter(f => f.parentId === 'root' || f.parentId === null)
      .sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === 'folder' ? -1 : 1;
      });
  }, [files]);
  // Determine current parent ID based on selection
  const getCurrentParentId = () => {
    if (!selectedFileId) return 'root';
    const selected = files[selectedFileId];
    if (!selected) return 'root';
    return selected.type === 'folder' ? selected.id : (selected.parentId || 'root');
  };
  // Helper to get full path for copy
  const getFullPath = (fileId: string): string => {
    const file = files[fileId];
    if (!file) return '';
    if (!file.parentId || file.parentId === 'root') return file.name;
    const parentPath = getFullPath(file.parentId);
    return parentPath ? `${parentPath}/${file.name}` : file.name;
  };
  const handleCreateFile = () => {
    const name = window.prompt("Enter file name (e.g., Component.tsx):");
    if (name) {
      const parentId = getCurrentParentId();
      createFile(name, parentId, '');
    }
  };
  const handleCreateFolder = () => {
    const name = window.prompt("Enter folder name:");
    if (name) {
      const parentId = getCurrentParentId();
      createFolder(name, parentId);
    }
  };
  const handleDelete = () => {
    if (selectedFileId && files[selectedFileId]) {
      if (window.confirm(`Are you sure you want to delete ${files[selectedFileId].name}?`)) {
        deleteItem(selectedFileId);
        selectFile(null);
      }
    }
  };
  const handleCopyPath = () => {
    if (selectedFileId) {
      const path = getFullPath(selectedFileId);
      navigator.clipboard.writeText(path);
      toast.success(`Copied path: ${path}`);
    }
  };
  const handleRename = () => {
    if (selectedFileId && files[selectedFileId]) {
      const currentName = files[selectedFileId].name;
      const newName = window.prompt("Enter new name:", currentName);
      if (newName && newName !== currentName) {
        renameItem(selectedFileId, newName);
        toast.success(`Renamed to ${newName}`);
      }
    }
  };
  const handleTogglePin = async (id: string) => {
    const isPinned = pinnedFileIds.includes(id);
    // Optimistic update
    togglePin(id);
    // Sync with backend
    try {
      await chatService.togglePin(id, !isPinned);
      toast.success(isPinned ? "Unpinned from context" : "Pinned to context");
    } catch (error) {
      // Revert on failure
      togglePin(id);
      toast.error("Failed to update pin status");
    }
  };
  return (
    <div className="h-full flex flex-col bg-sidebar border-r border-sidebar-border">
      <div className="p-3 border-b border-sidebar-border bg-sidebar/50 backdrop-blur flex items-center justify-between">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Folder className="w-3 h-3" /> Explorer
        </h3>
        <div className="flex items-center gap-0.5">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleCreateFile}>
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>New File</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleCreateFolder}>
                  <FolderPlus className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>New Folder</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleCopyPath}
                  disabled={!selectedFileId}
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy Path</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleRename}
                  disabled={!selectedFileId}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Rename</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 hover:text-red-500 hover:bg-red-500/10"
                  onClick={handleDelete}
                  disabled={!selectedFileId}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="py-2">
          {rootItems.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No files yet. Ask Aether to create some!
            </div>
          ) : (
            rootItems.map(item => (
              <FileTreeNode
                key={item.id}
                item={item}
                level={0}
                files={files}
                selectedId={selectedFileId}
                pinnedFileIds={pinnedFileIds}
                onSelect={selectFile}
                onToggle={toggleFolder}
                onTogglePin={handleTogglePin}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}