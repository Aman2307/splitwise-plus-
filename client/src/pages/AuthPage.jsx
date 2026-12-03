import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

const validate = (mode, f) => {
  const e = {};
  if (mode === 'register' && f.name.trim().length < 2) e.name = 'Enter your name (2+ characters)';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address';
  if (f.password.length < 6) e.password = 'Password must be at least 6 characters';
  return e;
};

export default function AuthPage({ mode }) {
  const { authenticate } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const submit = async e => {
    e.preventDefault(); setServerError('');
    const v = validate(mode, form); setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { await authenticate(mode, form); } catch (err) { setServerError(err.message); } finally { setBusy(false); }
  };

  const field = (k, label, type = 'text') => (
    <label className="block text-sm font-medium">{label}
      <input className="input mt-1" type={type} value={form[k]} onChange={set(k)} autoComplete={k === 'password' ? 'current-password' : k} />
      {errors[k] && <span className="text-xs text-red-600">{errors[k]}</span>}
    </label>
  );

  return (
    <div className="mx-auto mt-4 grid overflow-hidden rounded-3xl bg-white shadow-xl shadow-pine/10 md:mt-10 md:grid-cols-2">
      <aside className="relative hidden flex-col justify-between bg-gradient-to-br from-pine to-emerald-950 p-8 text-white md:flex">
        <h2 className="text-4xl font-extrabold leading-tight">Share the cost.<br />Skip the awkward reminders.</h2>
        <div className="space-y-2 text-sm">
          <p className="rounded-xl bg-white/10 p-3 backdrop-blur">🍕 Riya paid ₹2,400 · Dinner<br /><span className="text-emerald-200">split 4 ways</span></p>
          <p className="ml-6 rounded-xl bg-white p-3 text-ink">You owe Riya <b className="text-owed">₹600</b> · <span className="font-semibold text-pine">settled in 1 payment</span></p>
        </div>
      </aside>
      <form onSubmit={submit} noValidate className="space-y-4 p-6 sm:p-10">
      <h1 className="text-2xl font-extrabold">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <Alert message={serverError} />
      {isRegister && field('name', 'Name')}
      {field('email', 'Email', 'email')}
      {field('password', 'Password', 'password')}
      <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}</button>
      <p className="text-sm">{isRegister ? 'Already have an account?' : 'New here?'}{' '}
        <Link className="font-semibold text-pine underline" to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
    </form>
    </div>
  );
}
