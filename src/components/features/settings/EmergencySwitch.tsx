'use client'

import { AlertTriangle } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { useEmergencyMode, useToggleEmergency } from '@/hooks/useEmergencyMode'

export function EmergencySwitch() {
    const { toast } = useToast()
    const { data, isLoading } = useEmergencyMode()
    const toggleEmergency = useToggleEmergency()

    const isEnabled = data?.enabled || false

    function handleToggle(checked: boolean) {
        toggleEmergency.mutate(checked, {
            onSuccess: (result) => {
                if ('error' in result && result.error) {
                    toast({ variant: 'destructive', title: 'Error', description: result.error })
                } else {
                    toast({
                        title: checked ? '⚠️ Emergency Mode ACTIVATED' : '✅ Emergency Mode Deactivated',
                        description: checked
                            ? 'AI Voice Agent is now DISABLED. All incoming calls will be rejected.'
                            : 'AI Voice Agent is now operational.',
                        variant: checked ? 'destructive' : 'default',
                    })
                }
            },
            onError: (error) => {
                toast({ variant: 'destructive', title: 'Error', description: error.message })
            },
        })
    }

    return (
        <Card className={isEnabled ? 'border-destructive bg-destructive/5' : ''}>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <AlertTriangle className={`h-5 w-5 ${isEnabled ? 'text-destructive' : 'text-muted-foreground'}`} />
                    <CardTitle>Emergency Mode</CardTitle>
                </div>
                <CardDescription>
                    Instantly disable the AI Voice Agent during a technical failure or capacity crisis.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <div className="text-sm font-medium">
                            {isEnabled ? 'AI Agent is DISABLED' : 'AI Agent is operational'}
                        </div>
                        <div className="text-sm text-muted-foreground">
                            {isEnabled
                                ? 'Toggle OFF to resume normal operations'
                                : 'Toggle ON to stop all AI processing immediately'}
                        </div>
                    </div>
                    <Switch
                        checked={isEnabled}
                        onCheckedChange={handleToggle}
                        disabled={isLoading || toggleEmergency.isPending}
                        className={isEnabled ? 'data-[state=checked]:bg-destructive' : ''}
                    />
                </div>
            </CardContent>
        </Card>
    )
}
