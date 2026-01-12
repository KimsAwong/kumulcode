import React, { useMemo, useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, Play, RefreshCw, Smartphone, Monitor, Terminal, Map, Code2, Tablet, RotateCcw, ExternalLink, Save, Loader2, Layers, Lock, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileExplorer } from './FileExplorer';
import { CodeEditor } from './CodeEditor';
import { SchemaViewer } from './SchemaViewer';
import { KnowledgePanel } from './KnowledgePanel';
import { useVirtualFS, type FileSystemItem } from '@/lib/virtual-fs';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
  SandpackProvider,
  SandpackLayout,
  SandpackPreview,
  SandpackConsole,
  useSandpack,
  type SandpackPredefinedTemplate,
} from '@codesandbox/sandpack-react';
import { buildFilePaths, getDependencies } from '@/lib/file-utils';
import { useTheme } from '@/hooks/use-theme';
import { chatService } from '@/lib/chat';
import { useDebounce } from 'react-use';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { LogCapture } from './LogCapture';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
// Build Status Overlay Component
const PreviewStatus = () => {
  const { sandpack } = useSandpack();
  const isBuilding = sandpack.status === 'running' || sandpack.status === 'initial';
  if (!isBuilding) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm transition-all duration-300">
      <div className="flex flex-col items-center gap-3 p-6 rounded-xl bg-card border shadow-xl animate-in fade-in zoom-in duration-300">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <div className="text-sm font-medium text-foreground">Building Application...</div>
      </div>
    </div>
  );
};
// Helper to determine the correct Sandpack template
const getSandpackTemplate = (
  framework?: string,
  files?: Record<string, FileSystemItem>
): SandpackPredefinedTemplate => {
  const fw = framework?.toLowerCase() || '';
  if (fw.includes('vue')) return 'vite-vue-ts';
  if (fw.includes('svelte')) return 'vite-svelte-ts';
  if (fw.includes('react')) return 'vite-react-ts';
  if (fw.includes('vanilla') || fw.includes('html')) return 'vite';
  // Fallback: Detect based on file extensions
  if (files) {
    const fileNames = Object.values(files).map(f => f.name);
    if (fileNames.some(n => n.endsWith('.vue'))) return 'vite-vue-ts';
    if (fileNames.some(n => n.endsWith('.svelte'))) return 'vite-svelte-ts';
  }
  // Default to React
  return 'vite-react-ts';
};
// Helper to get friendly name for the environment
const getEnvironmentName = (template: SandpackPredefinedTemplate): string => {
  switch (template) {
    case 'vite-vue-ts': return 'Vue';
    case 'vite-svelte-ts': return 'Svelte';
    case 'vite-react-ts': return 'React';
    case 'vite': return 'Vanilla';
    default: return 'React';
  }
};
interface PreviewPanelProps {
  onRefactor?: (prompt: string) => void;
}
export function PreviewPanel({ onRefactor }: PreviewPanelProps) {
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
  const [activeTab, setActiveTab] = useState('preview');
  // Responsive Preview State
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  // Determine if Mobile Only constraint is active
  const isMobileOnly = useMemo(() => {
    if (!appSchema?.targets) return false;
    const hasMobile = appSchema.targets.some(t => t.name === 'ios' || t.name === 'android');
    const hasWeb = appSchema.targets.some(t => t.name === 'web');
    return hasMobile && !hasWeb;
  }, [appSchema?.targets]);
  // Enforce mobile viewport if constraint is active
  useEffect(() => {
    if (isMobileOnly && viewport === 'desktop') {
      setViewport('mobile');
      toast.info("Viewport locked to Mobile (Architecture Constraint)");
    }
  }, [isMobileOnly, viewport]);
  // Transform VFS to Sandpack format
  const sandpackFiles = useMemo(() => buildFilePaths(files), [files]);
  const dependencies = useMemo(() => getDependencies(files), [files]);
  // Determine template - Prioritize schema framework
  const template = useMemo(() => 
    getSandpackTemplate(appSchema?.techStack?.frontend?.framework, files),
    [appSchema?.techStack?.frontend?.framework, files]
  );
  // Calculate dependencies based on template
  const allDependencies = useMemo(() => {
    const baseDeps = { ...dependencies };
    // Only add React defaults if we are in a React environment
    if (template === 'vite-react-ts') {
      return {
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "lucide-react": "^0.344.0",
        "clsx": "^2.1.0",
        "tailwind-merge": "^2.2.1",
        "tailwindcss-animate": "^1.0.7",
        ...baseDeps
      };
    }
    return baseDeps;
  }, [dependencies, template]);
  const hasFiles = Object.keys(sandpackFiles).length > 0;
  // Handle manual code edits
  const handleFileChange = (value: string | undefined) => {
    if (selectedFileId && value !== undefined) {
      updateFileContent(selectedFileId, value);
    }
  };
  // Get original code for diff view
  const originalCode = useMemo(() => {
    if (!selectedFile || !snapshots || snapshots.length === 0) return '';
    // Get the last snapshot (previous state)
    const lastSnapshot = snapshots[snapshots.length - 1];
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
  const handleOpenExternal = () => {
    toast.info("Deploy your project to view it in a new window.");
  };
  const toggleOrientation = () => {
    setOrientation(prev => prev === 'portrait' ? 'landscape' : 'portrait');
  };
  // Calculate dimensions for the preview container
  const getPreviewDimensions = () => {
    if (viewport === 'desktop') return { width: '100%', height: '100%' };
    if (viewport === 'tablet') {
      return orientation === 'portrait' 
        ? { width: 768, height: 1024 } 
        : { width: 1024, height: 768 };
    }
    // Mobile
    return orientation === 'portrait' 
      ? { width: 375, height: 667 } 
      : { width: 667, height: 375 };
  };
  const dimensions = getPreviewDimensions();
  return (
    <div className="h-full flex flex-col bg-background">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col h-full">
        <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/20 shrink-0">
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
            <TabsTrigger value="knowledge" className="text-xs px-3 h-7 data-[state=active]:bg-background">
              <BookOpen className="w-3.5 h-3.5 mr-1.5" />
              Knowledge
            </TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            {isSyncing && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-2 animate-pulse">
                <Save className="w-3 h-3" />
                Saving...
              </div>
            )}
            {/* Environment Badge */}
            {activeTab === 'preview' && hasFiles && (
              <Badge variant="outline" className="h-7 gap-1.5 font-normal bg-background/50">
                <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                {getEnvironmentName(template)}
              </Badge>
            )}
            {/* Responsive Toolbar - Only visible in Preview mode */}
            {activeTab === 'preview' && (
              <>
                <div className="flex items-center bg-background border rounded-md p-0.5">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className={cn("h-6 w-6 rounded-sm", viewport === 'desktop' && "bg-accent text-accent-foreground")}
                          onClick={() => setViewport('desktop')}
                          disabled={isMobileOnly}
                        >
                          {isMobileOnly ? <Lock className="w-3 h-3 text-muted-foreground" /> : <Monitor className="w-3.5 h-3.5" />}
                        </Button>
                      </TooltipTrigger>
                      {isMobileOnly && <TooltipContent>Locked: Mobile-only project</TooltipContent>}
                    </Tooltip>
                  </TooltipProvider>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={cn("h-6 w-6 rounded-sm", viewport === 'tablet' && "bg-accent text-accent-foreground")}
                    onClick={() => setViewport('tablet')}
                    title="Tablet View"
                    disabled={isMobileOnly}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={cn("h-6 w-6 rounded-sm", viewport === 'mobile' && "bg-accent text-accent-foreground")}
                    onClick={() => setViewport('mobile')}
                    title="Mobile View"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {viewport !== 'desktop' && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 rounded-sm"
                    onClick={toggleOrientation}
                    title="Rotate Device"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </Button>
                )}
                <div className="h-4 w-px bg-border mx-1" />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className={cn("h-7 w-7 rounded-sm", showConsole && "bg-accent text-accent-foreground")}
                  onClick={() => setShowConsole(!showConsole)}
                  title="Toggle Console"
                >
                  <Terminal className="w-3.5 h-3.5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7 rounded-sm"
                  onClick={handleOpenExternal}
                  title="Open in New Window"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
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
              </>
            )}
          </div>
        </div>
        <TabsContent value="preview" className="flex-1 m-0 relative bg-zinc-900 h-full overflow-hidden flex flex-col data-[state=inactive]:hidden">
          {hasFiles ? (
            <SandpackProvider
              key={`${key}-${template}`} // Remount when template changes
              template={template}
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
              className="h-full w-full flex flex-col"
            >
              <LogCapture />
              <SandpackLayout className="flex-1 !rounded-none !border-0 flex flex-col overflow-hidden relative">
                <PreviewStatus />
                <div className={cn(
                  "flex-1 relative w-full h-full overflow-auto bg-zinc-900/50 flex items-center justify-center p-4",
                  viewport !== 'desktop' && "py-8"
                )}>
                  <motion.div 
                    initial={false}
                    animate={{ 
                      width: dimensions.width,
                      height: dimensions.height,
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={cn(
                      "relative bg-white shadow-2xl overflow-hidden transition-all",
                      viewport !== 'desktop' && "border-[8px] border-zinc-800 rounded-[2rem] ring-1 ring-white/10"
                    )}
                  >
                    <SandpackPreview 
                      showNavigator={viewport === 'desktop'}
                      showOpenInCodeSandbox={false}
                      showRefreshButton={false} // We use our custom one
                      className="h-full w-full"
                    />
                    {/* Mobile/Tablet Home Bar Indicator */}
                    {viewport !== 'desktop' && (
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-zinc-300/50 rounded-full pointer-events-none" />
                    )}
                  </motion.div>
                </div>
                {showConsole && (
                  <div className="h-48 border-t border-white/10 bg-black shrink-0 z-10">
                    <SandpackConsole className="h-full w-full" />
                  </div>
                )}
              </SandpackLayout>
            </SandpackProvider>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              <div className="text-center space-y-4 p-8">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-indigo-500/10 flex items-center justify-center border border-dashed border-indigo-500/20">
                  <Terminal className="w-10 h-10 text-indigo-500 opacity-50" />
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
        <TabsContent value="code" className="flex-1 m-0 h-full overflow-hidden data-[state=inactive]:hidden">
          <ResizablePanelGroup direction="horizontal" className="h-full">
            <ResizablePanel defaultSize={25} minSize={15} maxSize={40} className="bg-sidebar">
              <FileExplorer />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize={75}>
              <div className="h-full flex flex-col bg-[#1e1e1e]">
                {selectedFile ? (
                  <CodeEditor 
                    code={selectedFile.content || ''} 
                    originalCode={originalCode}
                    filename={selectedFile.name}
                    onChange={handleFileChange}
                  />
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
        <TabsContent value="blueprint" className="flex-1 m-0 h-full overflow-hidden data-[state=inactive]:hidden">
          <SchemaViewer schema={appSchema} onRefactor={onRefactor} />
        </TabsContent>
        <TabsContent value="knowledge" className="flex-1 m-0 h-full overflow-hidden data-[state=inactive]:hidden">
          <KnowledgePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}