import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChatPanel } from '@/components/workspace/ChatPanel';
import { PreviewPanel } from '@/components/workspace/PreviewPanel';
import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { AppLayout } from '@/components/layout/AppLayout';
import { chatService } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
import { useIsMobile } from '@/hooks/use-mobile';
import { downloadProjectAsZip } from '@/lib/zip-utils';
import { toast } from 'sonner';
import { MessageSquare, Eye, Loader2 } from 'lucide-react';
import { GridPattern } from '@/components/ui/grid-pattern';
import { DeploymentDialog } from '@/components/workspace/DeploymentDialog';
import { WorkspaceGuide } from '@/components/workspace/WorkspaceGuide';
export function WorkspacePage() {
  const { projectId } = useParams();
  const setFiles = useVirtualFS(s => s.setFiles);
  const setSchema = useVirtualFS(s => s.setSchema);
  const setGitHub = useVirtualFS(s => s.setGitHub);
  const files = useVirtualFS(s => s.files);
  const appSchema = useVirtualFS(s => s.appSchema);
  const githubState = useVirtualFS(s => s.github);
  const isMobile = useIsMobile();
  const [projectTitle, setProjectTitle] = useState('Loading...');
  const [isSaving, setIsSaving] = useState(false);
  const [customInstructions, setCustomInstructions] = useState('');
  const [isDeployOpen, setIsDeployOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  // Session synchronization state
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  useEffect(() => {
    if (projectId) {
      // 1. Switch session context immediately
      chatService.switchSession(projectId);
      // 2. Update local state to trigger render of child components
      setActiveProjectId(projectId);
      // 3. Fetch initial state for the new session
      const initWorkspace = async () => {
        try {
          // Load messages and files
          const response = await chatService.getMessages();
          if (response.success) {
            if (response.data?.files) {
              setFiles(response.data.files);
            }
            if (response.data?.appSchema) {
              setSchema(response.data.appSchema);
            }
            if (response.data?.customInstructions) {
              setCustomInstructions(response.data.customInstructions);
            }
            if (response.data?.github) {
              setGitHub(response.data.github);
            }
          }
          // Load session info for title
          const sessionsRes = await chatService.listSessions();
          if (sessionsRes.success && sessionsRes.data) {
            const currentSession = sessionsRes.data.find(s => s.id === projectId);
            setProjectTitle(currentSession?.title || 'Untitled Project');
          }
        } catch (error) {
          console.error('Failed to initialize workspace:', error);
          toast.error('Failed to load project');
        }
      };
      initWorkspace();
    }
  }, [projectId, setFiles, setSchema, setGitHub]);
  // Check for first-time user guide
  useEffect(() => {
    const hasSeenGuide = localStorage.getItem('hasSeenGuide');
    if (!hasSeenGuide) {
      // Small delay to ensure UI is ready
      const timer = setTimeout(() => {
        setIsGuideOpen(true);
        localStorage.setItem('hasSeenGuide', 'true');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);
  const handleRename = async (newTitle: string) => {
    if (!projectId) return;
    setIsSaving(true);
    try {
      const response = await chatService.updateSessionTitle(projectId, newTitle);
      if (response.success) {
        setProjectTitle(newTitle);
        toast.success('Project renamed');
      } else {
        toast.error('Failed to rename project');
      }
    } catch (error) {
      toast.error('Failed to rename project');
    } finally {
      setIsSaving(false);
    }
  };
  const handleDownload = async () => {
    const success = await downloadProjectAsZip(files, projectTitle.replace(/\s+/g, '-').toLowerCase());
    if (success) {
      toast.success('Project downloaded successfully');
    } else {
      toast.error('Failed to download project');
    }
  };
  const handleUpdateSettings = async (instructions: string) => {
    try {
      const response = await chatService.updateProjectSettings(instructions);
      if (response.success) {
        setCustomInstructions(instructions);
      } else {
        toast.error('Failed to update settings');
      }
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };
  const handleRefactor = (prompt: string) => {
    // Dispatch event for ChatPanel to pick up
    window.dispatchEvent(new CustomEvent('aether-trigger-message', { detail: prompt }));
  };
  // Show loading state while session is switching
  if (activeProjectId !== projectId) {
    return (
      <AppLayout className="h-screen overflow-hidden" contentClassName="p-0 h-full max-w-none">
        <div className="h-full w-full flex flex-col items-center justify-center bg-background relative">
          <GridPattern
            width={40}
            height={40}
            className="absolute inset-0 z-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none"
          />
          <div className="flex flex-col items-center gap-4 z-10 animate-in fade-in zoom-in duration-300">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full" />
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500 relative z-10" />
            </div>
            <p className="text-muted-foreground text-sm font-medium">Initializing workspace...</p>
          </div>
        </div>
      </AppLayout>
    );
  }
  return (
    <AppLayout className="h-screen overflow-hidden" contentClassName="p-0 h-full max-w-none">
      <div className="h-[calc(100vh-3.5rem)] md:h-screen w-full bg-background overflow-hidden flex flex-col relative">
        {/* Global Workspace Grid */}
        <GridPattern
          width={40}
          height={40}
          className="absolute inset-0 z-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none"
        />
        <WorkspaceHeader
          title={projectTitle}
          onRename={handleRename}
          onDownload={handleDownload}
          isSaving={isSaving}
          customInstructions={customInstructions}
          onUpdateSettings={handleUpdateSettings}
          onDeploy={() => setIsDeployOpen(true)}
          appSchema={appSchema}
          onOpenGuide={() => setIsGuideOpen(true)}
          githubState={githubState}
        />
        <div className="flex-1 overflow-hidden relative z-10">
          {isMobile ? (
            <Tabs defaultValue="chat" className="h-full flex flex-col">
              <TabsList className="w-full justify-start rounded-none border-b h-12 px-4 bg-muted/20 backdrop-blur-sm">
                <TabsTrigger value="chat" className="flex-1 data-[state=active]:bg-background/80">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="preview" className="flex-1 data-[state=active]:bg-background/80">
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </TabsTrigger>
              </TabsList>
              <TabsContent value="chat" className="flex-1 m-0 h-full overflow-hidden">
                <ChatPanel projectId={projectId} />
              </TabsContent>
              <TabsContent value="preview" className="flex-1 m-0 h-full overflow-hidden">
                <PreviewPanel onRefactor={handleRefactor} />
              </TabsContent>
            </Tabs>
          ) : (
            <ResizablePanelGroup direction="horizontal" className="h-full w-full rounded-none border-0">
              <ResizablePanel defaultSize={40} minSize={30} maxSize={50} className="border-r bg-background/30 backdrop-blur-sm">
                <ChatPanel projectId={projectId} />
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={60} className="bg-background">
                <PreviewPanel onRefactor={handleRefactor} />
              </ResizablePanel>
            </ResizablePanelGroup>
          )}
        </div>
        <DeploymentDialog 
          open={isDeployOpen} 
          onOpenChange={setIsDeployOpen}
          projectTitle={projectTitle}
          onDownload={handleDownload}
        />
        <WorkspaceGuide open={isGuideOpen} onOpenChange={setIsGuideOpen} />
      </div>
    </AppLayout>
  );
}