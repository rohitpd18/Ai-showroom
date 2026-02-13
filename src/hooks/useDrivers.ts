import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    getDrivers,
    createDriver,
    updateDriver,
    updateDriverStatus,
    deleteDriver
} from '@/actions/drivers'

export function useDrivers() {
    return useQuery({
        queryKey: ['drivers'],
        queryFn: () => getDrivers(),
    })
}

export function useCreateDriver() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: { name: string; phone: string }) => createDriver(data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
    })
}

export function useUpdateDriver() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: { name?: string; phone?: string } }) =>
            updateDriver(id, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
    })
}

export function useUpdateDriverStatus() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, status }: { id: string; status: 'available' | 'busy' | 'offline' }) =>
            updateDriverStatus(id, status),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
    })
}

export function useDeleteDriver() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: string) => deleteDriver(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
    })
}
