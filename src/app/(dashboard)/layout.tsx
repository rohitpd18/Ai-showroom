import { createSupabaseServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { GlobalBanner } from '@/components/layout/GlobalBanner'
import { Sidebar, MobileSidebar } from '@/components/features/dashboard/Sidebar'
import { DashboardShell } from '@/components/features/dashboard/DashboardShell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createSupabaseServerClient()
  
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <GlobalBanner />
      <DashboardShell
        sidebar={<Sidebar className="h-full" />}
        mainPanel={children}
        mobileHeader={
          <div className="flex items-center gap-4">
            <MobileSidebar />
            <span className="font-semibold">AI Showroom</span>
          </div>
        }
      />
    </div>
  )
}
