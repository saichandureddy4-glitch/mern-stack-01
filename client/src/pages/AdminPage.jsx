import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { STATUS_STYLES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';

export default function AdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [overview, setOverview] = useState(null);
  const [teamExpenses, setTeamExpenses] = useState([]);
  const [users, setUsers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, expRes, usrRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/team-expenses', {
          params: statusFilter !== 'all' ? { status: statusFilter } : {},
        }),
        api.get('/admin/users'),
      ]);
      setOverview(ovRes.data.data);
      setTeamExpenses(expRes.data.data);
      setUsers(usrRes.data.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/admin/team-expenses/${id}/status`, { status });
      toast.success(`Marked as ${status}.`);
      loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      toast.success(`Updated role to ${role}.`);
      loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
          Team Admin
        </h1>
        <p className="text-sm text-stone-500 mt-0.5">
          Review team expense claims and manage workspace member roles
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-card">
          <p className="text-xs font-medium text-stone-500">Workspace Members</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-stone-900">
            {loading ? '—' : overview?.totalUsers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-card">
          <p className="text-xs font-medium text-stone-500">Pending Review</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700">
            {loading ? '—' : overview?.pendingApprovals ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {overview ? `${formatCurrency(overview.pendingAmount, currency)} awaiting decision` : ''}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-card">
          <p className="text-xs font-medium text-stone-500">Approved Team Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-800">
            {loading ? '—' : formatCurrency(overview?.approvedAmount || 0, currency)}
          </p>
        </div>
      </div>

      {/* Team Expense Approvals */}
      <div className="rounded-2xl bg-white border border-stone-200 shadow-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-stone-200">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Team Expense Queue</h2>
            <p className="text-xs text-stone-500">Approve or reimburse submitted team expenses</p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium bg-white"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending only</option>
            <option value="approved">Approved</option>
            <option value="reimbursed">Reimbursed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Expense</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {teamExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    No team expenses match this filter.
                  </td>
                </tr>
              ) : (
                teamExpenses.map((exp) => (
                  <tr key={exp._id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <p className="font-medium text-stone-900">{exp.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-stone-400">{exp.teamName || exp.user?.teamName}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-stone-800">{exp.title}</p>
                      <p className="text-xs text-stone-400">{exp.category}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-600 whitespace-nowrap">
                      {formatDate(exp.date)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_STYLES[exp.status] || STATUS_STYLES.approved
                        }`}
                      >
                        {exp.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        {exp.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(exp._id, 'approved')}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            Approve
                          </button>
                        )}
                        {exp.status !== 'reimbursed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(exp._id, 'reimbursed')}
                            className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                          >
                            Reimburse
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-white border border-stone-200 shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          <h2 className="text-sm font-semibold text-stone-900">Members &amp; Roles</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Team</th>
                <th className="px-5 py-3">Entries</th>
                <th className="px-5 py-3 text-right">Total Logged</th>
                <th className="px-5 py-3 text-right">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-stone-50/70">
                  <td className="px-5 py-3">
                    <p className="font-medium text-stone-900">{u.name}</p>
                    <p className="text-xs text-stone-400">{u.email}</p>
                  </td>
                  <td className="px-5 py-3 text-stone-600">{u.teamName}</td>
                  <td className="px-5 py-3 font-mono text-stone-600 tabular-nums">
                    {u.expenseCount}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                    {formatCurrency(u.totalSpend, currency)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <select
                      value={u.role}
                      disabled={u._id === user?._id}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium bg-white disabled:opacity-50"
                    >
                      <option value="member">member</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
