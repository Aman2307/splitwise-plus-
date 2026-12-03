import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Alert from '../components/Alert';
import { Stack } from '../components/Avatar';

const GRAD = ['from-emerald-600 to-teal-500', 'from-orange-500 to-amber-400', 'from-sky-600 to-cyan-500', 'from-violet-600 to-fuchsia-500', 'from-rose-500 to-orange-400'];

export default function Groups() {
  const [groups, setGroups] = useState([]), [name, setName] = useState(''), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  useEffect(() => { api('/groups').then(setGroups).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  const create = async e => {
    e.preventDefault(); setError('');
    if (!name.trim()) return setError('Give the group a name');
    try { const group = await api('/groups', { method: 'POST', body: { name } }); setGroups(g => [group, ...g]); setName(''); } catch (e) { setError(e.message); }
  };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Shared spaces</p><h1 className="page-title">Your groups</h1><p className="mt-2 text-slate-600">Trips, homes, and everything you split together.</p></div><Link to="/expenses/new" className="btn">＋ Add expense</Link></div>
    <form onSubmit={create} className="card flex flex-col gap-2 sm:flex-row"><input className="input" placeholder="Create a new group" value={name} onChange={e => setName(e.target.value)} /><button className="btn shrink-0">Create group</button></form>
    <Alert message={error} />
    {loading ? <p>Loading groups…</p> : groups.length === 0 ? <div className="card py-14 text-center"><p className="text-4xl">🧾</p><p className="mt-2 font-semibold">No groups yet</p><p className="text-sm text-slate-500">Create your first group above.</p></div> : <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{groups.map((g, i) => <li key={g._id}><Link to={`/groups/${g._id}`} className="group block overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className={`h-24 bg-gradient-to-r ${GRAD[i % GRAD.length]}`} /><div className="flex items-end justify-between p-5"><div><h2 className="text-lg font-bold">{g.name}</h2><p className="text-sm text-slate-500">{g.members.length} member{g.members.length !== 1 && 's'}</p></div><Stack names={g.members.map(m => m.name || '?')} /></div></Link></li>)}</ul>}
  </div>;
}
