import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MessageSquare, Eye, Code2, Map, ArrowRight, Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
interface WorkspaceGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to KumulCode',
    description: "You're about to experience a new way of building software. Let's take a quick tour of your workspace.",
    icon: <Sparkles className="w-12 h-12 text-indigo-500" />,
    color: 'bg-indigo-500/10 text-indigo-500',
  },
  {
    id: 'chat',
    title: 'Architect Your Vision',
    description: "Use the Chat Panel to describe your app. The AI Architect will plan the structure, create files, and implement features based on your intent.",
    icon: <MessageSquare className="w-12 h-12 text-blue-500" />,
    color: 'bg-blue-500/10 text-blue-500',
  },
  {
    id: 'preview',
    title: 'Live Preview',
    description: "See your application come to life in real-time. The Preview Panel runs your code in a secure, sandboxed environment as it's being written.",
    icon: <Eye className="w-12 h-12 text-green-500" />,
    color: 'bg-green-500/10 text-green-500',
  },
  {
    id: 'code',
    title: 'Full Control',
    description: "Inspect the generated code in the Code Editor. You can manually edit files, and the AI will respect your changes in future iterations.",
    icon: <Code2 className="w-12 h-12 text-orange-500" />,
    color: 'bg-orange-500/10 text-orange-500',
  },
  {
    id: 'blueprint',
    title: 'Architecture Blueprint',
    description: "View the high-level plan in the Blueprint tab. Manage your tech stack, database schema, and API endpoints visually.",
    icon: <Map className="w-12 h-12 text-purple-500" />,
    color: 'bg-purple-500/10 text-purple-500',
  },
];
export function WorkspaceGuide({ open, onOpenChange }: WorkspaceGuideProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onOpenChange(false);
      // Reset for next time manually opened
      setTimeout(() => setCurrentStep(0), 300);
    }
  };
  const step = STEPS[currentStep];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Workspace Tour</DialogTitle>
          <DialogDescription>Guide to using the workspace</DialogDescription>
        </DialogHeader>
        <div className="relative pt-6 px-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center text-center space-y-6"
            >
              <div className={cn("p-6 rounded-full mb-2", step.color)}>
                {step.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold tracking-tight">{step.title}</h3>
                <p className="text-muted-foreground text-base leading-relaxed max-w-xs mx-auto">
                  {step.description}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
          {/* Progress Indicators */}
          <div className="flex justify-center gap-2 mt-8 mb-2">
            {STEPS.map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-300",
                  idx === currentStep ? "bg-primary w-6" : "bg-muted"
                )}
              />
            ))}
          </div>
        </div>
        <DialogFooter className="sm:justify-between items-center mt-4 pt-4 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-muted-foreground hover:text-foreground"
          >
            Skip Tour
          </Button>
          <Button onClick={handleNext} className="gap-2">
            {currentStep === STEPS.length - 1 ? (
              <>
                Get Started <Check className="w-4 h-4" />
              </>
            ) : (
              <>
                Next <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}