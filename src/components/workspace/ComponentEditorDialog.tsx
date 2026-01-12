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
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SchemaComponent } from '../../../worker/types';
import { toast } from 'sonner';
interface ComponentEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialComponent?: SchemaComponent | null;
  onSave: (component: SchemaComponent) => Promise<void>;
}
interface PropRow {
  id: string;
  name: string;
  type: string;
}
export function ComponentEditorDialog({
  open,
  onOpenChange,
  initialComponent,
  onSave,
}: ComponentEditorDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [path, setPath] = useState('');
  const [props, setProps] = useState<PropRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (open) {
      if (initialComponent) {
        setName(initialComponent.name);
        setDescription(initialComponent.description);
        setPath(initialComponent.path || '');
        // Convert Record<string, string> to array
        const propArray = initialComponent.props
          ? Object.entries(initialComponent.props).map(([propName, propType]) => ({
              id: crypto.randomUUID(),
              name: propName,
              type: propType
            }))
          : [];
        setProps(propArray);
      } else {
        // Reset for new component
        setName('');
        setDescription('');
        setPath('');
        setProps([]);
      }
    }
  }, [open, initialComponent]);
  const handleAddProp = () => {
    setProps([...props, { id: crypto.randomUUID(), name: '', type: 'string' }]);
  };
  const handleRemoveProp = (id: string) => {
    setProps(props.filter(p => p.id !== id));
  };
  const handlePropChange = (id: string, key: 'name' | 'type', value: string) => {
    setProps(props.map(p => p.id === id ? { ...p, [key]: value } : p));
  };
  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Component name is required');
      return;
    }
    if (!description.trim()) {
      toast.error('Description is required');
      return;
    }
    // Validate props
    const validProps = props.filter(p => p.name.trim());
    // Convert array back to Record
    const propsRecord: Record<string, string> = {};
    validProps.forEach(p => {
      propsRecord[p.name.trim()] = p.type || 'any';
    });
    const component: SchemaComponent = {
      name: name.trim(),
      description: description.trim(),
      path: path.trim() || undefined,
      props: propsRecord
    };
    setIsSaving(true);
    try {
      await onSave(component);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save component:', error);
      toast.error('Failed to save component');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initialComponent ? 'Edit Component' : 'Create Component'}</DialogTitle>
          <DialogDescription>
            Define a UI component. The AI will use this specification to generate the React code.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-2">
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="comp-name">Component Name</Label>
                <Input
                  id="comp-name"
                  placeholder="e.g. UserCard"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="comp-path">File Path (Optional)</Label>
                <Input
                  id="comp-path"
                  placeholder="src/components/UserCard.tsx"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="comp-desc">Description</Label>
              <Input
                id="comp-desc"
                placeholder="What does this component do?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Props</Label>
                <Button variant="outline" size="sm" onClick={handleAddProp} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Prop
                </Button>
              </div>
              <div className="border rounded-md divide-y bg-muted/20">
                <div className="grid grid-cols-12 gap-2 p-2 text-xs font-medium text-muted-foreground bg-muted/50">
                  <div className="col-span-5 px-2">Prop Name</div>
                  <div className="col-span-6 px-2">Type (TS)</div>
                  <div className="col-span-1"></div>
                </div>
                <ScrollArea className="max-h-[200px]">
                  {props.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground italic">
                      No props defined.
                    </div>
                  ) : (
                    props.map((prop) => (
                      <div key={prop.id} className="grid grid-cols-12 gap-2 p-2 items-center group hover:bg-muted/30 transition-colors">
                        <div className="col-span-5">
                          <Input
                            value={prop.name}
                            onChange={(e) => handlePropChange(prop.id, 'name', e.target.value)}
                            placeholder="propName"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="col-span-6">
                          <Input
                            value={prop.type}
                            onChange={(e) => handlePropChange(prop.id, 'type', e.target.value)}
                            placeholder="string"
                            className="h-8 text-sm font-mono"
                          />
                        </div>
                        <div className="col-span-1 flex justify-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-500 opacity-50 group-hover:opacity-100 transition-all"
                            onClick={() => handleRemoveProp(prop.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </ScrollArea>
              </div>
            </div>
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
                Save Component
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}