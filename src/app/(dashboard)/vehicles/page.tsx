import { Suspense } from 'react'
import { getVehicles } from '@/actions/vehicles'
import { VehicleManagement } from '@/components/features/vehicles/VehicleManagement'
import { Skeleton } from '@/components/ui/skeleton'

export default async function VehiclesPage() {
    const { data: vehicles, error } = await getVehicles()

    if (error) {
        return <div className="p-4 text-red-500">Error loading vehicles: {error}</div>
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Vehicles</h2>
            </div>
            <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
                <VehicleManagement initialVehicles={vehicles || []} />
            </Suspense>
        </div>
    )
}
