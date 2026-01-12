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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Sparkles } from 'lucide-react';
interface AISettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentInstructions: string;
  onSave: (instructions: string) => Promise<void>;
}
export function AISettingsDialog({
  open,
  onOpenChange,
  currentInstructions,
  onSave
}: AISettingsDialogProps) {
  const [instructions, setInstructions] = useState(currentInstructions);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    setInstructions(currentInstructions);
  }, [currentInstructions, open]);
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(instructions);
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            AI Custom Instructions
          </DialogTitle>
          <DialogDescription>
            Define specific rules or preferences for the AI to follow in this project.
            These instructions will be injected into the system prompt.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="instructions">Custom Rules</Label>
            <Textarea
              id="instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Always use arrow functions. Prefer dark mode defaults. Use 'interface' instead of 'type'."
              className="min-h-[200px] font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Tip: Be specific about coding style, architectural patterns, or libraries you prefer.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}