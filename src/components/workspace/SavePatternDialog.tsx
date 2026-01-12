import React, { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CodeBlock } from '@/components/ui/code-block';
import { Loader2, Save } from 'lucide-react';
import type { Pattern } from '../../../worker/types';
interface SavePatternDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  onSave: (pattern: Pattern) => Promise<void>;
}
export function SavePatternDialog({
  open,
  onOpenChange,
  code,
  onSave,
}: SavePatternDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Pattern['category']>('component');
  const [tags, setTags] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) return;
    setIsSaving(true);
    try {
      const pattern: Pattern = {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: description.trim(),
        category,
        content: code,
        sourceRepo: 'local', // Indicates it was saved from the editor
        tags: tags.split(',').map(t => t.trim()).filter(Boolean)
      };
      await onSave(pattern);
      onOpenChange(false);
      // Reset form
      setName('');
      setDescription('');
      setCategory('component');
      setTags('');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Save as Pattern</DialogTitle>
          <DialogDescription>
            Extract this code snippet into the Knowledge Base for reuse.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Pattern Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Auth Hook"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={(v: any) => setCategory(v)}>
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="architecture">Architecture</SelectItem>
                    <SelectItem value="component">Component</SelectItem>
                    <SelectItem value="utility">Utility</SelectItem>
                    <SelectItem value="hook">Hook</SelectItem>
                    <SelectItem value="algorithm">Algorithm</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="What does this pattern do? When should it be used?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="resize-none h-20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input
                id="tags"
                placeholder="e.g., auth, react, hook"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Code Preview</Label>
            <div className="border rounded-md overflow-hidden max-h-60">
              <CodeBlock code={code} language="typescript" showLineNumbers={false} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || !name || !description} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Pattern
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}