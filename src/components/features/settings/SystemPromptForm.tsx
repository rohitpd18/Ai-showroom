'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { updateSystemPrompt } from '@/actions/config'
import { useToast } from "@/hooks/use-toast"
import { Loader2, Plus } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface SystemPromptFormProps {
  initialData: {
    prompt: string
    inboundPrompt: string
    useDualPrompts: boolean
  }
}

const AVAILABLE_VARIABLES = [
  { label: 'Customer Name', value: '{{customerName}}' },
  { label: 'Phone Number', value: '{{customerPhone}}' },
  { label: 'Vehicle Details', value: '{{vehicleDetails}}' },
  { label: 'Custom Context', value: '{{customContext}}' },
]

export function SystemPromptForm({ initialData }: SystemPromptFormProps) {
  const { toast } = useToast()
  const [prompt, setPrompt] = useState(initialData.prompt)
  const [inboundPrompt, setInboundPrompt] = useState(initialData.inboundPrompt)
  const [useDualPrompts, setUseDualPrompts] = useState(initialData.useDualPrompts)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    startTransition(async () => {
      const result = await updateSystemPrompt({ 
        prompt, 
        inboundPrompt: useDualPrompts ? inboundPrompt : undefined,
        useDualPrompts 
      })
      
      if (result.error) {
        toast({ variant: 'destructive', title: 'Error', description: result.error })
      } else {
        toast({ title: 'Success', description: 'System prompt configuration updated successfully' })
      }
    })
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast({ 
      title: "Copied!",
      description: `${label} variable copied to clipboard.` 
    })
  }

  // Removed drag handlers as per user request to switch to copy-only interaction.

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      {/* Main Configuration */}
      <Card className="md:col-span-3">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>System Prompt Configuration</CardTitle>
              <CardDescription>
                Define the persona and instructions for the AI voice assistant.
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Switch 
                id="dual-mode" 
                checked={useDualPrompts}
                onCheckedChange={setUseDualPrompts}
              />
              <Label htmlFor="dual-mode">Separate Inbound/Outbound</Label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {useDualPrompts ? (
              <Tabs defaultValue="outbound">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="outbound">Outbound Prompt</TabsTrigger>
                  <TabsTrigger value="inbound">Inbound Prompt</TabsTrigger>
                </TabsList>
                <TabsContent value="outbound" className="space-y-2">
                  <p className="text-sm text-muted-foreground">Used for campaign calls initiated by the system.</p>
                  <Textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="min-h-[400px] font-mono text-sm leading-relaxed"
                    placeholder="You are an outbound sales assistant..."
                  />
                </TabsContent>
                <TabsContent value="inbound" className="space-y-2">
                  <p className="text-sm text-muted-foreground">Used for incoming customer calls.</p>
                  <Textarea
                    value={inboundPrompt}
                    onChange={(e) => setInboundPrompt(e.target.value)}
                    className="min-h-[400px] font-mono text-sm leading-relaxed"
                    placeholder="You are a customer service receptionist..."
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="space-y-2">
                 <p className="text-sm text-muted-foreground">Default prompt used for all calls.</p>
                 <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[400px] font-mono text-sm leading-relaxed"
                  placeholder="You are a helpful assistant..."
                />
              </div>
            )}
            
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Configuration
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sidebar: Variables */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-sm">Available Variables</CardTitle>
          <CardDescription className="text-xs">
            Click to copy variable to clipboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {AVAILABLE_VARIABLES.map((v) => (
            <div key={v.value}>
                <Button
                variant="outline"
                size="sm"
                className="w-full justify-start text-xs font-mono mb-2"
                onClick={() => copyToClipboard(v.value, v.label)}
                type="button" // Prevent form submission
                >
                <Plus className="mr-2 h-3 w-3" />
                {v.label}
                </Button>
            </div>
          ))}
          <div className="mt-4 p-3 bg-muted rounded-md text-xs text-muted-foreground">
            <p className="font-semibold mb-1">How to use</p>
            <p>Click a variable to copy it, then paste it into the prompt text area.</p>
            <p className="mt-2 text-[10px] text-muted-foreground/60">
                Example: &quot;Hi {'{{customerName}}'}, how are you?&quot;
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
