"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChartNoAxesCombined, LayoutGrid, ChartSpline, Coins } from "lucide-react"
import { ModeToggle } from "./mode-toggle"
import { TooltipProvider } from "./ui/tooltip"
import { SessionContext, useSessionState } from "@/hooks/useSession"

const pages = [
  { href: "/funding-rate", title: "Overview", icon: LayoutGrid },
  { href: "/funding-rate/trend", title: "Trend", icon: ChartSpline },
  { href: "/symbols", title: "Symbols", icon: Coins },
]

export function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2 font-bold tracking-tight sm:text-lg">
    <ChartNoAxesCombined className="size-8 rounded-lg bg-emerald-400 p-1.5 text-slate-950" />
    Crypto Master
  </Link>
}

export default function MarketShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const session = useSessionState()
  const { user, loading } = session
  const redirect = encodeURIComponent(path)
  async function logout() {
    const res = await fetch("/api/auth/logout", { method: "POST" })
    if (res.ok) window.location.reload()
  }

  return <TooltipProvider>
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Brand />
        <nav aria-label="Markets" className="market-nav">
          {pages.map(({ href, title, icon: Icon }) =>
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              <Icon size={18} />{title}
            </Link>)}
        </nav>
        <div className="flex items-center gap-2 text-sm font-medium sm:gap-4">
          <ModeToggle />
          {!loading && (user ? <>
            <span className="hidden max-w-32 truncate xl:block">{user.email}</span>
            <button className="h-11" onClick={logout}>Logout</button>
          </> : <>
            <Link className="py-3" href={`/login?redirect=${redirect}`}>Login</Link>
            <Link className="hidden rounded-lg bg-primary px-4 py-2 text-primary-foreground sm:block" href={`/register?redirect=${redirect}`}>Register</Link>
          </>)}
        </div>
      </div>
    </header>
    <SessionContext.Provider value={session}>
      <main className="market mx-auto max-w-7xl px-3 pt-6 sm:px-6 sm:pt-10">{children}</main>
    </SessionContext.Provider>
  </TooltipProvider>
}
