import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, Zap, Layers, Brain } from 'lucide-react';
interface BrandManifestoProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function BrandManifesto({ open, onOpenChange }: BrandManifestoProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden border-indigo-500/20 bg-background/95 backdrop-blur-xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        <DialogHeader className="px-6 pt-8 pb-4 space-y-4">
          <div className="flex items-center gap-2 text-indigo-500 mb-2">
            <Sparkles className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest uppercase">The KumulCode Philosophy</span>
          </div>
          <DialogTitle className="text-3xl md:text-4xl font-display font-bold tracking-tight">
            Code is the clay. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">
              You are the sculptor.
            </span>
          </DialogTitle>
          <DialogDescription className="text-lg text-muted-foreground leading-relaxed">
            We believe that the future of software belongs not just to those who can write syntax, but to those who can architect ambition.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 px-6 pb-8">
          <div className="space-y-10">
            {/* Section 1: The Vision */}
            <section className="space-y-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-500" />
                The Vision
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                KumulCode is not a code generator; it is a <strong>Visionary Architect</strong>. While other tools focus on completing tickets, KumulCode focuses on realizing intent. We empower the next generation of builders to move from "idea" to "reality" without getting lost in the implementation details.
              </p>
            </section>
            {/* Section 2: The Difference */}
            <section className="space-y-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                The Difference
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 rounded-xl bg-muted/30 border border-muted">
                  <h4 className="font-medium mb-2 text-foreground">Beyond UI Generators</h4>
                  <p className="text-sm text-muted-foreground">
                    Unlike tools that only paint pretty pixels (Lovable), KumulCode understands the <strong>full stack</strong>. We architect databases, authentication flows, and API layers just as fluently as we design buttons.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border border-muted">
                  <h4 className="font-medium mb-2 text-foreground">Beyond Backend Builders</h4>
                  <p className="text-sm text-muted-foreground">
                    Unlike pure backend platforms (Base44), KumulCode is <strong>experience-first</strong>. We believe a powerful backend is useless without a stunning, intuitive interface to control it.
                  </p>
                </div>
              </div>
            </section>
            {/* Section 3: State-Aware Architecture */}
            <section className="space-y-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-500" />
                State-Aware Architecture
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                Our core differentiator is <strong>Context Persistence</strong>. KumulCode doesn't just fire-and-forget code. It maintains a living mental model of your entire project structure, file dependencies, and architectural decisions. This allows for true iteration—refactoring, expanding, and polishing your application over time, just like a senior engineer would.
              </p>
            </section>
            <div className="pt-6 border-t">
              <p className="text-center text-sm text-muted-foreground italic">
                "Architect Your Ambition."
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}