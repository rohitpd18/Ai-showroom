'use client'

import { Suspense, useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import NProgress from 'nprogress'

// Configure NProgress
NProgress.configure({
    showSpinner: false,
    trickleSpeed: 100,
    minimum: 0.08,
})

function NavigationEvents() {
    const pathname = usePathname()
    const searchParams = useSearchParams()

    useEffect(() => {
        NProgress.done()
    }, [pathname, searchParams])

    // Start progress on link clicks
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement
            const anchor = target.closest('a')
            
            if (
                anchor &&
                anchor.href &&
                anchor.href.startsWith(window.location.origin) &&
                !anchor.target &&
                !anchor.download &&
                !e.ctrlKey &&
                !e.metaKey &&
                !e.shiftKey
            ) {
                const url = new URL(anchor.href)
                if (url.pathname !== window.location.pathname) {
                    NProgress.start()
                }
            }
        }

        // Also handle button clicks that trigger navigation
        const handleNavStart = () => {
            NProgress.start()
        }

        document.addEventListener('click', handleClick)
        
        // Listen for router events via custom event
        window.addEventListener('navigation-start', handleNavStart)
        
        return () => {
            document.removeEventListener('click', handleClick)
            window.removeEventListener('navigation-start', handleNavStart)
        }
    }, [])

    return null
}

export function NavigationProgressProvider() {
    return (
        <Suspense fallback={null}>
            <NavigationEvents />
        </Suspense>
    )
}
