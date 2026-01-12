import React from 'react';
import Editor, { DiffEditor, OnMount } from '@monaco-editor/react';
import { useTheme } from '@/hooks/use-theme';
import { Loader2 } from 'lucide-react';
interface CodeEditorProps {
  code: string;
  originalCode?: string;
  language?: string;
  onChange?: (value: string | undefined) => void;
  readOnly?: boolean;
  viewMode?: 'code' | 'diff';
}
export function CodeEditor({
  code,
  originalCode = '',
  language = 'typescript',
  onChange,
  readOnly = false,
  viewMode = 'code'
}: CodeEditorProps) {
  const { isDark } = useTheme();
  const handleEditorDidMount: OnMount = (editor, monaco) => {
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
  if (viewMode === 'diff') {
    return (
      <div className="h-full w-full relative group">
        <DiffEditor
          height="100%"
          language={language}
          original={originalCode}
          modified={code}
          theme={isDark ? 'vs-dark' : 'light'}
          options={{
            readOnly: true, // Diff view is usually read-only for comparison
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
      </div>
    );
  }
  return (
    <div className="h-full w-full relative group">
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
    </div>
  );
}