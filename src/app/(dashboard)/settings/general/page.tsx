import { EmergencySwitch } from '@/components/features/settings/EmergencySwitch'

export default function GeneralSettingsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">General Settings</h2>
                <p className="text-muted-foreground">
                    Configure global system settings and emergency controls.
                </p>
            </div>
            <div className="max-w-2xl">
                <EmergencySwitch />
            </div>
        </div>
    )
}
