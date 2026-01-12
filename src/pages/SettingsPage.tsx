import React, { useState, useEffect } from 'react';
import { Save, Cpu, Shield, Zap } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { MODELS } from '@/lib/chat';
export function SettingsPage() {
  const [defaultModel, setDefaultModel] = useState('google-ai-studio/gemini-2.5-flash');
  const [autoSave, setAutoSave] = useState(true);
  const [telemetry, setTelemetry] = useState(false);
  useEffect(() => {
    const savedModel = localStorage.getItem('aether_default_model');
    if (savedModel) setDefaultModel(savedModel);
    const savedAutoSave = localStorage.getItem('aether_autosave');
    if (savedAutoSave) setAutoSave(savedAutoSave === 'true');
  }, []);
  const handleSave = () => {
    localStorage.setItem('aether_default_model', defaultModel);
    localStorage.setItem('aether_autosave', String(autoSave));
    toast.success('Settings saved successfully');
  };
  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your AI preferences and application configuration.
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
                    Help improve Aether by sending anonymous usage data.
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