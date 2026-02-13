import { createSupabaseServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Task 1.3: Auth protection - redirect to login if unauthenticated
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal shell for driver - no sidebar */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center px-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">🚗 AI Showroom</span>
            <span className="text-sm text-muted-foreground">Driver</span>
          </div>
        </div>
      </header>
      <main className="container px-4 py-6">
        {children}
      </main>
    </div>
  )
}
