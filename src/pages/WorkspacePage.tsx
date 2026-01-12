import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ChatPanel } from '@/components/workspace/ChatPanel';
import { PreviewPanel } from '@/components/workspace/PreviewPanel';
import { AppLayout } from '@/components/layout/AppLayout';
import { chatService } from '@/lib/chat';
import { useVirtualFS } from '@/lib/virtual-fs';
export function WorkspacePage() {
  const { projectId } = useParams();
  const setFiles = useVirtualFS(s => s.setFiles);
  useEffect(() => {
    if (projectId) {
      // Switch to the correct session
      chatService.switchSession(projectId);
      // Fetch initial state
      const initWorkspace = async () => {
        try {
          const response = await chatService.getMessages();
          if (response.success && response.data?.files) {
            setFiles(response.data.files);
          }
        } catch (error) {
          console.error('Failed to initialize workspace:', error);
        }
      };
      initWorkspace();
    }
  }, [projectId, setFiles]);
  return (
    <AppLayout className="h-screen overflow-hidden" contentClassName="p-0 h-full max-w-none">
      <div className="h-[calc(100vh-3.5rem)] md:h-screen w-full bg-background overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full w-full rounded-none border-0">
          <ResizablePanel defaultSize={40} minSize={30} maxSize={50} className="border-r">
            <ChatPanel />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={60}>
            <PreviewPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </AppLayout>
  );
}