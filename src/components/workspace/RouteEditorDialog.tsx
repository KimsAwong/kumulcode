import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Save, Loader2 } from 'lucide-react';
import type { SchemaRoute } from '../../../worker/types';
import { toast } from 'sonner';
interface RouteEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialRoute?: SchemaRoute | null;
  onSave: (route: SchemaRoute) => Promise<void>;
}
export function RouteEditorDialog({
  open,
  onOpenChange,
  initialRoute,
  onSave,
}: RouteEditorDialogProps) {
  const [path, setPath] = useState('');
  const [component, setComponent] = useState('');
  const [label, setLabel] = useState('');
  const [exact, setExact] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (open) {
      if (initialRoute) {
        setPath(initialRoute.path);
        setComponent(initialRoute.component);
        setLabel(initialRoute.label || '');
        setExact(initialRoute.exact || false);
      } else {
        setPath('');
        setComponent('');
        setLabel('');
        setExact(true);
      }
    }
  }, [open, initialRoute]);
  const handleSave = async () => {
    if (!path.trim()) {
      toast.error('Path is required');
      return;
    }
    if (!component.trim()) {
      toast.error('Component name is required');
      return;
    }
    const route: SchemaRoute = {
      path: path.trim(),
      component: component.trim(),
      label: label.trim() || undefined,
      exact: exact
    };
    setIsSaving(true);
    try {
      await onSave(route);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save route:', error);
      toast.error('Failed to save route');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initialRoute ? 'Edit Route' : 'Add Route'}</DialogTitle>
          <DialogDescription>
            Define a navigation route for your application.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="path">Path</Label>
            <Input
              id="path"
              placeholder="/about"
              value={path}
              onChange={(e) => setPath(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="component">Component Name</Label>
            <Input
              id="component"
              placeholder="AboutPage"
              value={component}
              onChange={(e) => setComponent(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="label">Navigation Label (Optional)</Label>
            <Input
              id="label"
              placeholder="About Us"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="exact" className="cursor-pointer">Exact Match</Label>
            <Switch
              id="exact"
              checked={exact}
              onCheckedChange={setExact}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Route
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}