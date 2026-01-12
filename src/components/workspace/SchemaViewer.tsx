import React, { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  Database, Layout, Server, Box, Activity, Code, Cloud, Cpu, RefreshCw,
  CheckCircle2, Circle, ArrowRight, RotateCcw, Globe, Smartphone, Monitor,
  Shield, AlertTriangle, Lock, Key, Plus, Trash2, Save, Loader2, Brain, FileText, Pencil, Wand2, Hammer
} from 'lucide-react';
import type { AppSchema, TechStack, PlatformTarget, ProjectConstraint, SchemaModel, SchemaEndpoint, SchemaRoute, SchemaComponent } from '../../../worker/types';
import { cn, formatTechStack } from '@/lib/utils';
import { toast } from 'sonner';
import { useVirtualFS } from '@/lib/virtual-fs';
import { chatService } from '@/lib/chat';
import { ModelEditorDialog } from './ModelEditorDialog';
import { EndpointEditorDialog } from './EndpointEditorDialog';
import { RouteEditorDialog } from './RouteEditorDialog';
import { ComponentEditorDialog } from './ComponentEditorDialog';
interface SchemaViewerProps {
  schema?: AppSchema;
  onRefactor?: (prompt: string) => void;
}
export function SchemaViewer({ schema, onRefactor }: SchemaViewerProps) {
  const [pendingStack, setPendingStack] = useState<TechStack | null>(null);
  const [isRefactoring, setIsRefactoring] = useState(false);
  const [isScaffolding, setIsScaffolding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Local state for constraints form
  const [newConstraintType, setNewConstraintType] = useState<'technical' | 'business' | 'security'>('technical');
  const [newConstraintDesc, setNewConstraintDesc] = useState('');
  const [newConstraintSeverity, setNewConstraintSeverity] = useState<'warning' | 'error'>('warning');
  // Model Editor State
  const [isModelEditorOpen, setIsModelEditorOpen] = useState(false);
  const [editingModelIndex, setEditingModelIndex] = useState<number | null>(null);
  const [currentModel, setCurrentModel] = useState<SchemaModel | null>(null);
  // Endpoint Editor State
  const [isEndpointEditorOpen, setIsEndpointEditorOpen] = useState(false);
  const [editingEndpointIndex, setEditingEndpointIndex] = useState<number | null>(null);
  const [currentEndpoint, setCurrentEndpoint] = useState<SchemaEndpoint | null>(null);
  // Route Editor State
  const [isRouteEditorOpen, setIsRouteEditorOpen] = useState(false);
  const [editingRouteIndex, setEditingRouteIndex] = useState<number | null>(null);
  const [currentRoute, setCurrentRoute] = useState<SchemaRoute | null>(null);
  // Component Editor State
  const [isComponentEditorOpen, setIsComponentEditorOpen] = useState(false);
  const [editingComponentIndex, setEditingComponentIndex] = useState<number | null>(null);
  const [currentComponent, setCurrentComponent] = useState<SchemaComponent | null>(null);
  const setSchema = useVirtualFS(s => s.setSchema);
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
    const formattedStack = formatTechStack(pendingStack);
    const prompt = `⚠️ ARCHITECTURAL REFACTOR REQUEST ⚠️
I have updated the Technology Stack in the blueprint.
Please analyze the new requirements and regenerate the codebase to match.
NEW TECH STACK:
${formattedStack}
INSTRUCTIONS:
1. Update the project structure to support this stack.
2. Rewrite configuration files (package.json, vite.config.ts, etc.).
3. Refactor existing components to match the new framework/language.
4. Ensure all constraints in the schema are respected.`;
    setIsRefactoring(true);
    onRefactor(prompt);
    toast.success("Architectural Refactor Initiated", {
      description: "AI is analyzing the new stack..."
    });
    setTimeout(() => setIsRefactoring(false), 2000);
  };
  const handleScaffold = () => {
    if (!onRefactor) return;
    const prompt = "Review the App Schema. Identify any components, endpoints, or models that are defined in the schema but missing in the file system. Generate the code for these missing elements to match the blueprint.";
    setIsScaffolding(true);
    onRefactor(prompt);
    toast.success("Scaffolding Engine Started", {
      description: "Generating missing schema elements..."
    });
    setTimeout(() => setIsScaffolding(false), 2000);
  };
  // --- Interactive Schema Updates ---
  const updateSchema = async (newSchema: AppSchema) => {
    setIsSaving(true);
    // Optimistic update
    setSchema(newSchema);
    try {
      await chatService.updateSchema(newSchema);
      toast.success("Blueprint updated");
    } catch (error) {
      console.error("Failed to update schema:", error);
      toast.error("Failed to sync blueprint");
      // Revert would happen on next fetch, or we could store prev state
    } finally {
      setIsSaving(false);
    }
  };
  const toggleTarget = (targetName: 'web' | 'ios' | 'android' | 'desktop' | 'api') => {
    if (!schema) return;
    const currentTargets = schema.targets || [];
    const exists = currentTargets.find(t => t.name === targetName);
    let newTargets: PlatformTarget[];
    if (exists) {
      newTargets = currentTargets.filter(t => t.name !== targetName);
    } else {
      // Add default config for the target
      const defaults: Record<string, { framework: string; language: string }> = {
        web: { framework: 'React', language: 'TypeScript' },
        ios: { framework: 'React Native', language: 'TypeScript' },
        android: { framework: 'React Native', language: 'TypeScript' },
        desktop: { framework: 'Electron', language: 'TypeScript' },
        api: { framework: 'Hono', language: 'TypeScript' }
      };
      newTargets = [...currentTargets, { name: targetName, ...defaults[targetName] }];
    }
    updateSchema({ ...schema, targets: newTargets });
  };
  const addConstraint = () => {
    if (!schema || !newConstraintDesc.trim()) return;
    const newConstraint: ProjectConstraint = {
      type: newConstraintType,
      description: newConstraintDesc,
      severity: newConstraintSeverity
    };
    const newConstraints = [...(schema.constraints || []), newConstraint];
    updateSchema({ ...schema, constraints: newConstraints });
    setNewConstraintDesc('');
  };
  const removeConstraint = (index: number) => {
    if (!schema || !schema.constraints) return;
    const newConstraints = [...schema.constraints];
    newConstraints.splice(index, 1);
    updateSchema({ ...schema, constraints: newConstraints });
  };
  // --- Model Management ---
  const handleAddModel = () => {
    setEditingModelIndex(null);
    setCurrentModel(null);
    setIsModelEditorOpen(true);
  };
  const handleEditModel = (index: number) => {
    if (!schema.database.models[index]) return;
    setEditingModelIndex(index);
    setCurrentModel(schema.database.models[index]);
    setIsModelEditorOpen(true);
  };
  const handleDeleteModel = (index: number) => {
    if (!confirm('Are you sure you want to delete this model?')) return;
    const newModels = [...schema.database.models];
    newModels.splice(index, 1);
    updateSchema({
      ...schema,
      database: {
        ...schema.database,
        models: newModels
      }
    });
  };
  const handleSaveModel = async (model: SchemaModel) => {
    const newModels = [...schema.database.models];
    if (editingModelIndex !== null && editingModelIndex >= 0) {
      newModels[editingModelIndex] = model;
    } else {
      newModels.push(model);
    }
    await updateSchema({
      ...schema,
      database: {
        ...schema.database,
        models: newModels
      }
    });
  };
  // --- Endpoint Management ---
  const handleAddEndpoint = () => {
    setEditingEndpointIndex(null);
    setCurrentEndpoint(null);
    setIsEndpointEditorOpen(true);
  };
  const handleEditEndpoint = (index: number) => {
    if (!schema.backend.endpoints[index]) return;
    setEditingEndpointIndex(index);
    setCurrentEndpoint(schema.backend.endpoints[index]);
    setIsEndpointEditorOpen(true);
  };
  const handleDeleteEndpoint = (index: number) => {
    if (!confirm('Are you sure you want to delete this endpoint?')) return;
    const newEndpoints = [...schema.backend.endpoints];
    newEndpoints.splice(index, 1);
    updateSchema({
      ...schema,
      backend: {
        ...schema.backend,
        endpoints: newEndpoints
      }
    });
  };
  const handleSaveEndpoint = async (endpoint: SchemaEndpoint) => {
    const newEndpoints = [...schema.backend.endpoints];
    if (editingEndpointIndex !== null && editingEndpointIndex >= 0) {
      newEndpoints[editingEndpointIndex] = endpoint;
    } else {
      newEndpoints.push(endpoint);
    }
    await updateSchema({
      ...schema,
      backend: {
        ...schema.backend,
        endpoints: newEndpoints
      }
    });
  };
  // --- Route Management ---
  const handleAddRoute = () => {
    setEditingRouteIndex(null);
    setCurrentRoute(null);
    setIsRouteEditorOpen(true);
  };
  const handleEditRoute = (index: number) => {
    if (!schema.navigation.routes[index]) return;
    setEditingRouteIndex(index);
    setCurrentRoute(schema.navigation.routes[index]);
    setIsRouteEditorOpen(true);
  };
  const handleDeleteRoute = (index: number) => {
    if (!confirm('Are you sure you want to delete this route?')) return;
    const newRoutes = [...schema.navigation.routes];
    newRoutes.splice(index, 1);
    updateSchema({
      ...schema,
      navigation: {
        ...schema.navigation,
        routes: newRoutes
      }
    });
  };
  const handleSaveRoute = async (route: SchemaRoute) => {
    const newRoutes = [...schema.navigation.routes];
    if (editingRouteIndex !== null && editingRouteIndex >= 0) {
      newRoutes[editingRouteIndex] = route;
    } else {
      newRoutes.push(route);
    }
    await updateSchema({
      ...schema,
      navigation: {
        ...schema.navigation,
        routes: newRoutes
      }
    });
  };
  // --- Component Management ---
  const handleAddComponent = () => {
    setEditingComponentIndex(null);
    setCurrentComponent(null);
    setIsComponentEditorOpen(true);
  };
  const handleEditComponent = (index: number) => {
    if (!schema.components[index]) return;
    setEditingComponentIndex(index);
    setCurrentComponent(schema.components[index]);
    setIsComponentEditorOpen(true);
  };
  const handleDeleteComponent = (index: number) => {
    if (!confirm('Are you sure you want to delete this component?')) return;
    const newComponents = [...schema.components];
    newComponents.splice(index, 1);
    updateSchema({
      ...schema,
      components: newComponents
    });
  };
  const handleSaveComponent = async (component: SchemaComponent) => {
    const newComponents = [...schema.components];
    if (editingComponentIndex !== null && editingComponentIndex >= 0) {
      newComponents[editingComponentIndex] = component;
    } else {
      newComponents.push(component);
    }
    await updateSchema({
      ...schema,
      components: newComponents
    });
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
  // --- Schema Intelligence Helper ---
  const getSchemaExplanation = (s: AppSchema) => {
    const targetNames = s.targets?.map(t => t.name).join(', ') || 'None';
    const constraintCount = s.constraints?.length || 0;
    const errorConstraints = s.constraints?.filter(c => c.severity === 'error').length || 0;
    return `The AI Architect is currently configured to target [${targetNames}]. It is enforcing ${constraintCount} architectural constraints (${errorConstraints} strict). The technology stack is locked to ${s.techStack.frontend.framework} (Frontend) and ${s.techStack.backend.runtime} (Backend).`;
  };
  const getSystemPromptPreview = (s: AppSchema) => {
    const constraintsText = s.constraints?.map(c => `- [${c.severity.toUpperCase()}] ${c.description}`).join('\n') || 'None';
    return `CONTEXT INJECTION:
Target Platforms: ${JSON.stringify(s.targets.map(t => t.name))}
ACTIVE CONSTRAINTS:
${constraintsText}
TECH STACK ENFORCEMENT:
- Frontend: ${s.techStack.frontend.framework}
- Backend: ${s.techStack.backend.runtime}
- Database: ${s.techStack.database.type}
DIRECTIVE:
You must generate code that strictly adheres to the above constraints.
Do not use libraries outside of the specified stack unless necessary.`;
  };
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
          <div className="flex items-center gap-2">
            {isSaving && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
            <Button
              size="sm"
              variant="secondary"
              onClick={handleScaffold}
              disabled={isScaffolding || isRefactoring}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isScaffolding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Hammer className="w-4 h-4" />}
              Scaffold Project
            </Button>
            {hasChanges && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  disabled={isRefactoring || isScaffolding}
                  title="Reset changes"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={handleRefactor}
                  disabled={isRefactoring || isScaffolding}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
                >
                  {isRefactoring ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Apply & Refactor
                </Button>
              </>
            )}
          </div>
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
          {/* Target Platforms (Interactive) */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-500" />
                <CardTitle className="text-base">Target Platforms</CardTitle>
              </div>
              <CardDescription>Toggle supported environments. The AI will adapt code generation accordingly.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {[
                  { id: 'web', icon: Globe, label: 'Web App' },
                  { id: 'ios', icon: Smartphone, label: 'iOS' },
                  { id: 'android', icon: Smartphone, label: 'Android' },
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'api', icon: Server, label: 'API Only' },
                ].map((platform) => {
                  const isSelected = schema.targets?.some(t => t.name === platform.id);
                  const Icon = platform.icon;
                  return (
                    <button
                      key={platform.id}
                      onClick={() => toggleTarget(platform.id as any)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition-all duration-200",
                        isSelected
                          ? "border-blue-500 bg-blue-500/5 text-blue-700 dark:text-blue-300"
                          : "border-muted bg-card hover:border-muted-foreground/50 text-muted-foreground"
                      )}
                    >
                      <Icon className={cn("w-5 h-5", isSelected ? "text-blue-500" : "opacity-50")} />
                      <span className="font-medium text-sm">{platform.label}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 ml-1 text-blue-500" />}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          {/* Architectural Constraints (Interactive) */}
          <Card className="border-red-500/10 bg-red-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <CardTitle className="text-base">Architectural Constraints</CardTitle>
              </div>
              <CardDescription>Define strict rules for the AI (e.g., "No external CSS libraries", "Must use PostgreSQL").</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* List Constraints */}
              <div className="space-y-2">
                {schema.constraints?.map((constraint, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-md border bg-background/80 backdrop-blur-sm shadow-sm">
                    <div className="flex items-start gap-3">
                      <Badge
                        variant={constraint.severity === 'error' ? 'destructive' : 'secondary'}
                        className="uppercase text-[10px] tracking-wider mt-0.5"
                      >
                        {constraint.severity}
                      </Badge>
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium capitalize flex items-center gap-2">
                          {constraint.type} Constraint
                        </div>
                        <p className="text-sm text-muted-foreground">{constraint.description}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-red-500"
                      onClick={() => removeConstraint(idx)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {(!schema.constraints || schema.constraints.length === 0) && (
                  <p className="text-sm text-muted-foreground italic px-2">No constraints defined.</p>
                )}
              </div>
              {/* Add Constraint Form */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-red-200/20">
                <Select
                  value={newConstraintType}
                  onValueChange={(v: any) => setNewConstraintType(v)}
                >
                  <SelectTrigger className="w-[140px] bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Describe constraint (e.g. 'Do not use jQuery')"
                  value={newConstraintDesc}
                  onChange={(e) => setNewConstraintDesc(e.target.value)}
                  className="flex-1 bg-background"
                  onKeyDown={(e) => e.key === 'Enter' && addConstraint()}
                />
                <Select
                  value={newConstraintSeverity}
                  onValueChange={(v: any) => setNewConstraintSeverity(v)}
                >
                  <SelectTrigger className="w-[110px] bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={addConstraint} size="icon" className="shrink-0 bg-red-600 hover:bg-red-700 text-white">
                  <Plus className="w-4 h-4" />
                </Button>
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layout className="w-5 h-5 text-blue-500" />
                  <CardTitle className="text-base">Navigation & Routes</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={handleAddRoute} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Route
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {schema.navigation.routes.map((route, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-md bg-muted/50 border text-sm group hover:bg-muted/80 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant="secondary" className="font-mono text-xs shrink-0">{route.path}</Badge>
                      <span className="font-medium truncate">{route.component}</span>
                      {route.label && <span className="text-muted-foreground text-xs hidden sm:inline-block">({route.label})</span>}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleEditRoute(idx)}
                      >
                        <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-red-500"
                        onClick={() => handleDeleteRoute(idx)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                {schema.navigation.routes.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground border rounded-lg border-dashed">
                    <Layout className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-sm">No routes defined.</p>
                    <Button variant="link" size="sm" onClick={handleAddRoute} className="mt-1">
                      Create your first route
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Components */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Box className="w-5 h-5 text-orange-500" />
                  <CardTitle className="text-base">Components</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={handleAddComponent} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Component
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {schema.components.map((comp, idx) => (
                  <div key={idx} className="p-3 rounded-md border bg-card hover:bg-accent/50 transition-colors group relative">
                    <div className="flex justify-between items-start mb-1">
                      <div className="font-medium">{comp.name}</div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleEditComponent(idx)}
                        >
                          <Pencil className="w-3 h-3 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 hover:text-red-500"
                          onClick={() => handleDeleteComponent(idx)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{comp.description}</p>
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
                  <div className="col-span-1 md:col-span-2 flex flex-col items-center justify-center py-8 text-center text-muted-foreground border rounded-lg border-dashed">
                    <Box className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-sm">No components defined.</p>
                    <Button variant="link" size="sm" onClick={handleAddComponent} className="mt-1">
                      Create your first component
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Backend Endpoints */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-green-500" />
                  <CardTitle className="text-base">Backend API</CardTitle>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (onRefactor) {
                        onRefactor("Analyze the frontend code to infer the backend API structure. Use the `infer_backend_requirements` tool, then update the App Schema's endpoints and models to match the frontend's expectations.");
                      }
                    }}
                    disabled={isRefactoring}
                    className="h-8 gap-1"
                  >
                    <Wand2 className="w-3.5 h-3.5" /> Infer from Frontend
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleAddEndpoint} className="h-8 gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Endpoint
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {schema.backend.endpoints.map((endpoint, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2 rounded-md border bg-muted/30 group hover:bg-muted/50 transition-colors">
                    <Badge className={`
                      ${endpoint.method === 'GET' ? 'bg-blue-500' :
                        endpoint.method === 'POST' ? 'bg-green-500' :
                        endpoint.method === 'DELETE' ? 'bg-red-500' : 'bg-yellow-500'}
                      text-white w-16 justify-center shrink-0 mt-0.5
                    `}>
                      {endpoint.method}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-sm mb-0.5">{endpoint.path}</div>
                      <p className="text-xs text-muted-foreground">{endpoint.description}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleEditEndpoint(idx)}
                      >
                        <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-red-500"
                        onClick={() => handleDeleteEndpoint(idx)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                {schema.backend.endpoints.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground border rounded-lg border-dashed">
                    <Server className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-sm">No endpoints defined.</p>
                    <Button variant="link" size="sm" onClick={handleAddEndpoint} className="mt-1">
                      Create your first endpoint
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Database Models */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-purple-500" />
                  <CardTitle className="text-base">Database Models</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={handleAddModel} className="h-8 gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Model
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {schema.database.models.map((model, idx) => (
                  <div key={idx} className="border rounded-lg overflow-hidden group">
                    <div className="bg-muted/50 px-3 py-2 border-b font-medium text-sm flex justify-between items-center">
                      <span>{model.name}</span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleEditModel(idx)}
                        >
                          <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 hover:text-red-500"
                          onClick={() => handleDeleteModel(idx)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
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
                  <div className="col-span-1 md:col-span-2 flex flex-col items-center justify-center py-8 text-center text-muted-foreground border rounded-lg border-dashed">
                    <Database className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-sm">No models defined.</p>
                    <Button variant="link" size="sm" onClick={handleAddModel} className="mt-1">
                      Create your first model
                    </Button>
                  </div>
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
          {/* Schema Intelligence */}
          <Card className="border-indigo-500/30 bg-indigo-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-500" />
                <CardTitle className="text-base">Schema Intelligence</CardTitle>
              </div>
              <CardDescription>How this blueprint drives the AI Architect</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500" />
                  Generation Strategy
                </h4>
                <p className="text-sm text-muted-foreground bg-background/50 p-3 rounded-md border">
                  {getSchemaExplanation(schema)}
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4 text-orange-500" />
                  System Prompt Preview
                </h4>
                <div className="rounded-md overflow-hidden border">
                  <SyntaxHighlighter
                    language="markdown"
                    style={vscDarkPlus}
                    customStyle={{ margin: 0, padding: '1rem', fontSize: '0.8rem' }}
                  >
                    {getSystemPromptPreview(schema)}
                  </SyntaxHighlighter>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
      <ModelEditorDialog
        open={isModelEditorOpen}
        onOpenChange={setIsModelEditorOpen}
        initialModel={currentModel}
        onSave={handleSaveModel}
      />
      <EndpointEditorDialog
        open={isEndpointEditorOpen}
        onOpenChange={setIsEndpointEditorOpen}
        initialEndpoint={currentEndpoint}
        onSave={handleSaveEndpoint}
      />
      <RouteEditorDialog
        open={isRouteEditorOpen}
        onOpenChange={setIsRouteEditorOpen}
        initialRoute={currentRoute}
        onSave={handleSaveRoute}
      />
      <ComponentEditorDialog
        open={isComponentEditorOpen}
        onOpenChange={setIsComponentEditorOpen}
        initialComponent={currentComponent}
        onSave={handleSaveComponent}
      />
    </div>
  );
}