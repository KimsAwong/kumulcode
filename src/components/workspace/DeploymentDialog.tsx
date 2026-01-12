import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Loader2,
  CheckCircle2,
  Globe,
  Download,
  Rocket,
  Terminal,
  ExternalLink,
  Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
interface DeploymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectTitle: string;
  onDownload: () => void;
}
type DeployStep = {
  id: string;
  label: string;
  duration: number;
};
const DEPLOY_STEPS: DeployStep[] = [
  { id: 'queue', label: 'Queuing build job...', duration: 1500 },
  { id: 'build', label: 'Building application...', duration: 3000 },
  { id: 'optimize', label: 'Optimizing static assets...', duration: 2000 },
  { id: 'upload', label: 'Uploading to Edge Network...', duration: 2000 },
  { id: 'propagate', label: 'Propagating DNS...', duration: 1500 },
];
export function DeploymentDialog({
  open,
  onOpenChange,
  projectTitle,
  onDownload
}: DeploymentDialogProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isDeploying, setIsDeploying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [progress, setProgress] = useState(0);
  // Generate a mock URL based on the project title
  const mockUrl = `https://${projectTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}.aether.app`;
  const startDeployment = useCallback(async () => {
    setIsDeploying(true);
    setCurrentStepIndex(0);
    setProgress(0);
    for (let i = 0; i < DEPLOY_STEPS.length; i++) {
      setCurrentStepIndex(i);
      const step = DEPLOY_STEPS[i];
      // Simulate progress within the step
      const startTime = Date.now();
      while (Date.now() - startTime < step.duration) {
        const elapsed = Date.now() - startTime;
        const stepProgress = (elapsed / step.duration) * 100;
        const totalProgress = ((i * 100) + stepProgress) / DEPLOY_STEPS.length;
        setProgress(Math.min(totalProgress, 99));
        await new Promise(r => setTimeout(r, 100));
      }
    }
    setProgress(100);
    setIsDeploying(false);
    setIsCompleted(true);
    // Trigger confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3b82f6', '#10b981', '#f59e0b']
    });
  }, []);
  useEffect(() => {
    if (open && !isDeploying && !isCompleted) {
      startDeployment();
    }
    if (!open) {
      // Reset state when closed
      const timer = setTimeout(() => {
        setCurrentStepIndex(0);
        setIsDeploying(false);
        setIsCompleted(false);
        setProgress(0);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [open, isDeploying, isCompleted, startDeployment]);
  const handleCopyUrl = () => {
    navigator.clipboard.writeText(mockUrl);
    toast.success('URL copied to clipboard');
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isCompleted ? (
              <>
                <Rocket className="w-5 h-5 text-green-500" />
                Deployment Successful
              </>
            ) : (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                Deploying Project
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isCompleted
              ? "Your application is now live on the Edge Network."
              : "Please wait while we build and deploy your application."}
          </DialogDescription>
        </DialogHeader>
        <div className="py-6 space-y-6">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
          {/* Steps Visualization */}
          <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
            {DEPLOY_STEPS.map((step, index) => {
              const isActive = index === currentStepIndex && isDeploying;
              const isDone = index < currentStepIndex || isCompleted;
              return (
                <div key={step.id} className="flex items-center gap-3 text-sm">
                  <div className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center border transition-colors",
                    isDone ? "bg-green-500 border-green-500 text-white" :
                    isActive ? "border-blue-500 text-blue-500" :
                    "border-muted-foreground/30 text-muted-foreground/30"
                  )}>
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : isActive ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </div>
                  <span className={cn(
                    "transition-colors",
                    isDone || isActive ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Success State */}
          <AnimatePresence>
            {isCompleted && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-600 dark:text-green-400">
                  <Globe className="w-4 h-4 shrink-0" />
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="text-sm font-medium hover:underline truncate flex-1"
                  >
                    {mockUrl}
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 hover:bg-green-500/20 hover:text-green-700 dark:hover:text-green-300"
                    onClick={handleCopyUrl}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 hover:bg-green-500/20 hover:text-green-700 dark:hover:text-green-300"
                    onClick={() => window.open(mockUrl, '_blank')}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          {isCompleted ? (
            <>
              <Button variant="outline" onClick={onDownload} className="gap-2 w-full sm:w-auto">
                <Download className="w-4 h-4" />
                Download Source
              </Button>
              <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
                Done
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isDeploying} className="w-full sm:w-auto">
              Cancel
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}