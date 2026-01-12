import React from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
// @ts-expect-error - Type definitions for styles might be missing or path resolution issues
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Database, Layout, Server, Box, Activity, Code, Cloud, Cpu } from 'lucide-react';
import type { AppSchema } from '../../../worker/types';
interface SchemaViewerProps {
  schema?: AppSchema;
}
export function SchemaViewer({ schema }: SchemaViewerProps) {
  if (!schema) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center space-y-2">
          <Activity className="w-12 h-12 mx-auto opacity-20" />
          <p>No schema defined yet.</p>
          <p className="text-xs">Ask Aether to plan your app architecture.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b bg-muted/20">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              {schema.metadata.name}
              <Badge variant="outline" className="text-xs font-normal">v{schema.metadata.version}</Badge>
            </h2>
            <p className="text-sm text-muted-foreground">{schema.metadata.description}</p>
          </div>
        </div>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="grid gap-6 max-w-5xl mx-auto pb-8">
          {/* Tech Stack Card */}
          <Card className="border-indigo-500/20 bg-indigo-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-500" />
                <CardTitle className="text-base">Technology Stack</CardTitle>
              </div>
              <CardDescription>Architectural decisions and framework choices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Frontend */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Code className="w-4 h-4" /> Frontend
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium">{schema.techStack?.frontend?.framework || 'React'}</div>
                    <div className="text-xs text-muted-foreground">
                      {schema.techStack?.frontend?.language || 'TypeScript'} • {schema.techStack?.frontend?.styling || 'Tailwind'}
                    </div>
                  </div>
                </div>
                {/* Backend */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Server className="w-4 h-4" /> Backend
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium">{schema.techStack?.backend?.runtime || 'Node.js'}</div>
                    <div className="text-xs text-muted-foreground">
                      {schema.techStack?.backend?.framework || 'Hono'} • {schema.techStack?.backend?.type || 'Serverless'}
                    </div>
                  </div>
                </div>
                {/* Database */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Database className="w-4 h-4" /> Database
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium">{schema.techStack?.database?.type || 'SQLite'}</div>
                    <div className="text-xs text-muted-foreground">
                      ORM: {schema.techStack?.database?.orm || 'Drizzle'}
                    </div>
                  </div>
                </div>
                {/* Infrastructure */}
                <div className="p-3 rounded-lg bg-background/50 border space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Cloud className="w-4 h-4" /> Infrastructure
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium">{schema.techStack?.infrastructure?.provider || 'Cloudflare'}</div>
                    <div className="text-xs text-muted-foreground">
                      Type: {schema.techStack?.infrastructure?.type || 'Edge'}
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