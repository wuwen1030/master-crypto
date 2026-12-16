"use client"

import dynamic from 'next/dynamic'

export const FundingRateChart = dynamic(
  () => import('@/components/ui/line-chart').then(module => module.FundingRateChart),
  { loading: () => <div role="status" className="grid h-[270px] place-items-center text-muted-foreground sm:h-[400px]">Loading chart…</div> }
)
