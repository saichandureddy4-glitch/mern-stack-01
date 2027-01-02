import { useCallback, useEffect, useState } from 'react';
import { Save, Lock, ShieldCheck, RefreshCw } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CURRENCIES } from '../utils/constants';
import {
  decodeJwtPayload,
  formatDate,
  formatRelativeTime,
  formatRemainingTime,
} from '../utils/format';

export default function SettingsPage() {
  const { user } = useAuth();
  return user.isDemo ? <DemoSettings /> : <AccountSettings />;
}

function DemoSettings() {
  const { user, api, setUser, logout } = useAuth();
  const [name, setName] = useState(user.name);
  const toast = useToast();

  const saveName = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.patch('/auth/profile', { name });
      setUser(data.user);
      setName(data.user.name);
      toast.success('Display name saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <header className="page-heading">
        <div>
          <h1>Demo settings</h1>
          <p>Your display name and sample data stay in this tab and reset when you sign out.</p>
        </div>
      </header>
      <form className="surface space-y-5 p-5 sm:p-6" onSubmit={saveName}>
        <div className="space-y-1">
          <h2 className="font-bold">Member profile</h2>
          {user.email && <p className="break-words text-sm text-stone-600">{user.email}</p>}
          <p className="text-sm text-stone-600">{user.teamName} · {user.currency}</p>
        </div>
        <div>
          <label htmlFor="demo-name" className="mb-1.5 block text-sm font-semibold">Display name</label>
          <input
            id="demo-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="button-secondary" onClick={logout}>End demo</button>
          <button type="submit" className="button-primary">
            <Save size={16} aria-hidden="true" /> Save changes
          </button>
        </div>
      </form>
    </div>
  );
}

function AccountSettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    currency: user?.currency || 'INR',
    teamName: user?.teamName || 'Core Engineering',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // Live credential session (real token expiry + login activity from the server)
  const [session, setSession] = useState(null);
  const [now, setNow] = useState(Date.now());

  const fetchSession = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/session');
      setSession(data.session);
    } catch {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const tokenPayload = decodeJwtPayload(localStorage.getItem('expenselens_token'));
  const expiresAtIso =
    session?.expiresAt ||
    (tokenPayload?.exp ? new Date(tokenPayload.exp * 1000).toISOString() : null);
  const sessionRemainingMs = expiresAtIso ? new Date(expiresAtIso).getTime() - now : null;

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', profile);
      setUser(data.user);
      toast.success('Preferences saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <header className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Manage your profile, preferences, and sign-in details.</p>
        </div>
      </header>

      <section className="surface p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-700" />
            <h2 className="text-sm font-semibold text-stone-900">Account &amp; live session</h2>
          </div>
          <button
            type="button"
            onClick={fetchSession}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh live
          </button>
        </div>
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs font-medium text-stone-500">Signed in as</dt>
            <dd className="mt-0.5 truncate text-stone-900">
              {user?.name} <span className="text-stone-500">({user?.email})</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Role / currency</dt>
            <dd className="mt-0.5 text-stone-900">
              {user?.role} · {user?.currency}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Account since</dt>
            <dd className="mt-0.5 text-stone-900">{formatDate(user?.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Last login</dt>
            <dd className="mt-0.5 text-stone-900">
              {formatRelativeTime(user?.lastLoginAt, now)}
              {user?.lastLoginAt && (
                <span className="text-stone-500"> · {formatDate(user.lastLoginAt)}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Total logins</dt>
            <dd className="mt-0.5 text-stone-900 tabular-nums">{user?.loginCount ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Last login IP</dt>
            <dd className="mt-0.5 text-stone-900">{user?.lastLoginIp || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Session expires</dt>
            <dd className="mt-0.5 text-stone-900">
              {expiresAtIso ? formatDate(expiresAtIso) : '—'}
              {sessionRemainingMs !== null && (
                <span className="text-brand-700 font-medium">
                  {' '}
                  · {formatRemainingTime(sessionRemainingMs)} left
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Server time</dt>
            <dd className="mt-0.5 text-stone-900 tabular-nums">
              {session?.serverTime
                ? new Date(session.serverTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : new Date(now).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
            </dd>
          </div>
        </dl>
      </section>

      <form
        onSubmit={handleProfileSubmit}
        className="surface p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-stone-900">Profile &amp; Preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-600 mb-1">Full name</label>
            <input
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Display currency
            </label>
            <select
              value={profile.currency}
              onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm bg-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Default team</label>
            <input
              type="text"
              value={profile.teamName}
              onChange={(e) => setProfile({ ...profile, teamName: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="button-primary"
          >
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        className="surface p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-stone-500" />
          <h2 className="text-sm font-semibold text-stone-900">Change password</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Current password
            </label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">New password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="button-secondary"
          >
            {savingPassword ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}
