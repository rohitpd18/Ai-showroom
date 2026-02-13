import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    getBookings,
    getTodaysBookings,
    updateBookingStatus,
    cancelBooking,
    type Booking,
} from '@/actions/bookings'

export function useBookings() {
    return useQuery({
        queryKey: ['bookings'],
        queryFn: () => getBookings(),
    })
}

export function useTodaysBookings() {
    return useQuery({
        queryKey: ['bookings', 'today'],
        queryFn: () => getTodaysBookings(),
    })
}

export function useUpdateBookingStatus() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({
            bookingId,
            status
        }: {
            bookingId: string
            status: Booking['status']
        }) => updateBookingStatus(bookingId, status),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['bookings'] })
        },
    })
}

export function useCancelBooking() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (bookingId: string) => cancelBooking(bookingId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['bookings'] })
        },
    })
}
