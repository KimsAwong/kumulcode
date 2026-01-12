import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Code2, Eye, Play, RefreshCw, Smartphone, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileExplorer } from './FileExplorer';
import { CodeBlock } from '@/components/ui/code-block';
import { useVirtualFS } from '@/lib/virtual-fs';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
export function PreviewPanel() {
  const files = useVirtualFS(s => s.files);
  const selectedFileId = useVirtualFS(s => s.selectedFileId);
  const selectedFile = selectedFileId ? files[selectedFileId] : null;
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
          </TabsList>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-background border rounded-md p-0.5">
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-sm">
                <Monitor className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-sm text-muted-foreground">
                <Smartphone className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="h-4 w-px bg-border mx-1" />
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" className="h-7 text-xs gap-1.5 bg-green-600 hover:bg-green-700 text-white border-0">
              <Play className="w-3 h-3 fill-current" />
              Run
            </Button>
          </div>
        </div>
        <TabsContent value="preview" className="flex-1 m-0 relative bg-white dark:bg-zinc-950">
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-muted flex items-center justify-center">
                <Eye className="w-8 h-8 opacity-50" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">App Preview</h3>
                <p className="text-sm max-w-xs mx-auto mt-1">
                  The live preview will appear here once the application code is generated.
                </p>
              </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="code" className="flex-1 m-0 h-full overflow-hidden">
          <ResizablePanelGroup direction="horizontal" className="h-full">
            <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
              <FileExplorer />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize={80}>
              <div className="h-full flex flex-col">
                {selectedFile ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="px-4 py-2 border-b bg-muted/10 flex items-center gap-2 text-sm text-muted-foreground">
                      <Code2 className="w-4 h-4" />
                      <span className="text-foreground font-medium">{selectedFile.name}</span>
                    </div>
                    <div className="flex-1 overflow-auto bg-[#1e1e1e]">
                      <CodeBlock 
                        code={selectedFile.content || ''} 
                        language={selectedFile.name.endsWith('.css') ? 'css' : 'typescript'}
                        className="min-h-full rounded-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    <p>Select a file to view its content</p>
                  </div>
                )}
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </TabsContent>
      </Tabs>
    </div>
  );
}