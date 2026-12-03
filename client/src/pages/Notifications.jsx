import { useEffect, useMemo, useState } from 'react';
import { api, money } from '../api';
import Alert from '../components/Alert';
import { ICON } from '../components/Avatar';

export default function Notifications() {
  const [items, setItems] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  useEffect(() => { api('/groups').then(data => Promise.all(data.map(async group => ({ group, expenses: await api(`/groups/${group._id}/expenses`) })))).then(rows => setItems(rows.flatMap(({ group, expenses }) => expenses.map(e => ({ ...e, groupName: group.name, groupId: group._id }))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  const heading = useMemo(() => items.length ? `${items.length} updates` : 'You’re all caught up', [items]);
  return <div className="mx-auto max-w-3xl space-y-6"><div><p className="eyebrow">Updates</p><h1 className="page-title">Notifications</h1><p className="mt-2 text-slate-600">{heading}</p></div><Alert message={error} />{loading ? <p>Loading updates…</p> : items.length === 0 ? <div className="card py-14 text-center"><p className="text-4xl">✨</p><p className="mt-2 font-semibold">Nothing new</p><p className="text-sm text-slate-500">Expense and settlement activity will appear here.</p></div> : <div className="space-y-3">{items.map(e => <div key={e._id} className="card flex gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mint text-xl">{e.type === 'settlement' ? '🤝' : ICON[e.category]}</span><div className="min-w-0 flex-1"><p className="font-semibold">{e.type === 'settlement' ? `${e.paidBy.name} settled with ${e.splitAmong[0]?.name || 'the group'}` : `${e.paidBy.name} added “${e.description}”`}</p><p className="mt-1 text-sm text-slate-500">{e.groupName} · {new Date(e.createdAt).toLocaleString()}</p></div><strong>{money(e.amount)}</strong></div>)}</div>}</div>;
}
