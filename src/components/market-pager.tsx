import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "./ui/button"

export function MarketPager({ page, total, onChange }: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  if (total <= 1) return null
  return <nav aria-label="Pagination" className="mt-5 flex items-center justify-center gap-4">
    <Button variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft /></Button>
    <label className="flex items-center gap-2 text-sm">
      <select aria-label="Page" className="h-11 rounded-lg border bg-card px-3" value={page} onChange={e => onChange(Number(e.target.value))}>
        {Array.from({length: total}, (_, i) => <option key={i}>{i + 1}</option>)}
      </select> / {total}
    </label>
    <Button variant="outline" aria-label="Next page" disabled={page >= total} onClick={() => onChange(page + 1)}><ChevronRight /></Button>
  </nav>
}
