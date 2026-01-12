import React, { useState, useEffect } from 'react';
import { Save, Cpu, Shield, Zap, Lock, Github } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { MODELS, chatService } from '@/lib/chat';
export function SettingsPage() {
  const [defaultModel, setDefaultModel] = useState('google-ai-studio/gemini-2.5-flash');
  const [autoSave, setAutoSave] = useState(true);
  const [telemetry, setTelemetry] = useState(false);
  // Safety Settings
  const [strictMode, setStrictMode] = useState(true);
  const [maxSteps, setMaxSteps] = useState(50);
  const [allowExternal, setAllowExternal] = useState(false);
  // Integrations
  const [githubToken, setGithubToken] = useState('');
  useEffect(() => {
    const savedModel = localStorage.getItem('aether_default_model');
    if (savedModel) setDefaultModel(savedModel);
    const savedAutoSave = localStorage.getItem('aether_autosave');
    if (savedAutoSave) setAutoSave(savedAutoSave === 'true');
    // Load current session settings if available
    const loadSessionSettings = async () => {
      try {
        const response = await chatService.getMessages();
        if (response.success && response.data) {
          if (response.data.safetySettings) {
            setStrictMode(response.data.safetySettings.strictMode);
            setMaxSteps(response.data.safetySettings.maxStepsPerSession);
            setAllowExternal(response.data.safetySettings.allowExternalRequests);
          }
          if (response.data.userSettings?.gitHubToken) {
            setGithubToken(response.data.userSettings.gitHubToken);
          }
        }
      } catch (e) {
        console.error("Failed to load session settings", e);
      }
    };
    loadSessionSettings();
  }, []);
  const handleSave = async () => {
    localStorage.setItem('aether_default_model', defaultModel);
    localStorage.setItem('aether_autosave', String(autoSave));
    try {
      // Update backend settings
      await chatService.updateProjectSettings(undefined, {
        strictMode,
        maxStepsPerSession: maxSteps,
        allowExternalRequests: allowExternal
      }, {
        gitHubToken: githubToken
      });
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings to session');
    }
  };
  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your AI preferences, safety guardrails, and application configuration.
          </p>
        </div>
        <div className="grid gap-6">
          {/* AI Configuration */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-500" />
                <CardTitle>AI Configuration</CardTitle>
              </div>
              <CardDescription>
                Configure the default AI model used for new projects.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="model">Default Model</Label>
                <Select value={defaultModel} onValueChange={setDefaultModel}>
                  <SelectTrigger id="model">
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {MODELS.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  This model will be selected by default when you create a new project.
                </p>
              </div>
            </CardContent>
          </Card>
          {/* Integrations */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Github className="w-5 h-5 text-gray-900 dark:text-white" />
                <CardTitle>Integrations</CardTitle>
              </div>
              <CardDescription>
                Connect external services to enhance the AI's capabilities.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="github-token">GitHub Personal Access Token</Label>
                <Input
                  id="github-token"
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_..."
                />
                <p className="text-xs text-muted-foreground">
                  Providing a token increases API rate limits when using the "Learn Repository" feature.
                  The token is stored securely in your session state.
                </p>
              </div>
            </CardContent>
          </Card>
          {/* Safety & Guardrails */}
          <Card className="border-orange-500/20 bg-orange-500/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                <CardTitle>Safety & Guardrails</CardTitle>
              </div>
              <CardDescription>
                Configure constraints to prevent abuse, limit costs, and ensure secure code generation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Strict Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Enforce strict scope limits and security validation on generated code.
                  </p>
                </div>
                <Switch
                  checked={strictMode}
                  onCheckedChange={setStrictMode}
                />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label className="text-base">Session Step Limit</Label>
                  <span className="text-sm font-medium">{maxSteps} steps</span>
                </div>
                <Slider
                  value={[maxSteps]}
                  onValueChange={(vals) => setMaxSteps(vals[0])}
                  min={10}
                  max={200}
                  step={10}
                  className="py-4"
                />
                <p className="text-xs text-muted-foreground">
                  Limits the number of AI interactions per session to control costs and prevent infinite loops.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="space-y-0.5">
                  <Label className="text-base">Allow External Requests</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow the AI to browse the web (Web Search tool). Disabled in Strict Mode by default.
                  </p>
                </div>
                <Switch
                  checked={allowExternal}
                  onCheckedChange={setAllowExternal}
                  disabled={strictMode} // Force disabled if strict mode is on, or handle logic differently
                />
              </div>
            </CardContent>
          </Card>
          {/* Editor Preferences */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                <CardTitle>Editor Preferences</CardTitle>
              </div>
              <CardDescription>
                Customize your coding environment experience.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Auto-save Projects</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically save session state locally.
                  </p>
                </div>
                <Switch
                  checked={autoSave}
                  onCheckedChange={setAutoSave}
                />
              </div>
            </CardContent>
          </Card>
          {/* Privacy & Data */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-500" />
                <CardTitle>Privacy & Data</CardTitle>
              </div>
              <CardDescription>
                Manage how your data is handled.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Anonymous Telemetry</Label>
                  <p className="text-sm text-muted-foreground">
                    Help improve KumulCode by sending anonymous usage data.
                  </p>
                </div>
                <Switch
                  checked={telemetry}
                  onCheckedChange={setTelemetry}
                  disabled
                />
              </div>
            </CardContent>
          </Card>
          <div className="flex justify-end">
            <Button onClick={handleSave} className="gap-2 bg-blue-600 hover:bg-blue-700">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}