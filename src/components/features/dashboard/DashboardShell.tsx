'use client'


interface DashboardShellProps {
  sidebar: React.ReactNode
  mainPanel: React.ReactNode
  mobileHeader?: React.ReactNode
}

export function DashboardShell({
  sidebar,
  mainPanel,
  mobileHeader,
}: DashboardShellProps) {

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar - hidden on mobile */}
      <div className="hidden w-16 lg:block lg:w-56">
        {sidebar}
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        {mobileHeader && (
          <div className="flex h-14 items-center border-b px-4 lg:hidden">
            {mobileHeader}
          </div>
        )}

        {/* Desktop & Mobile Main Content Area */}
        <div className="flex-1 overflow-auto p-4 lg:p-6">
          {mainPanel}
        </div>
      </div>
    </div>
  )
}

// Export a hook to control inspector visibility from child components
export function useInspector() {
  // This would typically be connected to a context or state management
  // For now, it's a placeholder for future Story 3.2
  return {
    openInspector: () => {},
    closeInspector: () => {},
    isOpen: false,
  }
}
