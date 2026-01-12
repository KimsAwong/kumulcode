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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SchemaEndpoint } from '../../../worker/types';
import { toast } from 'sonner';
interface EndpointEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEndpoint?: SchemaEndpoint | null;
  onSave: (endpoint: SchemaEndpoint) => Promise<void>;
}
interface ParamRow {
  id: string;
  name: string;
  description: string;
}
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;
export function EndpointEditorDialog({
  open,
  onOpenChange,
  initialEndpoint,
  onSave,
}: EndpointEditorDialogProps) {
  const [method, setMethod] = useState<SchemaEndpoint['method']>('GET');
  const [path, setPath] = useState('');
  const [description, setDescription] = useState('');
  const [params, setParams] = useState<ParamRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (open) {
      if (initialEndpoint) {
        setMethod(initialEndpoint.method);
        setPath(initialEndpoint.path);
        setDescription(initialEndpoint.description || '');
        // Convert Record<string, string> to array
        const paramArray = initialEndpoint.parameters 
          ? Object.entries(initialEndpoint.parameters).map(([key, value]) => ({
              id: crypto.randomUUID(),
              name: key,
              description: value
            }))
          : [];
        setParams(paramArray);
      } else {
        // Reset for new endpoint
        setMethod('GET');
        setPath('');
        setDescription('');
        setParams([]);
      }
    }
  }, [open, initialEndpoint]);
  const handleAddParam = () => {
    setParams([...params, { id: crypto.randomUUID(), name: '', description: '' }]);
  };
  const handleRemoveParam = (id: string) => {
    setParams(params.filter(p => p.id !== id));
  };
  const handleParamChange = (id: string, key: 'name' | 'description', value: string) => {
    setParams(params.map(p => p.id === id ? { ...p, [key]: value } : p));
  };
  const handleSave = async () => {
    if (!path.trim()) {
      toast.error('Endpoint path is required');
      return;
    }
    // Validate params
    const validParams = params.filter(p => p.name.trim());
    // Convert array back to Record
    const paramsRecord: Record<string, string> = {};
    validParams.forEach(p => {
      paramsRecord[p.name.trim()] = p.description || 'No description';
    });
    const endpoint: SchemaEndpoint = {
      method,
      path: path.trim(),
      description: description.trim(),
      parameters: paramsRecord
    };
    setIsSaving(true);
    try {
      await onSave(endpoint);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save endpoint:', error);
      toast.error('Failed to save endpoint');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initialEndpoint ? 'Edit Endpoint' : 'Create API Endpoint'}</DialogTitle>
          <DialogDescription>
            Define a backend route. The AI will generate the route handler and validation logic.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-2">
          <div className="grid gap-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-1 space-y-2">
                <Label htmlFor="method">Method</Label>
                <Select
                  value={method}
                  onValueChange={(v) => setMethod(v as SchemaEndpoint['method'])}
                >
                  <SelectTrigger id="method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HTTP_METHODS.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-3 space-y-2">
                <Label htmlFor="path">Path</Label>
                <Input
                  id="path"
                  placeholder="/api/users"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Description</Label>
              <Input
                id="desc"
                placeholder="What does this endpoint do?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Parameters (Query/Body)</Label>
                <Button variant="outline" size="sm" onClick={handleAddParam} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Param
                </Button>
              </div>
              <div className="border rounded-md divide-y bg-muted/20">
                <div className="grid grid-cols-12 gap-2 p-2 text-xs font-medium text-muted-foreground bg-muted/50">
                  <div className="col-span-4 px-2">Name</div>
                  <div className="col-span-7 px-2">Description/Type</div>
                  <div className="col-span-1"></div>
                </div>
                <ScrollArea className="max-h-[200px]">
                  {params.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground italic">
                      No parameters defined.
                    </div>
                  ) : (
                    params.map((param) => (
                      <div key={param.id} className="grid grid-cols-12 gap-2 p-2 items-center group hover:bg-muted/30 transition-colors">
                        <div className="col-span-4">
                          <Input
                            value={param.name}
                            onChange={(e) => handleParamChange(param.id, 'name', e.target.value)}
                            placeholder="id"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="col-span-7">
                          <Input
                            value={param.description}
                            onChange={(e) => handleParamChange(param.id, 'description', e.target.value)}
                            placeholder="UUID of the user"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="col-span-1 flex justify-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-500 opacity-50 group-hover:opacity-100 transition-all"
                            onClick={() => handleRemoveParam(param.id)}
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
                Save Endpoint
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}