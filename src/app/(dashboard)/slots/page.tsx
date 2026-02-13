import { SlotConfigForm } from "@/components/features/settings/SlotConfigForm"

export default function SlotsSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Service Slot Configuration</h2>
        <p className="text-muted-foreground">
          Manage daily service capacities and availability.
        </p>
      </div>
      <div className="mx-auto max-w-4xl">
        <SlotConfigForm />
      </div>
    </div>
  )
}
