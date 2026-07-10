'use client'

import { AppProvider } from '@/components/providers/app-provider'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { MobileNav } from '@/components/layout/mobile-nav'
import { CommandPalette } from '@/components/command-palette'
import { SaveModal } from '@/components/save-modal'
import { Toaster } from '@/components/toaster'

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
        </div>
      </div>
      <MobileNav />
      <CommandPalette />
      <SaveModal />
      <Toaster />
    </AppProvider>
  )
}
