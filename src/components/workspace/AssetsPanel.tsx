import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Wand2, LayoutTemplate, Copy, Check, Image as ImageIcon, RefreshCw, ExternalLink, Download } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
export function AssetsPanel() {
  const [activeTab, setActiveTab] = useState('ai');
  // AI Generator State
  const [prompt, setPrompt] = useState('');
  const [aiWidth, setAiWidth] = useState(800);
  const [aiHeight, setAiHeight] = useState(600);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [seed, setSeed] = useState(Math.floor(Math.random() * 1000));
  // Wireframe State
  const [wfWidth, setWfWidth] = useState(600);
  const [wfHeight, setWfHeight] = useState(400);
  const [wfText, setWfText] = useState('Placeholder');
  const [wfBgColor, setWfBgColor] = useState('#e2e8f0');
  const [wfTextColor, setWfTextColor] = useState('#475569');
  // Copy State
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedJsx, setCopiedJsx] = useState(false);
  const handleGenerateAI = () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }
    setIsGenerating(true);
    // Update seed to force refresh if prompt is same
    const newSeed = Math.floor(Math.random() * 10000);
    setSeed(newSeed);
    const encodedPrompt = encodeURIComponent(prompt.trim());
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${aiWidth}&height=${aiHeight}&nologo=true&seed=${newSeed}`;
    // Preload image to check when it's ready
    const img = new Image();
    img.src = url;
    img.onload = () => {
      setGeneratedUrl(url);
      setIsGenerating(false);
    };
    img.onerror = () => {
      toast.error("Failed to generate image");
      setIsGenerating(false);
    };
  };
  const getWireframeUrl = () => {
    const bg = wfBgColor.replace('#', '');
    const text = wfTextColor.replace('#', '');
    const encodedText = encodeURIComponent(wfText);
    return `https://placehold.co/${wfWidth}x${wfHeight}/${bg}/${text}?text=${encodedText}`;
  };
  const copyToClipboard = (text: string, type: 'url' | 'jsx') => {
    navigator.clipboard.writeText(text);
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } else {
      setCopiedJsx(true);
      setTimeout(() => setCopiedJsx(false), 2000);
    }
    toast.success(`Copied ${type.toUpperCase()} to clipboard`);
  };
  const wireframeUrl = getWireframeUrl();
  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b bg-muted/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Assets Manager</h2>
            <p className="text-xs text-muted-foreground">Generate and manage visual assets</p>
          </div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ai" className="text-xs">
              <Wand2 className="w-3.5 h-3.5 mr-2" />
              AI Generator
            </TabsTrigger>
            <TabsTrigger value="wireframe" className="text-xs">
              <LayoutTemplate className="w-3.5 h-3.5 mr-2" />
              Wireframe
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 max-w-3xl mx-auto pb-8">
          {activeTab === 'ai' ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Generate Image</CardTitle>
                  <CardDescription>Create unique images using AI (via Pollinations.ai)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="prompt">Prompt</Label>
                    <div className="flex gap-2">
                      <Input 
                        id="prompt" 
                        placeholder="A futuristic city with neon lights..." 
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGenerateAI()}
                      />
                      <Button onClick={handleGenerateAI} disabled={isGenerating} className="bg-purple-600 hover:bg-purple-700 text-white">
                        {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Width</Label>
                        <span className="text-xs text-muted-foreground">{aiWidth}px</span>
                      </div>
                      <Slider 
                        value={[aiWidth]} 
                        min={64} 
                        max={1920} 
                        step={8} 
                        onValueChange={(v) => setAiWidth(v[0])} 
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Height</Label>
                        <span className="text-xs text-muted-foreground">{aiHeight}px</span>
                      </div>
                      <Slider 
                        value={[aiHeight]} 
                        min={64} 
                        max={1080} 
                        step={8} 
                        onValueChange={(v) => setAiHeight(v[0])} 
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              {generatedUrl && (
                <Card className="overflow-hidden border-purple-500/20">
                  <div className="aspect-video w-full bg-muted/50 relative flex items-center justify-center overflow-hidden">
                    {isGenerating ? (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <RefreshCw className="w-8 h-8 animate-spin" />
                        <span className="text-sm">Generating...</span>
                      </div>
                    ) : (
                      <img 
                        src={generatedUrl} 
                        alt={prompt} 
                        className="w-full h-full object-contain bg-[url('/grid-pattern.svg')]" 
                      />
                    )}
                  </div>
                  <CardFooter className="bg-muted/30 p-3 flex gap-2 justify-end">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => copyToClipboard(generatedUrl, 'url')}
                      className="text-xs h-8"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                      Copy URL
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => copyToClipboard(`<img src="${generatedUrl}" alt="${prompt}" className="rounded-lg shadow-md" />`, 'jsx')}
                      className="text-xs h-8"
                    >
                      {copiedJsx ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Code className="w-3.5 h-3.5 mr-1.5" />}
                      Copy JSX
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => window.open(generatedUrl, '_blank')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </CardFooter>
                </Card>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Wireframe Generator</CardTitle>
                  <CardDescription>Create placeholder images for layout prototyping (via Placehold.co)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Width</Label>
                      <Input 
                        type="number" 
                        value={wfWidth} 
                        onChange={(e) => setWfWidth(Number(e.target.value))} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Height</Label>
                      <Input 
                        type="number" 
                        value={wfHeight} 
                        onChange={(e) => setWfHeight(Number(e.target.value))} 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Text Label</Label>
                    <Input 
                      value={wfText} 
                      onChange={(e) => setWfText(e.target.value)} 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Background Color</Label>
                      <div className="flex gap-2">
                        <Input 
                          type="color" 
                          value={wfBgColor} 
                          onChange={(e) => setWfBgColor(e.target.value)} 
                          className="w-10 h-10 p-1 shrink-0"
                        />
                        <Input 
                          value={wfBgColor} 
                          onChange={(e) => setWfBgColor(e.target.value)} 
                          className="font-mono"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Text Color</Label>
                      <div className="flex gap-2">
                        <Input 
                          type="color" 
                          value={wfTextColor} 
                          onChange={(e) => setWfTextColor(e.target.value)} 
                          className="w-10 h-10 p-1 shrink-0"
                        />
                        <Input 
                          value={wfTextColor} 
                          onChange={(e) => setWfTextColor(e.target.value)} 
                          className="font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden border-muted">
                <div className="aspect-video w-full bg-muted/50 relative flex items-center justify-center overflow-hidden p-4">
                  <img 
                    src={wireframeUrl} 
                    alt="Wireframe Preview" 
                    className="max-w-full max-h-full object-contain shadow-sm" 
                  />
                </div>
                <CardFooter className="bg-muted/30 p-3 flex gap-2 justify-end">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(wireframeUrl, 'url')}
                    className="text-xs h-8"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                    Copy URL
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(`<img src="${wireframeUrl}" alt="${wfText}" />`, 'jsx')}
                    className="text-xs h-8"
                  >
                    {copiedJsx ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Code className="w-3.5 h-3.5 mr-1.5" />}
                    Copy JSX
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8"
                    onClick={() => window.open(wireframeUrl, '_blank')}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
function Code({ className, ...props }: React.HTMLAttributes<SVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}