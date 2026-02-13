import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getEmergencyMode, toggleEmergencyMode } from '@/actions/config'

export function useEmergencyMode() {
    return useQuery({
        queryKey: ['config', 'emergency'],
        queryFn: getEmergencyMode,
        // Refetch periodically to keep banner in sync across tabs
        refetchInterval: 30000,
    })
}

export function useToggleEmergency() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (enabled: boolean) => toggleEmergencyMode(enabled),
        // Optimistic Update for instant feedback
        onMutate: async (newValue) => {
            await qc.cancelQueries({ queryKey: ['config', 'emergency'] })
            const previous = qc.getQueryData(['config', 'emergency'])
            qc.setQueryData(['config', 'emergency'], { enabled: newValue })
            return { previous }
        },
        onError: (_err, _newVal, context) => {
            // Rollback on error
            qc.setQueryData(['config', 'emergency'], context?.previous)
        },
        onSettled: () => {
            qc.invalidateQueries({ queryKey: ['config'] })
        },
    })
}
