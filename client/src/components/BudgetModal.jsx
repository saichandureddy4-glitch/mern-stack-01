import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BUDGET_CATEGORIES } from '../utils/constants';
import { currentMonthKey } from '../utils/format';

export default function BudgetModal({ open, budget, defaultMonth, onClose, onSave }) {
  const [form, setForm] = useState({
    scope: 'personal',
    category: 'Overall',
    month: defaultMonth || currentMonthKey(),
    limitAmount: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (budget) {
      setForm({
        scope: budget.scope || 'personal',
        category: budget.category || 'Overall',
        month: budget.month || defaultMonth || currentMonthKey(),
        limitAmount: budget.limitAmount ?? '',
      });
    } else {
      setForm({
        scope: 'personal',
        category: 'Overall',
        month: defaultMonth || currentMonthKey(),
        limitAmount: '',
      });
    }
  }, [open, budget, defaultMonth]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const limit = Number(form.limitAmount);
    if (!Number.isFinite(limit) || limit < 1) {
      setError('Budget limit must be at least 1.');
      return;
    }

    try {
      setSubmitting(true);
      await onSave({
        scope: form.scope,
        category: form.category,
        month: form.month,
        limitAmount: limit,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-modal border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {budget ? 'Update Monthly Budget' : 'Set Monthly Budget'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Scope</label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {['personal', 'team'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, scope: s }))}
                  className={`rounded-lg py-1.5 text-sm font-medium capitalize transition-all ${
                    form.scope === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {BUDGET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Month</label>
              <input
                type="month"
                required
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Limit Amount</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={form.limitAmount}
                onChange={(e) => setForm({ ...form, limitAmount: e.target.value })}
                placeholder="15000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
