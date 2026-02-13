import { getSystemPrompt } from '@/actions/config'
import { SystemPromptForm } from '@/components/features/settings/SystemPromptForm'
import { defaultSystemPrompt } from '@/lib/vapi'

export default async function VoiceSettingsPage() {
  const { data: storedPrompt } = await getSystemPrompt()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Voice Settings</h2>
        <p className="text-muted-foreground">
          Configure the AI assistant&apos;s persona and logic for outbound calls.
        </p>
      </div>
      <div className="mx-auto max-w-6xl">
        <SystemPromptForm initialData={{
          prompt: storedPrompt?.prompt || defaultSystemPrompt,
          inboundPrompt: storedPrompt?.inboundPrompt || '',
          useDualPrompts: storedPrompt?.useDualPrompts || false
        }} />
      </div>
    </div>
  )
}
