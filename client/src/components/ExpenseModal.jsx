import { useEffect, useState } from 'react';
import { X, Repeat } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  RECURRING_FREQUENCIES,
} from '../utils/constants';
import { toInputDate } from '../utils/format';

const INITIAL_FORM = {
  scope: 'personal',
  teamName: '',
  title: '',
  amount: '',
  category: 'Food & Dining',
  date: toInputDate(),
  paymentMethod: 'Card',
  notes: '',
  isRecurring: false,
  recurringFrequency: 'monthly',
  nextDueDate: '',
};

export default function ExpenseModal({ open, expense, defaultTeamName = '', onClose, onSave }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isEditing = Boolean(expense?._id);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (expense) {
      setForm({
        scope: expense.scope || 'personal',
        teamName: expense.teamName || defaultTeamName,
        title: expense.title || '',
        amount: expense.amount ?? '',
        category: expense.category || 'Other',
        date: toInputDate(expense.date),
        paymentMethod: expense.paymentMethod || 'Card',
        notes: expense.notes || '',
        isRecurring: Boolean(expense.isRecurring),
        recurringFrequency: expense.recurringFrequency || 'monthly',
        nextDueDate: expense.nextDueDate ? toInputDate(expense.nextDueDate) : '',
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        teamName: defaultTeamName,
        date: toInputDate(),
      });
    }
  }, [open, expense, defaultTeamName]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = Number(form.amount);
    if (!form.title.trim() || form.title.trim().length < 2) {
      setError('Please enter a title (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    const payload = {
      scope: form.scope,
      teamName: form.scope === 'team' ? form.teamName.trim() : '',
      title: form.title.trim(),
      amount: numericAmount,
      category: form.category,
      date: form.date,
      paymentMethod: form.paymentMethod,
      notes: form.notes.trim(),
      isRecurring: form.isRecurring,
      recurringFrequency: form.isRecurring ? form.recurringFrequency : null,
      nextDueDate: form.isRecurring && form.nextDueDate ? form.nextDueDate : null,
    };

    try {
      setSubmitting(true);
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-[#1c103c]/50 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-labelledby="expense-dialog-title" className="surface relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto p-4 shadow-modal sm:p-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <h2 id="expense-dialog-title" className="text-lg font-extrabold tracking-tight text-stone-900">
            {isEditing ? 'Edit Expense' : 'Add New Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog" className="rounded-lg p-1 text-stone-600 hover:bg-stone-100 hover:text-stone-700"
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

          {/* Scope switcher */}
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1.5">Expense Scope</label>
            <div role="group" aria-label="Expense scope" className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
              {['personal', 'team'].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={form.scope === s}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      scope: s,
                      paymentMethod: s === 'team' ? 'Company Card' : 'Card',
                    }))
                  }
                  className={`rounded-lg py-1.5 text-sm font-medium capitalize transition-all ${
                    form.scope === s
                      ? 'bg-white font-bold text-brand-800 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {form.scope === 'team' && (
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Team / Project</label>
              <input
                type="text"
                value={form.teamName}
                onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                placeholder="e.g. Platform Infra"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="expense-title" className="block text-xs font-medium text-stone-600 mb-1">Title *</label>
              <input
                id="expense-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. AWS EC2 Staging Cluster or Team Lunch"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label htmlFor="expense-amount" className="block text-xs font-medium text-stone-600 mb-1">Amount *</label>
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm tabular-nums focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm bg-white focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm bg-white focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Recurring toggle */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-2 text-sm font-medium text-stone-800">
                <Repeat className="h-4 w-4 text-emerald-600" />
                Recurring expense / subscription
              </span>
              <input
                type="checkbox"
                checked={form.isRecurring}
                onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
              />
            </label>

            {form.isRecurring && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-stone-200">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Frequency</label>
                  <select
                    value={form.recurringFrequency}
                    onChange={(e) => setForm({ ...form, recurringFrequency: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-sm bg-white"
                  >
                    {RECURRING_FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Next Due Date (optional)
                  </label>
                  <input
                    type="date"
                    value={form.nextDueDate}
                    onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-sm bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional invoice ID, vendor, or context..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="button-primary"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
