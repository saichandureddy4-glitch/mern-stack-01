import { useCallback, useEffect, useState } from 'react';
import { Plus, Target, Pencil, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BudgetModal from '../components/BudgetModal';
import BudgetProgressBar from '../components/BudgetProgressBar';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { currentMonthKey, formatCurrency, formatMonthLabel } from '../utils/format';

export default function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [month, setMonth] = useState(currentMonthKey());
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/budgets', { params: { month } });
      setBudgets(data.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [month, toast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const handleSave = async (payload) => {
    await api.put('/budgets', payload);
    toast.success('Budget saved.');
    setEditing(null);
    loadBudgets();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/budgets/${deleting._id}`);
      toast.success('Budget removed.');
      setDeleting(null);
      loadBudgets();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Monthly Budgets
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Spending limits and early warnings for {formatMonthLabel(month)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700"
          />
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Set budget
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-12 text-center text-sm text-stone-500">
          Loading budgets...
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={Target}
          title={`No budgets for ${formatMonthLabel(month)}`}
          description="Set an Overall monthly cap or category limits to get warned at 80% usage."
          action={
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Set first budget
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => (
            <div
              key={b._id}
              className="rounded-2xl bg-white border border-stone-200 p-5 shadow-card space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-stone-500">
                  {b.remaining < 0 ? (
                    <span className="font-medium text-rose-700">
                      {formatCurrency(Math.abs(b.remaining), currency)} over limit ({b.percentUsed}%)
                    </span>
                  ) : (
                    <span>
                      {formatCurrency(b.remaining, currency)} remaining ({b.percentUsed}% used)
                    </span>
                  )}
                </p>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(b);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                    title="Edit budget"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(b)}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete budget"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <BudgetProgressBar budget={b} currency={currency} />
            </div>
          ))}
        </div>
      )}

      <BudgetModal
        open={modalOpen}
        budget={editing}
        defaultMonth={month}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove budget"
        message={`Delete the ${deleting?.scope} "${deleting?.category}" budget for ${formatMonthLabel(
          deleting?.month
        )}?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
