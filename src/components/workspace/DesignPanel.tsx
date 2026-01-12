import React, { useState, useEffect, useMemo } from 'react';
import { Palette, Save, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useVirtualFS } from '@/lib/virtual-fs';
import { parseTheme, updateThemeCss, hexToHsl, hslToHex, THEME_VARS } from '@/lib/theme-utils';
import { toast } from 'sonner';
import { chatService } from '@/lib/chat';
export function DesignPanel() {
  const files = useVirtualFS(s => s.files);
  const updateFileContent = useVirtualFS(s => s.updateFileContent);
  const [cssFileId, setCssFileId] = useState<string | null>(null);
  const [themeValues, setThemeValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  // Find the CSS file (index.css or global.css)
  useEffect(() => {
    const found = Object.values(files).find(f => 
      (f.name === 'index.css' || f.name === 'global.css' || f.name === 'globals.css') && 
      f.type === 'file'
    );
    if (found) {
      setCssFileId(found.id);
      const parsed = parseTheme(found.content || '');
      setThemeValues(parsed);
    }
  }, [files]);
  const handleColorChange = (key: string, hex: string) => {
    const hsl = hexToHsl(hex);
    setThemeValues(prev => ({ ...prev, [key]: hsl }));
  };
  const handleRadiusChange = (value: number[]) => {
    setThemeValues(prev => ({ ...prev, '--radius': `${value[0]}rem` }));
  };
  const handleSave = async () => {
    if (!cssFileId) return;
    setIsSaving(true);
    try {
      const currentCss = files[cssFileId]?.content || '';
      const newCss = updateThemeCss(currentCss, themeValues);
      // Update local state
      updateFileContent(cssFileId, newCss);
      // Sync to backend
      await chatService.syncFiles({
        ...files,
        [cssFileId]: { ...files[cssFileId], content: newCss }
      });
      toast.success('Theme updated successfully');
    } catch (error) {
      console.error('Failed to save theme:', error);
      toast.error('Failed to save theme changes');
    } finally {
      setIsSaving(false);
    }
  };
  const handleReset = () => {
    if (!cssFileId) return;
    const parsed = parseTheme(files[cssFileId]?.content || '');
    setThemeValues(parsed);
    toast.info('Changes reset to last saved state');
  };
  if (!cssFileId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
        <AlertCircle className="w-12 h-12 mb-4 opacity-20" />
        <h3 className="text-lg font-medium text-foreground">No CSS File Found</h3>
        <p className="text-sm mt-2 max-w-xs">
          We couldn't find <code>index.css</code> or <code>global.css</code> in your project. 
          Ask the AI to create a global stylesheet to enable visual editing.
        </p>
      </div>
    );
  }
  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b bg-muted/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-pink-500/10 rounded-lg text-pink-500">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Design System</h2>
            <p className="text-xs text-muted-foreground">Visually edit your app's theme</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} disabled={isSaving}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isSaving} className="bg-pink-600 hover:bg-pink-700 text-white">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="grid gap-6 max-w-3xl mx-auto pb-8">
          {/* Colors Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Color Palette</CardTitle>
              <CardDescription>Customize the core colors of your application.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {THEME_VARS.filter(v => v.type === 'color').map((variable) => {
                  const currentValue = themeValues[variable.name] || '0 0% 100%';
                  const currentHex = hslToHex(currentValue);
                  return (
                    <div key={variable.name} className="flex items-center gap-3 p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                      <div className="relative shrink-0">
                        <Input
                          type="color"
                          value={currentHex}
                          onChange={(e) => handleColorChange(variable.name, e.target.value)}
                          className="w-10 h-10 p-0.5 rounded-md cursor-pointer border-0"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Label className="text-sm font-medium cursor-pointer block truncate" title={variable.label}>
                          {variable.label}
                        </Label>
                        <div className="text-xs text-muted-foreground font-mono truncate">
                          {variable.name}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          {/* Typography & Shape Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Shape & Form</CardTitle>
              <CardDescription>Adjust global border radius and spacing.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Border Radius</Label>
                  <span className="text-sm font-mono text-muted-foreground">
                    {themeValues['--radius'] || '0.5rem'}
                  </span>
                </div>
                <Slider
                  value={[parseFloat(themeValues['--radius'] || '0.5')]}
                  min={0}
                  max={2}
                  step={0.1}
                  onValueChange={handleRadiusChange}
                  className="py-4"
                />
                <div className="flex justify-between text-xs text-muted-foreground px-1">
                  <span>Square</span>
                  <span>Rounded</span>
                  <span>Pill</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}