import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Repeat,
  ReceiptText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ExpenseModal from '../components/ExpenseModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { EXPENSE_CATEGORIES, STATUS_STYLES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';

export default function ExpensesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [summary, setSummary] = useState({ totalAmount: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    scope: 'all',
    category: 'all',
    sortBy: 'date',
    sortOrder: 'desc',
    page: 1,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchExpenses = useCallback(
    async (signal) => {
      setLoading(true);
      try {
        const params = {
          page: filters.page,
          limit: 12,
          sortBy: filters.sortBy,
          sortOrder: filters.sortOrder,
        };
        if (filters.search.trim()) params.search = filters.search.trim();
        if (filters.scope !== 'all') params.scope = filters.scope;
        if (filters.category !== 'all') params.category = filters.category;

        const { data } = await api.get('/expenses', { params, signal });
        setItems(data.data);
        setPagination(data.pagination);
        setSummary(data.summary);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          toast.error(err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [filters, toast]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => fetchExpenses(controller.signal), 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchExpenses]);

  const handleSave = async (payload) => {
    if (editing) {
      await api.patch(`/expenses/${editing._id}`, payload);
      toast.success('Entry updated.');
    } else {
      await api.post('/expenses', payload);
      toast.success('Entry added.');
    }
    setEditing(null);
    fetchExpenses();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/expenses/${deleting._id}`);
      toast.success('Entry deleted.');
      setDeleting(null);
      fetchExpenses();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.scope !== 'all') params.scope = filters.scope;
      if (filters.category !== 'all') params.category = filters.category;

      const res = await api.get('/expenses/export/csv', {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `expenselens-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Exported CSV.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Expense Ledger
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            {summary.count} {summary.count === 1 ? 'entry' : 'entries'} · Total{' '}
            <span className="font-mono font-semibold text-stone-900 tabular-nums">
              {formatCurrency(summary.totalAmount, currency)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log expense
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-stone-200 p-3.5 shadow-card grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            placeholder="Search title, notes, or category..."
            className="w-full rounded-xl border border-stone-200 pl-9 pr-3.5 py-2 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <select
          value={filters.scope}
          onChange={(e) => setFilters((f) => ({ ...f, scope: e.target.value, page: 1 }))}
          className="rounded-xl border border-stone-200 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All scopes</option>
          <option value="personal">Personal</option>
          <option value="team">Team</option>
        </select>

        <select
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
          className="rounded-xl border border-stone-200 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            setFilters((f) => ({ ...f, sortBy, sortOrder, page: 1 }));
          }}
          className="rounded-xl border border-stone-200 px-3 py-2 text-sm bg-white"
        >
          <option value="date:desc">Newest first</option>
          <option value="date:asc">Oldest first</option>
          <option value="amount:desc">Highest amount</option>
          <option value="amount:asc">Lowest amount</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-12 text-center text-sm text-stone-500">
          Loading ledger...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No expenses match those filters"
          description="Try clearing a filter or log a new expense."
          action={
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Log expense
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Expense</th>
                  <th className="px-5 py-3">Scope</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {items.map((exp) => (
                  <tr key={exp._id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-stone-600">
                      {formatDate(exp.date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-stone-900">{exp.title}</span>
                        {exp.isRecurring && (
                          <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                            <Repeat className="h-3 w-3" />
                            {exp.recurringFrequency}
                          </span>
                        )}
                      </div>
                      {exp.notes && (
                        <p className="text-xs text-stone-400 truncate max-w-xs">{exp.notes}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium capitalize ${
                          exp.scope === 'team'
                            ? 'bg-blue-50 text-blue-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {exp.scope === 'team' ? exp.teamName || 'Team' : 'Personal'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-stone-700">
                      {exp.category}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_STYLES[exp.status] || STATUS_STYLES.approved
                        }`}
                      >
                        {exp.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right font-mono font-semibold text-stone-900 tabular-nums">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(exp);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(exp)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-stone-200 px-5 py-3 text-xs text-stone-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                {pagination.total === 1 ? 'entry' : 'entries'})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  className="rounded-lg border border-stone-200 p-1.5 hover:bg-stone-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  className="rounded-lg border border-stone-200 p-1.5 hover:bg-stone-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ExpenseModal
        open={modalOpen}
        expense={editing}
        defaultTeamName={user?.teamName}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete entry"
        message={`Remove "${deleting?.title}" from your ledger? This cannot be undone.`}
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
