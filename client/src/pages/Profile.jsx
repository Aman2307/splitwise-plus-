import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

export default function Profile() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(user.email); setCopied(true); setTimeout(() => setCopied(false), 1800); };
  return <div className="mx-auto max-w-3xl space-y-6"><div><p className="eyebrow">Account</p><h1 className="page-title">Profile</h1><p className="mt-2 text-slate-600">Your Splitwise+ account details.</p></div><section className="card"><div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6"><Avatar name={user.name} size="h-16 w-16 text-xl" /><div><h2 className="text-2xl font-bold">{user.name}</h2><p className="text-slate-500">Member account</p></div></div><dl className="divide-y divide-slate-100"><div className="flex flex-wrap justify-between gap-2 py-4"><dt className="text-sm text-slate-500">Full name</dt><dd className="font-semibold">{user.name}</dd></div><div className="flex flex-wrap justify-between gap-2 py-4"><dt className="text-sm text-slate-500">Email address</dt><dd className="flex items-center gap-2 font-semibold">{user.email}<button onClick={copy} className="text-xs font-medium text-pine hover:underline">{copied ? 'Copied' : 'Copy'}</button></dd></div></dl></section><div className="rounded-2xl border border-pine/15 bg-mint p-5"><h2 className="font-bold">Invite friends</h2><p className="mt-1 text-sm text-slate-600">Share your email with friends so they can be added to your groups after signing up.</p></div></div>;
}
