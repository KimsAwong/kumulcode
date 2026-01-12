import React, { useRef, useState, useMemo } from 'react';
import Editor, { DiffEditor, OnMount } from '@monaco-editor/react';
import { useTheme } from '@/hooks/use-theme';
import { Loader2, Wand2, Copy, Check, Code2, GitCompare, BookPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useVirtualFS } from '@/lib/virtual-fs';
import { chatService } from '@/lib/chat';
import { SavePatternDialog } from './SavePatternDialog';
import type { Pattern } from '../../../worker/types';
interface CodeEditorProps {
  code: string;
  originalCode?: string;
  language?: string;
  filename: string;
  onChange?: (value: string | undefined) => void;
  readOnly?: boolean;
}
// Helper for robust language detection
const getLanguageFromFilename = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'html':
    case 'vue':
    case 'svelte':
      return 'html'; // Monaco handles basic HTML/Script tags well enough for these
    case 'md':
      return 'markdown';
    case 'py':
      return 'python';
    case 'go':
      return 'go';
    default:
      return 'typescript';
  }
};
export function CodeEditor({
  code,
  originalCode = '',
  language: propLanguage,
  filename,
  onChange,
  readOnly = false,
}: CodeEditorProps) {
  const { isDark } = useTheme();
  const [viewMode, setViewMode] = useState<'code' | 'diff'>('code');
  const [isCopied, setIsCopied] = useState(false);
  const editorRef = useRef<any>(null);
  // Save Pattern State
  const [isSavePatternOpen, setIsSavePatternOpen] = useState(false);
  const [selectedCode, setSelectedCode] = useState('');
  const knowledgeBase = useVirtualFS(s => s.knowledgeBase);
  const setKnowledgeBase = useVirtualFS(s => s.setKnowledgeBase);
  // Determine language: use prop if provided, otherwise derive from filename
  const language = useMemo(() => {
    if (propLanguage && propLanguage !== 'typescript') return propLanguage;
    return getLanguageFromFilename(filename);
  }, [propLanguage, filename]);
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    // Configure editor settings
    editor.updateOptions({
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      padding: { top: 16, bottom: 16 },
      lineNumbers: 'on',
      renderLineHighlight: 'all',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      formatOnPaste: true,
      formatOnType: true,
    });
  };
  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument').run();
      toast.success('Document formatted');
    }
  };
  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    toast.success('Code copied to clipboard');
    setTimeout(() => setIsCopied(false), 2000);
  };
  const handleSavePatternClick = () => {
    if (!editorRef.current) return;
    const selection = editorRef.current.getSelection();
    const model = editorRef.current.getModel();
    if (!selection || !model) return;
    const text = model.getValueInRange(selection);
    if (!text.trim()) {
      toast.warning("Please select some code to save as a pattern.");
      return;
    }
    setSelectedCode(text);
    setIsSavePatternOpen(true);
  };
  const handleSavePattern = async (pattern: Pattern) => {
    try {
      const updatedKB = {
        ...knowledgeBase,
        patterns: [...(knowledgeBase?.patterns || []), pattern],
        repositories: knowledgeBase?.repositories || []
      };
      // Persist to backend
      await chatService.updateKnowledgeBase(updatedKB);
      // Update local store
      setKnowledgeBase(updatedKB);
      toast.success("Pattern saved to Knowledge Base");
    } catch (error) {
      console.error("Failed to save pattern:", error);
      toast.error("Failed to save pattern");
    }
  };
  return (
    <div className="h-full flex flex-col bg-[#1e1e1e]">
      {/* Editor Toolbar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#1e1e1e] flex items-center justify-between gap-2 text-sm text-muted-foreground shrink-0">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-blue-400" />
          <span className="text-gray-200 font-medium">{filename}</span>
          <span className="text-xs opacity-50 ml-1">({language})</span>
        </div>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(v) => v && setViewMode(v as 'code' | 'diff')}
            className="h-7 border border-white/10 rounded-md overflow-hidden"
          >
            <ToggleGroupItem value="code" size="sm" className="h-7 px-2 text-xs data-[state=on]:bg-blue-600 data-[state=on]:text-white hover:bg-white/5">
              <Code2 className="w-3.5 h-3.5 mr-1" /> Code
            </ToggleGroupItem>
            <ToggleGroupItem value="diff" size="sm" className="h-7 px-2 text-xs data-[state=on]:bg-blue-600 data-[state=on]:text-white hover:bg-white/5">
              <GitCompare className="w-3.5 h-3.5 mr-1" /> Diff
            </ToggleGroupItem>
          </ToggleGroup>
          <div className="h-4 w-px bg-white/10 mx-1" />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-white/10 text-muted-foreground hover:text-white"
            onClick={handleSavePatternClick}
            title="Save Selection as Pattern"
            disabled={readOnly || viewMode === 'diff'}
          >
            <BookPlus className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-white/10 text-muted-foreground hover:text-white"
            onClick={handleFormat}
            title="Format Document"
            disabled={readOnly || viewMode === 'diff'}
          >
            <Wand2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-white/10 text-muted-foreground hover:text-white"
            onClick={handleCopyCode}
            title="Copy Code"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>
      {/* Editor Area */}
      <div className="flex-1 relative group overflow-hidden">
        {viewMode === 'diff' ? (
          <DiffEditor
            height="100%"
            language={language}
            original={originalCode}
            modified={code}
            theme={isDark ? 'vs-dark' : 'light'}
            options={{
              readOnly: true,
              renderSideBySide: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            }}
            loading={
              <div className="flex items-center justify-center h-full text-muted-foreground gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Loading diff...</span>
              </div>
            }
          />
        ) : (
          <Editor
            height="100%"
            defaultLanguage="typescript"
            language={language}
            value={code}
            theme={isDark ? 'vs-dark' : 'light'}
            onChange={onChange}
            onMount={handleEditorDidMount}
            options={{
              readOnly,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: 'on',
            }}
            loading={
              <div className="flex items-center justify-center h-full text-muted-foreground gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Loading editor...</span>
              </div>
            }
          />
        )}
      </div>
      <SavePatternDialog
        open={isSavePatternOpen}
        onOpenChange={setIsSavePatternOpen}
        code={selectedCode}
        onSave={handleSavePattern}
      />
    </div>
  );
}