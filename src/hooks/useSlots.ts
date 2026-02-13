import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSlots, upsertSlotCapacity, upsertBulkSlots, deleteSlot } from '@/actions/slots'

export function useSlots(startDate: string, endDate: string) {
    return useQuery({
        queryKey: ['slots', startDate, endDate],
        queryFn: () => getSlots(startDate, endDate),
    })
}

export function useUpsertSlot() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ date, capacity }: { date: string; capacity: number }) =>
            upsertSlotCapacity(date, capacity),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
    })
}

export function useBulkUpsertSlots() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ startDate, endDate, capacity }: { startDate: string; endDate: string; capacity: number }) =>
            upsertBulkSlots(startDate, endDate, capacity),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
    })
}

export function useDeleteSlot() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: string) => deleteSlot(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
    })
}
