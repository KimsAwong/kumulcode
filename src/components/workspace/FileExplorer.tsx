import React, { useMemo } from 'react';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, FileJson, FileCode, FileType } from 'lucide-react';
import { useVirtualFS, type FileSystemItem } from '@/lib/virtual-fs';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
interface FileTreeNodeProps {
  item: FileSystemItem;
  level: number;
  files: Record<string, FileSystemItem>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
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
  onSelect,
  onToggle
}: FileTreeNodeProps) => {
  const isSelected = selectedId === item.id;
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
  return (
    <div>
      <div
        className={cn(
          "flex items-center py-1.5 px-2 cursor-pointer hover:bg-accent/50 transition-colors text-sm select-none rounded-sm mx-1",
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
        <span className="truncate">{item.name}</span>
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
              onSelect={onSelect}
              onToggle={onToggle}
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
  const selectFile = useVirtualFS(s => s.selectFile);
  const toggleFolder = useVirtualFS(s => s.toggleFolder);
  const rootItems = useMemo(() => {
    return Object.values(files)
      .filter(f => f.parentId === 'root' || f.parentId === null)
      .sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === 'folder' ? -1 : 1;
      });
  }, [files]);
  return (
    <div className="h-full flex flex-col bg-sidebar border-r border-sidebar-border">
      <div className="p-3 border-b border-sidebar-border bg-sidebar/50 backdrop-blur">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Folder className="w-3 h-3" /> Explorer
        </h3>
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
                onSelect={selectFile}
                onToggle={toggleFolder}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}