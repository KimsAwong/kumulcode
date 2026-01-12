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
import type { SchemaModel } from '../../../worker/types';
import { toast } from 'sonner';
interface ModelEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialModel?: SchemaModel | null;
  onSave: (model: SchemaModel) => Promise<void>;
}
interface FieldRow {
  id: string;
  name: string;
  type: string;
}
const DATA_TYPES = [
  'String',
  'Number',
  'Boolean',
  'Date',
  'JSON',
  'Relation (One-to-One)',
  'Relation (One-to-Many)',
  'Relation (Many-to-Many)',
  'Text',
  'UUID'
];
export function ModelEditorDialog({
  open,
  onOpenChange,
  initialModel,
  onSave,
}: ModelEditorDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<FieldRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (open) {
      if (initialModel) {
        setName(initialModel.name);
        setDescription(initialModel.description || '');
        // Convert Record<string, string> to array
        const fieldArray = Object.entries(initialModel.fields).map(([fieldName, fieldType]) => ({
          id: crypto.randomUUID(),
          name: fieldName,
          type: fieldType
        }));
        setFields(fieldArray);
      } else {
        // Reset for new model
        setName('');
        setDescription('');
        setFields([
          { id: crypto.randomUUID(), name: 'id', type: 'UUID' },
          { id: crypto.randomUUID(), name: 'createdAt', type: 'Date' },
          { id: crypto.randomUUID(), name: 'updatedAt', type: 'Date' }
        ]);
      }
    }
  }, [open, initialModel]);
  const handleAddField = () => {
    setFields([...fields, { id: crypto.randomUUID(), name: '', type: 'String' }]);
  };
  const handleRemoveField = (id: string) => {
    setFields(fields.filter(f => f.id !== id));
  };
  const handleFieldChange = (id: string, key: 'name' | 'type', value: string) => {
    setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
  };
  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Model name is required');
      return;
    }
    // Validate fields
    const validFields = fields.filter(f => f.name.trim());
    if (validFields.length === 0) {
      toast.error('At least one field is required');
      return;
    }
    // Convert array back to Record
    const fieldsRecord: Record<string, string> = {};
    validFields.forEach(f => {
      fieldsRecord[f.name.trim()] = f.type;
    });
    const model: SchemaModel = {
      name: name.trim(),
      description: description.trim(),
      fields: fieldsRecord
    };
    setIsSaving(true);
    try {
      await onSave(model);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save model:', error);
      toast.error('Failed to save model');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initialModel ? 'Edit Model' : 'Create Data Model'}</DialogTitle>
          <DialogDescription>
            Define the structure of your database table. The AI will generate the necessary migrations and API endpoints.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-2">
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model-name">Model Name</Label>
                <Input
                  id="model-name"
                  placeholder="e.g. User, Post, Order"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model-desc">Description (Optional)</Label>
                <Input
                  id="model-desc"
                  placeholder="Brief description of this model"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Fields</Label>
                <Button variant="outline" size="sm" onClick={handleAddField} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Field
                </Button>
              </div>
              <div className="border rounded-md divide-y bg-muted/20">
                <div className="grid grid-cols-12 gap-2 p-2 text-xs font-medium text-muted-foreground bg-muted/50">
                  <div className="col-span-5 px-2">Name</div>
                  <div className="col-span-6 px-2">Type</div>
                  <div className="col-span-1"></div>
                </div>
                <ScrollArea className="max-h-[300px]">
                  {fields.map((field) => (
                    <div key={field.id} className="grid grid-cols-12 gap-2 p-2 items-center group hover:bg-muted/30 transition-colors">
                      <div className="col-span-5">
                        <Input
                          value={field.name}
                          onChange={(e) => handleFieldChange(field.id, 'name', e.target.value)}
                          placeholder="field_name"
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="col-span-6">
                        <Select
                          value={field.type}
                          onValueChange={(v) => handleFieldChange(field.id, 'type', v)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DATA_TYPES.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-500 opacity-50 group-hover:opacity-100 transition-all"
                          onClick={() => handleRemoveField(field.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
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
                Save Model
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}