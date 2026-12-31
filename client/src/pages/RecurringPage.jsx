import { useCallback, useEffect, useState } from 'react';
import { Repeat, Plus, CheckCircle2, CalendarClock, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ExpenseModal from '../components/ExpenseModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate } from '../utils/format';

export default function RecurringPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [loggingId, setLoggingId] = useState(null);

  const loadRecurring = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/expenses', {
        params: { isRecurring: 'true', sortBy: 'nextDueDate', sortOrder: 'asc', limit: 50 },
      });
      setItems(data.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRecurring();
  }, [loadRecurring]);

  const handleCreate = async (payload) => {
    await api.post('/expenses', { ...payload, isRecurring: true });
    toast.success('Recurring bill added.');
    loadRecurring();
  };

  const handleLogPayment = async (id) => {
    setLoggingId(id);
    try {
      await api.post(`/expenses/${id}/log-payment`, {});
      toast.success('Payment logged and next due date updated.');
      loadRecurring();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoggingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/expenses/${deleting._id}`);
      toast.success('Recurring schedule removed.');
      setDeleting(null);
      loadRecurring();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const isDueOrSoon = (dueDate) => {
    if (!dueDate) return false;
    const diffDays = (new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Recurring Bills
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Subscriptions, rent, and retainers — log a payment to advance the next due date
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add recurring
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-12 text-center text-sm text-stone-500">
          Loading recurring bills...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring bills yet"
          description="Add subscriptions, rent, or cloud retainers to track upcoming renewal dates."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Add recurring
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const soon = isDueOrSoon(item.nextDueDate);
            return (
              <div
                key={item._id}
                className="rounded-2xl bg-white border border-stone-200 p-5 shadow-card flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium capitalize text-stone-700">
                        {item.recurringFrequency} · {item.scope}
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-stone-900">{item.title}</h3>
                      <p className="text-xs text-stone-500">{item.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleting(item)}
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete recurring item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-4 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                    {formatCurrency(item.amount, currency)}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    <CalendarClock
                      className={`h-4 w-4 ${soon ? 'text-amber-600' : 'text-stone-400'}`}
                    />
                    <span className={soon ? 'font-semibold text-amber-800' : 'text-stone-600'}>
                      Due {formatDate(item.nextDueDate)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={loggingId === item._id}
                    onClick={() => handleLogPayment(item._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {loggingId === item._id ? 'Logging...' : 'Log payment'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ExpenseModal
        open={modalOpen}
        expense={{ isRecurring: true, recurringFrequency: 'monthly', scope: 'personal' }}
        defaultTeamName={user?.teamName}
        onClose={() => setModalOpen(false)}
        onSave={handleCreate}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete recurring schedule"
        message={`Stop tracking "${deleting?.title}" as a recurring bill?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
