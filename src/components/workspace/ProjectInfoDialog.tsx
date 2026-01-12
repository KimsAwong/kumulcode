import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, Folder, Calendar, Share2, Copy, Check, HardDrive, Activity } from 'lucide-react';
import { FileSystemItem } from '@/lib/virtual-fs';
import { toast } from 'sonner';
import { AreaChart, Area, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { generateActivityData } from '@/lib/analytics-utils';
interface ProjectInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  files: Record<string, FileSystemItem>;
  createdAt: number;
}
export function ProjectInfoDialog({
  open,
  onOpenChange,
  title,
  files,
  createdAt
}: ProjectInfoDialogProps) {
  const [isCopied, setIsCopied] = useState(false);
  const stats = useMemo(() => {
    const fileCount = Object.values(files).filter(f => f.type === 'file').length;
    const folderCount = Object.values(files).filter(f => f.type === 'folder').length;
    // Calculate estimated size (very rough approximation)
    const totalSize = Object.values(files).reduce((acc, file) => {
      return acc + (file.content?.length || 0);
    }, 0);
    const formatSize = (bytes: number) => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };
    return {
      fileCount,
      folderCount,
      size: formatSize(totalSize)
    };
  }, [files]);
  const activityData = useMemo(() => generateActivityData(title), [title]);
  const mockShareUrl = `https://demiurge.app/p/${title.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Math.floor(Math.random() * 10000)}`;
  const handleCopyUrl = () => {
    navigator.clipboard.writeText(mockShareUrl);
    setIsCopied(true);
    toast.success('Share link copied to clipboard');
    setTimeout(() => setIsCopied(false), 2000);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Project Information</DialogTitle>
          <DialogDescription>
            Details and statistics for <span className="font-medium text-foreground">{title}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-2">
              <div className="p-2 bg-blue-500/10 rounded-full text-blue-500">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.fileCount}</div>
                <div className="text-xs text-muted-foreground">Total Files</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-2">
              <div className="p-2 bg-yellow-500/10 rounded-full text-yellow-500">
                <Folder className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.folderCount}</div>
                <div className="text-xs text-muted-foreground">Total Folders</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-2">
              <div className="p-2 bg-green-500/10 rounded-full text-green-500">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.size}</div>
                <div className="text-xs text-muted-foreground">Est. Size</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-2">
              <div className="p-2 bg-purple-500/10 rounded-full text-purple-500">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold pt-1.5">
                  {new Date(createdAt).toLocaleDateString()}
                </div>
                <div className="text-xs text-muted-foreground">Created</div>
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Deep Analytics Section */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-500" />
            Project Velocity
          </h4>
          {/* Added min-w-0 to prevent flex collapse issues with Recharts */}
          <div className="h-40 w-full border rounded-lg bg-card/50 p-2 overflow-hidden min-w-0">
            {/* Only render chart when open to ensure dimensions are calculated */}
            {open && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="velocityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#6366f1"
                    fillOpacity={1}
                    fill="url(#velocityGradient)"
                    strokeWidth={2}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'rgba(0,0,0,0.8)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    itemStyle={{ color: '#fff' }}
                    cursor={{ stroke: 'rgba(255,255,255,0.2)' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="space-y-3 pt-4 border-t">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Share2 className="w-4 h-4" />
            Share Project
          </div>
          <div className="flex gap-2">
            <Input
              value={mockShareUrl}
              readOnly
              className="font-mono text-xs bg-muted/50"
            />
            <Button size="icon" variant="outline" onClick={handleCopyUrl}>
              {isCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Anyone with this link can view a read-only version of your project.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}