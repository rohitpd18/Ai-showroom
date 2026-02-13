'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calendar, Car, Menu, Phone, Settings, Users, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { useState } from 'react'

const navItems = [
  { href: '/bookings', label: 'Bookings', icon: Calendar },
  { href: '/drivers', label: 'Drivers', icon: Users },
  { href: '/vehicles', label: 'Vehicles', icon: Car },
  { href: '/slots', label: 'Slots', icon: Calendar },
  { href: '/outbound', label: 'Campaigns', icon: Phone },
  { href: '/settings/general', label: 'Settings', icon: Settings },
  { href: '/settings/voice', label: 'Voice Settings', icon: Phone },
  { href: '/outbound/logs', label: 'Call Logs', icon: FileText },
]

interface SidebarProps {
  className?: string
}

function NavLink({ 
  href, 
  label, 
  icon: Icon, 
  isActive,
  collapsed 
}: { 
  href: string
  label: string
  icon: typeof Calendar
  isActive: boolean
  collapsed?: boolean
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
        isActive 
          ? 'bg-primary text-primary-foreground' 
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        collapsed && 'justify-center px-2'
      )}
      title={collapsed ? label : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span>{label}</span>}
    </Link>
  )
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className={cn('flex flex-col border-r bg-background', className)}>
      {/* Logo / Brand */}
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="hidden lg:inline">AI Showroom</span>
          <span className="lg:hidden">AS</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            isActive={pathname === item.href}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t p-2">
        <form action="/api/auth/logout" method="POST">
          <Button 
            variant="ghost" 
            size="sm" 
            type="submit"
            className="w-full justify-start text-muted-foreground"
          >
            Logout
          </Button>
        </form>
      </div>
    </aside>
  )
}

// Mobile Sidebar using Sheet
export function MobileSidebar() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <div className="flex h-14 items-center border-b px-4">
          <span className="font-semibold">AI Showroom</span>
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              isActive={pathname === item.href}
            />
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
