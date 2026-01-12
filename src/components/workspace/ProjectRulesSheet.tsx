import React, { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollText, Save, Loader2 } from 'lucide-react';
interface ProjectRulesSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentInstructions: string;
  onSave: (instructions: string) => Promise<void>;
}
export function ProjectRulesSheet({
  open,
  onOpenChange,
  currentInstructions,
  onSave,
}: ProjectRulesSheetProps) {
  const [instructions, setInstructions] = useState(currentInstructions);
  const [isSaving, setIsSaving] = useState(false);
  // Sync local state when props change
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md flex flex-col h-full">
        <SheetHeader>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
            <ScrollText className="w-5 h-5" />
            <SheetTitle>Project Rules</SheetTitle>
          </div>
          <SheetDescription>
            Define custom instructions for the AI. These rules will guide how Aether generates code for this project.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 py-6 space-y-4 overflow-y-auto">
          <div className="space-y-2 h-full flex flex-col">
            <Label htmlFor="instructions" className="text-sm font-medium">
              Custom Instructions
            </Label>
            <Textarea
              id="instructions"
              placeholder="e.g., Use 'interface' instead of 'type', prefer functional components, use specific color palette..."
              className="flex-1 min-h-[300px] font-mono text-sm resize-none bg-muted/30 focus:bg-background transition-colors"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              These instructions are injected into the system prompt for every message in this session.
            </p>
          </div>
        </div>
        <SheetFooter className="pt-4 border-t mt-auto">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 text-white">
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Rules
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}