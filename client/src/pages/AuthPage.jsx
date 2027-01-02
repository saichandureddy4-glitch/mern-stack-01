import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Target, UserRound } from 'lucide-react';
import { demoOnly } from '../api/demo';
import Brand from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CURRENCIES } from '../utils/constants';

function AuthPreview() {
  return (
    <aside className="auth-preview" aria-label="ExpenseLens overview">
      <div className="auth-preview-grid" aria-hidden="true" />
      <div className="auth-preview-content">
        <div className="auth-preview-copy">
          <h2>A clearer view<br />of your spending.</h2>
          <p>Track personal and team expenses, set monthly budgets, and stay ahead of recurring bills.</p>
        </div>
        <figure className="auth-figure">
          <div className="auth-mock">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-stone-600">Monthly spending</p>
                <p className="mt-1 text-3xl font-extrabold tracking-tight text-stone-900 tabular-nums">₹48,620</p>
              </div>
              <span className="rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-bold text-brand-800">Last 6 months</span>
            </div>
            <div className="auth-mock-chart" aria-hidden="true">
              {[['Oct', 43], ['Nov', 68], ['Dec', 53], ['Jan', 84], ['Feb', 72], ['Mar', 96]].map(([month, height]) => (
                <div className="auth-mock-column" key={month}>
                  <div className="auth-mock-track">
                    <span style={{ height: height + '%' }} />
                  </div>
                  <span>{month}</span>
                </div>
              ))}
            </div>
            <div className="auth-budget-preview">
              <span className="auth-budget-icon"><Target size={19} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-stone-900">Monthly budget</p>
                <p className="text-[11px] text-stone-600">₹11,380 remaining</p>
              </div>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-brand-100 sm:w-20">
                <div className="h-full w-4/5 rounded-full bg-brand-600" />
              </div>
            </div>
          </div>
          <figcaption>Example dashboard</figcaption>
        </figure>
      </div>
    </aside>
  );
}

export default function AuthPage() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  return (
    <main className="auth-layout">
      <div className="auth-entry">
        <div className="auth-brand"><Brand /></div>
        <div className="auth-form-wrap">
          {demoOnly ? <DemoWelcome /> : <AccountForm />}
        </div>
      </div>
      <AuthPreview />
    </main>
  );
}

function DemoWelcome() {
  const { openDemo } = useAuth();
  return (
    <div className="space-y-6">
      <div>
        <h1>Member demo</h1>
        <p className="auth-intro leading-relaxed">
          Try the member dashboard with six months of sample expenses.
          Add a bill, adjust a budget, or explore spending trends.
        </p>
      </div>
      <button type="button" className="button-primary auth-submit" onClick={openDemo}>
        Open member demo <ArrowRight size={17} />
      </button>
      <p className="text-xs leading-relaxed text-stone-600">
        Changes stay in this tab and reset when you sign out.
      </p>
    </div>
  );
}

function AccountForm() {
  const { login, register, openDemo } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    currency: 'INR',
    teamName: 'Core Engineering',
  });
  const isLogin = mode === 'login';

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setShowPassword(false);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isLogin) {
        await login({ email: form.email, password: form.password });
        toast.success('Signed in!');
      } else {
        await register(form);
        toast.success('Account created!');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
      <p className="auth-intro">{isLogin ? 'Sign in to your ExpenseLens workspace.' : 'Start tracking personal and team expenses.'}</p>
      <div className="auth-mode" role="group" aria-label="Account action">
        <button type="button" aria-pressed={isLogin} disabled={submitting} onClick={() => changeMode('login')}>Sign in</button>
        <button type="button" aria-pressed={!isLogin} disabled={submitting} onClick={() => changeMode('register')}>Create account</button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <div className="auth-field">
            <label htmlFor="auth-name">Full name</label>
            <input id="auth-name" name="name" autoComplete="name" required value={form.name}
              onChange={updateField} placeholder="Your name" />
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" type="email" name="email" autoComplete={isLogin ? 'username' : 'email'}
            required value={form.email} onChange={updateField} placeholder="you@example.com" />
        </div>
        <div className="auth-field">
          <label htmlFor="auth-password">Password</label>
          <div className="relative">
            <input id="auth-password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={isLogin ? 'current-password' : 'new-password'} required minLength={6}
              value={form.password} onChange={updateField} placeholder="Enter your password" />
            <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {!isLogin && (
          <div className="grid grid-cols-2 gap-3">
            <div className="auth-field">
              <label htmlFor="auth-currency">Currency</label>
              <select id="auth-currency" name="currency" value={form.currency} onChange={updateField}>
                {CURRENCIES.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select>
            </div>
            <div className="auth-field">
              <label htmlFor="auth-team">Team</label>
              <input id="auth-team" name="teamName" value={form.teamName} onChange={updateField} />
            </div>
          </div>
        )}
        <button type="submit" disabled={submitting} className="button-primary auth-submit">
          {submitting ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
        </button>
      </form>

      {isLogin && (
        <div className="auth-demo">
          <button type="button" className="button-secondary w-full" onClick={openDemo} disabled={submitting}>
            <UserRound size={16} /> Open member demo
          </button>
          <p className="mt-2 text-center text-xs text-stone-600">Sample data resets on sign-out.</p>
        </div>
      )}
    </>
  );
}
