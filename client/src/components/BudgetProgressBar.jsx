import { AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function BudgetProgressBar({ budget, currency }) {
  const barColor =
    budget.status === 'exceeded'
      ? 'bg-rose-600'
      : budget.status === 'warning'
      ? 'bg-amber-500'
      : 'bg-emerald-700';

  const badgeStyle =
    budget.status === 'exceeded'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : budget.status === 'warning'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-stone-800 flex items-center gap-1.5 min-w-0">
          <span className="truncate">{budget.category}</span>
          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-600">
            {budget.scope}
          </span>
          {budget.status !== 'ok' && (
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              {budget.status === 'exceeded' ? 'Over' : 'Near limit'}
            </span>
          )}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-stone-600 shrink-0">
          <strong className="text-stone-900">{formatCurrency(budget.spent, currency)}</strong> /{' '}
          {formatCurrency(budget.limitAmount, currency)}
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, budget.percentUsed)}%` }}
        />
      </div>
    </div>
  );
}
