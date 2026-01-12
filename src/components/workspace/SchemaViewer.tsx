import React, { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Database, Layout, Server, Box, Activity, Code, Cloud, Cpu, RefreshCw, 
  CheckCircle2, Circle, ArrowRight, RotateCcw, Globe, Smartphone, Monitor, 
  Shield, AlertTriangle, Lock, Key
} from 'lucide-react';
import type { AppSchema, TechStack } from '../../../worker/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
interface SchemaViewerProps {
  schema?: AppSchema;
  onRefactor?: (prompt: string) => void;
}
export function SchemaViewer({ schema, onRefactor }: SchemaViewerProps) {
  const [pendingStack, setPendingStack] = useState<TechStack | null>(null);
  const [isRefactoring, setIsRefactoring] = useState(false);
  useEffect(() => {
    if (schema?.techStack) {
      setPendingStack(schema.techStack);
    }
  }, [schema]);
  if (!schema || !pendingStack) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center space-y-2">
          <Activity className="w-12 h-12 mx-auto opacity-20" />
          <p>No schema defined yet.</p>
          <p className="text-xs">Ask KumulCode to plan your app architecture.</p>
        </div>
      </div>
    );
  }
  const hasChanges = JSON.stringify(pendingStack) !== JSON.stringify(schema.techStack);
  const handleStackChange = (category: keyof TechStack, field: string, value: string) => {
    if (!pendingStack) return;
    setPendingStack({
      ...pendingStack,
      [category]: {
        ...pendingStack[category],
        [field]: value
      }
    });
  };
  const handleReset = () => {
    if (schema?.techStack) {
      setPendingStack(schema.techStack);
      toast.info("Changes reset");
    }
  };
  const handleRefactor = () => {
    if (!onRefactor || !pendingStack) return;
    const prompt = `Refactor the application to use the following tech stack:
Frontend: ${pendingStack.frontend.framework} (${pendingStack.frontend.language}) with ${pendingStack.frontend.styling}
Backend: ${pendingStack.backend.runtime} using ${pendingStack.backend.framework}
Database: ${pendingStack.database.type} with ${pendingStack.database.orm}
Please update the schema and regenerate the code accordingly.`;
    setIsRefactoring(true);
    onRefactor(prompt);
    toast.info("Refactoring request sent to AI...");
    // Reset state after a delay to allow UI to update
    setTimeout(() => setIsRefactoring(false), 2000);
  };
  const getPipelineStep = () => {
    const status = schema.pipelineStatus || 'planning';
    switch (status) {
      case 'planning': return 1;
      case 'spec-defined': return 2;
      case 'building': return 3;
      case 'complete': return 4;
      default: return 1;
    }
  };
  const currentStep = getPipelineStep();
  return (
    <div className="h-full flex flex-col bg-background">
      {/* Pipeline Status Bar */}
      <div className="p-4 border-b bg-muted/20">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              {schema.metadata.name}
              <Badge variant="outline" className="text-xs font-normal">v{schema.metadata.version}</Badge>
            </h2>
            <p className="text-sm text-muted-foreground">{schema.metadata.description}</p>
          </div>
          {hasChanges && (
            <div className="flex items-center gap-2">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={handleReset}
                disabled={isRefactoring}
                title="Reset changes"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button 
                size="sm" 
                onClick={handleRefactor}
                disabled={isRefactoring}
                className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
              >
                {isRefactoring ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Apply & Refactor
              </Button>
            </div>
          )}
        </div>
        {/* Pipeline Stepper */}
        <div className="relative flex items-center justify-between px-2">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-muted -z-10" />
          <div className={cn("absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-indigo-500 -z-10 transition-all duration-500", 
            currentStep === 1 ? "w-0" : currentStep === 2 ? "w-1/3" : currentStep === 3 ? "w-2/3" : "w-full"
          )} />
          {['Planning', 'Spec Defined', 'Building', 'Complete'].map((step, idx) => {
            const stepNum = idx + 1;
            const isActive = stepNum <= currentStep;
            const isCurrent = stepNum === currentStep;
            return (
              <div key={step} className="flex flex-col items-center gap-2 bg-background px-2">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors",
                  isActive ? "bg-indigo-500 border-indigo-500 text-white" : "bg-background border-muted text-muted-foreground",
                  isCurrent && "ring-4 ring-indigo-500/20"
                )}>
                  {isActive ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </div>
                <span className={cn("text-xs font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="grid gap-6 max-w-5xl mx-auto pb-8">
          {/* Target Platforms */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-500" />
                <CardTitle className="text-base">Target Platforms</CardTitle>
              </div>
              <CardDescription>Supported environments for this application</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                {schema.targets?.map((target, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors min-w-[200px]">
                    <div className="p-2 rounded-md bg-muted">
                      {target.name === 'web' && <Globe className="w-5 h-5 text-blue-500" />}
                      {target.name === 'ios' && <Smartphone className="w-5 h-5 text-gray-500" />}
                      {target.name === 'android' && <Smartphone className="w-5 h-5 text-green-500" />}
                      {target.name === 'desktop' && <Monitor className="w-5 h-5 text-purple-500" />}
                      {target.name === 'api' && <Server className="w-5 h-5 text-orange-500" />}
                    </div>
                    <div>
                      <div className="font-medium capitalize">{target.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {target.framework} • {target.language}
                      </div>
                    </div>
                  </div>
                ))}
                {(!schema.targets || schema.targets.length === 0) && (
                  <p className="text-sm text-muted-foreground italic">No targets defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Authentication & Roles */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-500" />
                <CardTitle className="text-base">Authentication & Authorization</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {schema.auth ? (
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 border text-sm">
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Provider:</span>
                      <span className="font-medium">{schema.auth.provider}</span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 border text-sm">
                      <Key className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Strategy:</span>
                      <span className="font-medium">{schema.auth.strategy}</span>
                    </div>
                  </div>
                  <div className="border rounded-md overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-muted-foreground">Role</th>
                          <th className="px-4 py-2 text-left font-medium text-muted-foreground">Permissions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {schema.auth.roles.map((role, idx) => (
                          <tr key={idx} className="bg-card">
                            <td className="px-4 py-2 font-medium">{role.role}</td>
                            <td className="px-4 py-2">
                              <div className="flex flex-wrap gap-1">
                                {role.permissions.map((perm, pIdx) => (
                                  <Badge key={pIdx} variant="secondary" className="text-[10px] font-normal">
                                    {perm}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">No authentication configured.</p>
              )}
            </CardContent>
          </Card>
          {/* Architectural Constraints */}
          <Card className="border-red-500/10 bg-red-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <CardTitle className="text-base">Architectural Constraints</CardTitle>
              </div>
              <CardDescription>Explicit limitations and rules for this project</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {schema.constraints?.map((constraint, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-md border bg-background/50">
                    <Badge 
                      variant={constraint.severity === 'error' ? 'destructive' : 'secondary'}
                      className="uppercase text-[10px] tracking-wider"
                    >
                      {constraint.severity}
                    </Badge>
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium capitalize">{constraint.type} Constraint</div>
                      <p className="text-sm text-muted-foreground">{constraint.description}</p>
                    </div>
                  </div>
                ))}
                {(!schema.constraints || schema.constraints.length === 0) && (
                  <p className="text-sm text-muted-foreground italic">No constraints defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Tech Stack Configuration */}
          <Card className="border-indigo-500/20 bg-indigo-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-500" />
                <CardTitle className="text-base">Technology Stack</CardTitle>
              </div>
              <CardDescription>Configure your architectural choices. Changing these will trigger a refactor.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Frontend */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Code className="w-4 h-4" /> Frontend
                  </div>
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Framework</label>
                      <Select 
                        value={pendingStack.frontend.framework} 
                        onValueChange={(v) => handleStackChange('frontend', 'framework', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="React">React</SelectItem>
                          <SelectItem value="Vue">Vue</SelectItem>
                          <SelectItem value="Svelte">Svelte</SelectItem>
                          <SelectItem value="HTML/JS">Vanilla JS</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Styling</label>
                      <Select 
                        value={pendingStack.frontend.styling} 
                        onValueChange={(v) => handleStackChange('frontend', 'styling', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Tailwind CSS">Tailwind CSS</SelectItem>
                          <SelectItem value="CSS Modules">CSS Modules</SelectItem>
                          <SelectItem value="Styled Components">Styled Components</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                {/* Backend */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Server className="w-4 h-4" /> Backend
                  </div>
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Runtime</label>
                      <Select 
                        value={pendingStack.backend.runtime} 
                        onValueChange={(v) => handleStackChange('backend', 'runtime', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Node.js">Node.js</SelectItem>
                          <SelectItem value="Python">Python</SelectItem>
                          <SelectItem value="Go">Go</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Framework</label>
                      <Select 
                        value={pendingStack.backend.framework} 
                        onValueChange={(v) => handleStackChange('backend', 'framework', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Hono">Hono</SelectItem>
                          <SelectItem value="Express">Express</SelectItem>
                          <SelectItem value="FastAPI">FastAPI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                {/* Database */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Database className="w-4 h-4" /> Database
                  </div>
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Type</label>
                      <Select 
                        value={pendingStack.database.type} 
                        onValueChange={(v) => handleStackChange('database', 'type', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SQLite">SQLite</SelectItem>
                          <SelectItem value="PostgreSQL">PostgreSQL</SelectItem>
                          <SelectItem value="MongoDB">MongoDB</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">ORM</label>
                      <Select 
                        value={pendingStack.database.orm} 
                        onValueChange={(v) => handleStackChange('database', 'orm', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Drizzle">Drizzle</SelectItem>
                          <SelectItem value="Prisma">Prisma</SelectItem>
                          <SelectItem value="None">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                {/* Infrastructure */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Cloud className="w-4 h-4" /> Infrastructure
                  </div>
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Provider</label>
                      <Select 
                        value={pendingStack.infrastructure.provider} 
                        onValueChange={(v) => handleStackChange('infrastructure', 'provider', v)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cloudflare Workers">Cloudflare</SelectItem>
                          <SelectItem value="Vercel">Vercel</SelectItem>
                          <SelectItem value="Netlify">Netlify</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-muted-foreground font-bold">Type</label>
                      <div className="h-8 flex items-center px-3 text-xs border rounded-md bg-muted/50 text-muted-foreground">
                        {pendingStack.infrastructure.type}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Navigation & Routes */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Layout className="w-5 h-5 text-blue-500" />
                <CardTitle className="text-base">Navigation & Routes</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {schema.navigation.routes.map((route, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-md bg-muted/50 border text-sm">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="font-mono text-xs">{route.path}</Badge>
                      <span className="font-medium">{route.component}</span>
                    </div>
                    {route.label && <span className="text-muted-foreground text-xs">{route.label}</span>}
                  </div>
                ))}
                {schema.navigation.routes.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">No routes defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Components */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Box className="w-5 h-5 text-orange-500" />
                <CardTitle className="text-base">Components</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {schema.components.map((comp, idx) => (
                  <div key={idx} className="p-3 rounded-md border bg-card hover:bg-accent/50 transition-colors">
                    <div className="font-medium mb-1">{comp.name}</div>
                    <p className="text-xs text-muted-foreground mb-2">{comp.description}</p>
                    {comp.props && Object.keys(comp.props).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(comp.props).map(([key, type]) => (
                          <Badge key={key} variant="outline" className="text-[10px] h-5 px-1.5">
                            {key}: {type}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {schema.components.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">No components defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Backend Endpoints */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-green-500" />
                <CardTitle className="text-base">Backend API</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {schema.backend.endpoints.map((endpoint, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2 rounded-md border bg-muted/30">
                    <Badge className={`
                      ${endpoint.method === 'GET' ? 'bg-blue-500' : 
                        endpoint.method === 'POST' ? 'bg-green-500' : 
                        endpoint.method === 'DELETE' ? 'bg-red-500' : 'bg-yellow-500'}
                      text-white w-16 justify-center shrink-0
                    `}>
                      {endpoint.method}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-sm mb-0.5">{endpoint.path}</div>
                      <p className="text-xs text-muted-foreground">{endpoint.description}</p>
                    </div>
                  </div>
                ))}
                {schema.backend.endpoints.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">No endpoints defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Database Models */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-purple-500" />
                <CardTitle className="text-base">Database Models</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {schema.database.models.map((model, idx) => (
                  <div key={idx} className="border rounded-lg overflow-hidden">
                    <div className="bg-muted/50 px-3 py-2 border-b font-medium text-sm flex justify-between">
                      <span>{model.name}</span>
                    </div>
                    <div className="p-2 bg-card space-y-1">
                      {Object.entries(model.fields).map(([field, type]) => (
                        <div key={field} className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{field}</span>
                          <span className="font-mono text-blue-500">{type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {schema.database.models.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">No models defined.</p>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Raw JSON View */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Raw Schema</CardTitle>
              <CardDescription>Full JSON definition of the application</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md overflow-hidden border">
                <SyntaxHighlighter 
                  language="json" 
                  style={vscDarkPlus}
                  customStyle={{ margin: 0, padding: '1rem', fontSize: '0.8rem' }}
                >
                  {JSON.stringify(schema, null, 2)}
                </SyntaxHighlighter>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}