import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getDriverForCurrentUser } from '@/actions/drivers'

export default async function Home() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    // Not logged in - redirect to login
    redirect('/login')
  }

  // Task 1.4: Check if user is a driver and redirect accordingly
  const driverResult = await getDriverForCurrentUser()
  
  if (driverResult.data) {
    // User is a driver - redirect to driver view
    redirect('/driver')
  } else {
    // User is a manager/admin - redirect to dashboard
    redirect('/bookings')
  }
}
