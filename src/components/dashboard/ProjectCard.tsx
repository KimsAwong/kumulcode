import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  MoreHorizontal,
  ArrowRight,
  Clock,
  FileText,
  Activity,
  Download,
  Trash2,
  Pencil,
  FolderOpen
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  generateActivityData,
  getMockFileCount,
  calculateComplexity,
  getComplexityColor
} from '@/lib/analytics-utils';
import type { SessionInfo } from '../../../worker/types';
import { cn } from '@/lib/utils';
interface ProjectCardProps {
  session: SessionInfo;
  index: number;
  onOpen: (id: string) => void;
  onRename: (e: React.MouseEvent, session: SessionInfo) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
}
export function ProjectCard({ session, index, onOpen, onRename, onDelete }: ProjectCardProps) {
  // Memoize analytics data to prevent re-calculation on every render
  const activityData = useMemo(() => generateActivityData(session.id), [session.id]);
  const fileCount = useMemo(() => getMockFileCount(session.id), [session.id]);
  const complexity = calculateComplexity(fileCount);
  // Determine gradient based on index for visual variety
  const getGradient = (idx: number) => {
    const gradients = [
      'from-blue-500/20 via-indigo-500/5 to-transparent',
      'from-purple-500/20 via-pink-500/5 to-transparent',
      'from-emerald-500/20 via-teal-500/5 to-transparent',
      'from-orange-500/20 via-amber-500/5 to-transparent',
    ];
    return gradients[idx % gradients.length];
  };
  const getStrokeColor = (idx: number) => {
    const colors = ['#3b82f6', '#a855f7', '#10b981', '#f97316'];
    return colors[idx % colors.length];
  };
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="h-full"
    >
      <Card
        className="group relative h-full overflow-hidden border-muted/40 bg-card/40 backdrop-blur-sm hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
        onClick={() => onOpen(session.id)}
      >
        {/* Background Gradient Effect */}
        <div className={cn("absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none", getGradient(index))} />
        <CardHeader className="pb-2 relative z-10">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <h3 className="font-display font-semibold text-lg tracking-tight group-hover:text-primary transition-colors truncate max-w-[200px]">
                {session.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatDistanceToNow(session.lastActive)} ago</span>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 -mr-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/10 hover:text-primary"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onOpen(session.id); }}>
                  <FolderOpen className="w-4 h-4 mr-2" />
                  Open Workspace
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRename(e, session); }}>
                  <Pencil className="w-4 h-4 mr-2" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/50"
                  onClick={(e) => onDelete(e, session.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="flex-1 relative z-10 pb-2">
          {/* Mini Chart - Added min-w-0 to parent to prevent flex collapse */}
          <div className="h-24 w-full mt-2 -ml-2 min-w-0 min-h-0">
            <ResponsiveContainer width="100%" height={96}>
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={getStrokeColor(index)} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={getStrokeColor(index)} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={getStrokeColor(index)}
                  fillOpacity={1}
                  fill={`url(#gradient-${index})`}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="outline" className="bg-background/50 backdrop-blur text-xs font-normal gap-1">
              <FileText className="w-3 h-3" />
              {fileCount} Files
            </Badge>
            <Badge variant="outline" className={cn("text-xs font-normal border", getComplexityColor(complexity))}>
              <Activity className="w-3 h-3 mr-1" />
              {complexity}
            </Badge>
          </div>
        </CardContent>
        <CardFooter className="pt-2 pb-4 relative z-10 border-t border-border/50 bg-muted/5 mt-auto">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-mono">
              ID: {session.id.slice(0, 6)}
            </span>
            <div className="flex items-center gap-1 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
              Enter <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
}