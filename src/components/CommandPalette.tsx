import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  Settings,
  Moon,
  Sun,
  Plus,
  FileText,
  Keyboard
} from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';
import { chatService } from '@/lib/chat';
import type { SessionInfo } from '../../worker/types';
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    const openHandler = () => setOpen(true);
    document.addEventListener('keydown', down);
    window.addEventListener('open-command-palette', openHandler);
    return () => {
      document.removeEventListener('keydown', down);
      window.removeEventListener('open-command-palette', openHandler);
    };
  }, []);
  useEffect(() => {
    if (open) {
      chatService.listSessions().then((res) => {
        if (res.success && res.data) {
          setSessions(res.data);
        }
      });
    }
  }, [open]);
  const runCommand = useCallback((command: () => unknown) => {
    setOpen(false);
    command();
  }, []);
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="General">
          <CommandItem onSelect={() => runCommand(() => navigate('/'))}>
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Dashboard</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/settings'))}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => toggleTheme())}>
            {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => window.dispatchEvent(new CustomEvent('open-shortcuts')))}>
            <Keyboard className="mr-2 h-4 w-4" />
            <span>Keyboard Shortcuts</span>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Projects">
          <CommandItem onSelect={() => runCommand(() => navigate('/'))}>
            <Plus className="mr-2 h-4 w-4" />
            <span>Create New Project</span>
          </CommandItem>
          {sessions.map((session) => (
            <CommandItem
              key={session.id}
              onSelect={() => runCommand(() => navigate(`/workspace/${session.id}`))}
            >
              <FileText className="mr-2 h-4 w-4" />
              <span>{session.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}