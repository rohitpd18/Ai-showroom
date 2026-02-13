'use client'

import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import NProgress from 'nprogress'

// Configure NProgress
NProgress.configure({
    showSpinner: false,
    trickleSpeed: 100,
    minimum: 0.08,
})

export function NavigationProgress() {
    const pathname = usePathname()
    const searchParams = useSearchParams()

    useEffect(() => {
        NProgress.done()
    }, [pathname, searchParams])

    return null
}

// Component to start progress on link click
export function useNavigationProgress() {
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
                // Check if it's a real navigation (not same page)
                const url = new URL(anchor.href)
                if (url.pathname !== window.location.pathname) {
                    NProgress.start()
                }
            }
        }

        document.addEventListener('click', handleClick)
        return () => document.removeEventListener('click', handleClick)
    }, [])
}
