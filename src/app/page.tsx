import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, ArrowRight, Github, Heart, ChartSpline, Coins, LayoutGrid } from "lucide-react"
import { Brand } from "@/components/market-shell"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

function Wave() {
  return <svg viewBox="0 0 640 460" aria-hidden="true" className="wave">
    <defs>
      <linearGradient id="tide">
        <stop stopColor="#0f766e" stopOpacity="0" />
        <stop offset=".45" stopColor="#41edb6" />
        <stop offset=".74" stopColor="#b1ffe7" />
        <stop offset="1" stopColor="#06b6d4" stopOpacity=".3" />
      </linearGradient>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1" fill="#69ebc4" opacity=".24" />
      </pattern>
    </defs>
    <rect width="640" height="460" fill="url(#dots)" />
    <g fill="none" stroke="url(#tide)">
      {Array.from({ length: 68 }, (_, i) =>
        <path key={i} d={`M0 ${310+i} C180 ${310-i*5} 220 ${460+i*2} 360 ${160+i*3} S540 ${320-i*4} 660 ${75+i*3}`} />)}
    </g>
  </svg>
}

export default function Home() {
  return <main lang="zh-CN" className="landing min-h-svh overflow-hidden bg-[#071513] text-white">
    <div className="mx-auto max-w-7xl px-5 sm:px-10">
      <header className="flex h-20 items-center justify-between border-b border-white/10">
        <Brand />
        <a className="flex items-center gap-2 text-sm hover:text-emerald-300" href="https://github.com/wuwen1030/master-crypto"><Github size={18} />GitHub</a>
      </header>
      <section className="relative grid items-center pt-12 md:min-h-[56vh] md:grid-cols-2 md:py-20">
        <div className="relative z-10">
          <p className="mb-5 font-mono text-xs tracking-[.18em] text-emerald-300">KRAKEN / PERPETUALS</p>
          <h1 className="text-[clamp(2rem,5vw,4.5rem)] font-bold leading-[1.22]">永续合约<br /><span className="text-emerald-300">资金费率</span>看板</h1>
          <p className="my-6 leading-7 text-slate-300">对比累计费率，跟踪你关注的交易对。</p>
          <Link href="/funding-rate" className="inline-flex items-center gap-5 rounded-xl bg-emerald-300 px-6 py-3.5 font-semibold text-[#071513] hover:bg-emerald-200">查看行情 <ArrowRight size={19} /></Link>
        </div>
        <Wave />
      </section>
      <nav className="relative grid gap-3 md:grid-cols-3">
        {[
          { href: "/funding-rate", title: "费率总览", note: "按累计费率或 24 小时成交量排序", icon: LayoutGrid },
          { href: "/funding-rate/trend", title: "历史趋势", note: "查看每日费率与区间统计", icon: ChartSpline },
          { href: "/symbols", title: "交易对", note: "搜索合约，管理收藏与抵押品筛选", icon: Coins },
        ].map(({ href, title, note, icon: Icon }) =>
          <Link key={href} href={href} className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[.04] p-5 transition hover:border-emerald-300/60 lg:p-7">
            <Icon className="shrink-0 text-emerald-300" />
            <div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-400">{note}</p></div>
            <ArrowUpRight className="ml-auto shrink-0 text-slate-400 group-hover:text-emerald-300" size={18} />
          </Link>)}
      </nav>
      <footer className="flex items-center justify-between py-10 text-sm text-slate-400">
        © Crypto Master
        <Dialog>
          <DialogTrigger className="flex items-center gap-2 py-3 hover:text-emerald-300"><Heart size={16} />支持与赞助</DialogTrigger>
          <DialogContent className="max-w-sm text-foreground">
            <DialogTitle>微信扫码赞助</DialogTitle>
            <Image src="/pay_qr.JPG" alt="微信支付二维码" width={320} height={320} className="max-h-[60svh] object-contain" />
            感谢你支持项目的开发与维护！
          </DialogContent>
        </Dialog>
      </footer>
    </div>
  </main>
}
