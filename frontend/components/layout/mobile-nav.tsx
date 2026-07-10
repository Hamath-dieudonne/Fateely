'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { Library, MessagesSquare, Bell, BarChart3, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useApp } from '@/components/providers/app-provider'

const nav = [
  { label: 'Library', href: '/', icon: Library },
  { label: 'Assistant', href: '/chat', icon: MessagesSquare },
  { label: 'Reminders', href: '/reminders', icon: Bell },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
]

export function MobileNav() {
  const pathname = usePathname()
  const { setSaveOpen } = useApp()

  return (
    <>
      <button
        type="button"
        onClick={() => setSaveOpen(true)}
        aria-label="Save new item"
        className="fixed bottom-20 right-5 z-40 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-xl shadow-primary/30 md:hidden"
      >
        <Plus className="size-6" />
      </button>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-border glass-strong px-2 md:hidden">
        {nav.map((item) => {
          const active =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-active"
                  className="absolute -top-px h-0.5 w-8 rounded-full bg-primary"
                />
              )}
              <Icon className="size-5" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
