import React, { useMemo, useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Code2, Eye, Play, RefreshCw, Smartphone, Monitor, Terminal, Loader2, Save, Map, Copy, Check, GitCompare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileExplorer } from './FileExplorer';
import { CodeEditor } from './CodeEditor';
import { SchemaViewer } from './SchemaViewer';
import { useVirtualFS } from '@/lib/virtual-fs';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
  SandpackProvider,
  SandpackLayout,
  SandpackPreview,
  SandpackConsole,
  useSandpack,
} from '@codesandbox/sandpack-react';
import { buildFilePaths, getDependencies } from '@/lib/file-utils';
import { useTheme } from '@/hooks/use-theme';
import { chatService } from '@/lib/chat';
import { useDebounce } from 'react-use';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { LogCapture } from './LogCapture';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
// Custom refresh button component that uses Sandpack context
const RefreshButton = () => {
  const { sandpack } = useSandpack();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-7 w-7"
      onClick={() => sandpack.runSandpack()}
      title="Refresh Preview"
    >
      <RefreshCw className="w-3.5 h-3.5" />
    </Button>
  );
};
export function PreviewPanel() {
  const files = useVirtualFS(s => s.files);
  const appSchema = useVirtualFS(s => s.appSchema);
  const snapshots = useVirtualFS(s => s.snapshots);
  const selectedFileId = useVirtualFS(s => s.selectedFileId);
  const updateFileContent = useVirtualFS(s => s.updateFileContent);
  const selectedFile = selectedFileId ? files[selectedFileId] : null;
  const { isDark } = useTheme();
  const [key, setKey] = useState(0); // Force remount on hard refresh
  const [isSyncing, setIsSyncing] = useState(false);
  const [showConsole, setShowConsole] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'code' | 'diff'>('code');
  // Transform VFS to Sandpack format
  const sandpackFiles = useMemo(() => buildFilePaths(files), [files]);
  const dependencies = useMemo(() => getDependencies(files), [files]);
  // Default dependencies to ensure React works
  const allDependencies = useMemo(() => ({
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "lucide-react": "^0.344.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.1",
    "tailwindcss-animate": "^1.0.7",
    ...dependencies
  }), [dependencies]);
  const hasFiles = Object.keys(sandpackFiles).length > 0;
  // Handle manual code edits
  const handleFileChange = (value: string | undefined) => {
    if (selectedFileId && value !== undefined) {
      updateFileContent(selectedFileId, value);
    }
  };
  // Handle copy code
  const handleCopyCode = () => {
    if (selectedFile?.content) {
      navigator.clipboard.writeText(selectedFile.content);
      setIsCopied(true);
      toast.success('Code copied to clipboard');
      setTimeout(() => setIsCopied(false), 2000);
    }
  };
  // Get original code for diff view
  const originalCode = useMemo(() => {
    if (!selectedFile || !snapshots || snapshots.length === 0) return '';
    // Get the last snapshot (previous state)
    // snapshots array has oldest first, newest last. 
    // The current state is NOT in snapshots yet (it's pushed before processing).
    // So the last element in snapshots is the state BEFORE the current AI action.
    const lastSnapshot = snapshots[snapshots.length - 1];
    // Find the file in the snapshot by ID (if it existed)
    // Note: IDs might persist, but if file was recreated, ID might change. 
    // Ideally we match by path, but VFS uses IDs. 
    // Let's try to match by ID first, then by name/path if possible.
    // For simplicity in this phase, we match by ID.
    const originalFile = lastSnapshot.files[selectedFile.id];
    return originalFile?.content || '';
  }, [selectedFile, snapshots]);
  // Debounced sync to backend
  useDebounce(
    async () => {
      if (Object.keys(files).length === 0) return;
      setIsSyncing(true);
      try {
        await chatService.syncFiles(files);
      } catch (error) {
        console.error('Failed to sync files:', error);
        toast.error('Failed to save changes');
      } finally {
        setIsSyncing(false);
      }
    },
    2000, // 2 seconds debounce
    [files]
  );
  return (
    <div className="h-full flex flex-col bg-background">
      <Tabs defaultValue="preview" className="flex-1 flex flex-col h-full">
        <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/20">
          <TabsList className="h-8">
            <TabsTrigger value="preview" className="text-xs px-3 h-7 data-[state=active]:bg-background">
              <Eye className="w-3.5 h-3.5 mr-1.5" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="text-xs px-3 h-7 data-[state=active]:bg-background">
              <Code2 className="w-3.5 h-3.5 mr-1.5" />
              Code
            </TabsTrigger>
            <TabsTrigger value="blueprint" className="text-xs px-3 h-7 data-[state=active]:bg-background">
              <Map className="w-3.5 h-3.5 mr-1.5" />
              Blueprint
            </TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            {isSyncing && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-2 animate-pulse">
                <Save className="w-3 h-3" />
                Saving...
              </div>
            )}
            <div className="flex items-center bg-background border rounded-md p-0.5">
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-sm">
                <Monitor className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-sm text-muted-foreground">
                <Smartphone className="w-3.5 h-3.5" />
              </Button>
            </div>
            <Button
                variant="ghost"
                size="icon"
                className={cn("h-7 w-7 rounded-sm", showConsole && "bg-accent text-accent-foreground")}
                onClick={() => setShowConsole(!showConsole)}
                title="Toggle Console"
            >
                <Terminal className="w-3.5 h-3.5" />
            </Button>
            <div className="h-4 w-px bg-border mx-1" />
            <Button
              size="sm"
              className="h-7 text-xs gap-1.5 bg-green-600 hover:bg-green-700 text-white border-0"
              onClick={() => setKey(k => k + 1)}
            >
              <Play className="w-3 h-3 fill-current" />
              Run
            </Button>
          </div>
        </div>
        <TabsContent value="preview" className="flex-1 m-0 relative bg-zinc-900 h-full overflow-hidden flex flex-col">
          {hasFiles ? (
            <SandpackProvider
              key={key}
              template="vite-react-ts"
              theme={isDark ? "dark" : "light"}
              files={sandpackFiles}
              customSetup={{
                dependencies: allDependencies,
              }}
              options={{
                externalResources: ["https://cdn.tailwindcss.com"],
                classes: {
                  "sp-layout": "!h-full !border-0",
                  "sp-preview": "!h-full",
                  "sp-preview-iframe": "!h-full !bg-white",
                }
              }}
              className="h-full w-full"
            >
              <LogCapture />
              <SandpackLayout className="h-full w-full !rounded-none !border-0 flex flex-col">
                <div className="flex-1 relative h-full">
                    <SandpackPreview
                    showNavigator={true}
                    showOpenInCodeSandbox={false}
                    showRefreshButton={true}
                    className="h-full w-full"
                    />
                </div>
                {showConsole && (
                    <div className="h-48 border-t border-white/10 bg-black shrink-0">
                        <SandpackConsole className="h-full w-full" />
                    </div>
                )}
              </SandpackLayout>
            </SandpackProvider>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              <div className="text-center space-y-4 p-8">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-muted/10 flex items-center justify-center border border-dashed border-white/10">
                  <Terminal className="w-10 h-10 opacity-50" />
                </div>
                <div>
                  <h3 className="font-medium text-foreground text-lg">Ready to Build</h3>
                  <p className="text-sm max-w-sm mx-auto mt-2 text-muted-foreground">
                    Describe your app in the chat to start generating code.
                    The live preview will appear here automatically.
                  </p>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="code" className="flex-1 m-0 h-full overflow-hidden">
          <ResizablePanelGroup direction="horizontal" className="h-full">
            <ResizablePanel defaultSize={25} minSize={15} maxSize={40} className="bg-sidebar">
              <FileExplorer />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize={75}>
              <div className="h-full flex flex-col bg-[#1e1e1e]">
                {selectedFile ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="px-4 py-2 border-b border-white/10 bg-[#1e1e1e] flex items-center justify-between gap-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-blue-400" />
                        <span className="text-gray-200 font-medium">{selectedFile.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ToggleGroup type="single" value={viewMode} onValueChange={(v) => v && setViewMode(v as 'code' | 'diff')} className="h-7">
                          <ToggleGroupItem value="code" size="sm" className="h-7 px-2 text-xs">
                            <Code2 className="w-3.5 h-3.5 mr-1" /> Code
                          </ToggleGroupItem>
                          <ToggleGroupItem value="diff" size="sm" className="h-7 px-2 text-xs">
                            <GitCompare className="w-3.5 h-3.5 mr-1" /> Diff
                          </ToggleGroupItem>
                        </ToggleGroup>
                        <div className="h-4 w-px bg-white/10 mx-1" />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 hover:bg-white/10 text-muted-foreground hover:text-white"
                          onClick={handleCopyCode}
                          title="Copy Code"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <CodeEditor
                        code={selectedFile.content || ''}
                        originalCode={originalCode}
                        language={selectedFile.name.endsWith('.css') ? 'css' : selectedFile.name.endsWith('.json') ? 'json' : 'typescript'}
                        onChange={handleFileChange}
                        viewMode={viewMode}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Code2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>Select a file to view its content</p>
                    </div>
                  </div>
                )}
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </TabsContent>
        <TabsContent value="blueprint" className="flex-1 m-0 h-full overflow-hidden">
          <SchemaViewer schema={appSchema} />
        </TabsContent>
      </Tabs>
    </div>
  );
}