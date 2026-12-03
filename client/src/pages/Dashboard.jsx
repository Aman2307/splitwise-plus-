import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { Stack } from '../components/Avatar';
import Alert from '../components/Alert';
const GRAD = ['from-emerald-600 to-teal-500', 'from-orange-500 to-amber-400', 'from-sky-600 to-cyan-500', 'from-violet-600 to-fuchsia-500', 'from-rose-500 to-orange-400'];

export default function Dashboard() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]), [activity, setActivity] = useState([]), [balances, setBalances] = useState([]), [groupBalances, setGroupBalances] = useState({}), [settlementRows, setSettlementRows] = useState([]), [bills, setBills] = useState([]), [billForm, setBillForm] = useState({ name: '', amount: '', frequency: 'Monthly', nextDate: '', group: '' }), [loading, setLoading] = useState(true), [error, setError] = useState(''), [name, setName] = useState('');
  useEffect(() => {
    Promise.all([api('/groups'), api('/bills')]).then(async ([data, recurringBills]) => {
      setBills(recurringBills);
      setGroups(data);
      if (data[0] && !billForm.group) setBillForm(f => ({ ...f, group: data[0]._id }));
      const details = await Promise.all(data.map(async g => {
        const [expenses, balance] = await Promise.all([api(`/groups/${g._id}/expenses`), api(`/groups/${g._id}/balances`)]);
        return { group: g, expenses, balance };
      }));
      setBalances(details.map(d => d.balance));
      setGroupBalances(Object.fromEntries(details.map(d => [d.group._id, d.balance])));
      setSettlementRows(details.flatMap(d => d.balance.plan.map(p => ({
        ...p,
        groupId: d.group._id,
        groupName: d.group.name,
        fromName: d.group.members.find(m => String(m._id) === String(p.from))?.name || 'Someone',
        toName: d.group.members.find(m => String(m._id) === String(p.to))?.name || 'Someone',
      }))));
      setActivity(details.flatMap(({ group, expenses }) => expenses.map(e => ({ ...e, groupName: group.name }))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    }).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const create = async e => {
    e.preventDefault(); setError('');
    if (!name.trim()) return setError('Give the group a name');
    try { const g = await api('/groups', { method: 'POST', body: { name } }); setGroups([{ ...g, members: [{ name: user.name }] }, ...groups]); setName(''); }
    catch (err) { setError(err.message); }
  };

  const createBill = async e => {
    e.preventDefault(); setError('');
    if (!billForm.name.trim() || !(Number(billForm.amount) > 0) || !billForm.nextDate || !billForm.group) {
      return setError('Complete all recurring bill fields');
    }
    try {
      const bill = await api('/bills', { method: 'POST', body: { ...billForm, amount: Number(billForm.amount) } });
      const withGroupName = { ...bill, group: groups.find(g => g._id === billForm.group) || bill.group };
      setBills(items => [...items, withGroupName].sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate)));
      setBillForm(f => ({ ...f, name: '', amount: '', nextDate: '' }));
    } catch (err) { setError(err.message); }
  };
  const removeBill = async id => {
    try { await api(`/bills/${id}`, { method: 'DELETE' }); setBills(items => items.filter(b => b._id !== id)); }
    catch (err) { setError(err.message); }
  };
  const settle = async payment => {
    try {
      await api(`/groups/${payment.groupId}/expenses`, { method: 'POST', body: { description: 'Settlement', amount: payment.amount, paidBy: payment.from, splitAmong: [payment.to], type: 'settlement', category: 'Other' } });
      const [expenses, balance] = await Promise.all([api(`/groups/${payment.groupId}/expenses`), api(`/groups/${payment.groupId}/balances`)]);
      setGroupBalances(current => ({ ...current, [payment.groupId]: balance }));
      setSettlementRows(rows => rows.filter(r => !(r.groupId === payment.groupId && r.from === payment.from && r.to === payment.to)));
      setActivity(current => [...expenses.map(e => ({ ...e, groupName: payment.groupName })), ...current]);
    } catch (err) { setError(err.message); }
  };

  const totalSpent = useMemo(() => activity.filter(e => e.type === 'expense').reduce((sum, e) => sum + Number(e.amount), 0), [activity]);
  const youOwe = useMemo(() => balances.reduce((sum, b) => {
    const key = String(user.id);
    const mine = Number(b.net[key] || 0);
    return sum + (mine < 0 ? -mine : 0);
  }, 0), [balances, user.id]);
  const owedToYou = useMemo(() => balances.reduce((sum, b) => {
    const mine = Number(b.net[String(user.id)] || 0);
    return sum + (mine > 0 ? mine : 0);
  }, 0), [balances, user.id]);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-slate-500">Good to see you, {user.name.split(' ')[0]} 👋</p><h1 className="text-3xl font-extrabold sm:text-4xl">Your money, together</h1><p className="mt-2 text-slate-600">Keep every shared expense clear and fair.</p></div><Link to="/expenses/new" className="btn">＋ Add expense</Link></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="stat-card"><p className="stat-label">Total tracked</p><p className="stat-value">{money(totalSpent)}</p><p className="text-xs text-slate-500">Across all your groups</p></div>
        <div className="stat-card border-red-200 bg-red-50"><p className="stat-label text-red-700">You owe</p><p className="stat-value text-red-700">{money(youOwe)}</p><p className="text-xs text-red-600/70">Across all groups</p></div>
        <div className="stat-card border-emerald-200 bg-emerald-50"><p className="stat-label text-emerald-700">Friends owe you</p><p className="stat-value text-emerald-700">{money(owedToYou)}</p><p className="text-xs text-emerald-600/70">Across all groups</p></div>
      </div>
      <form onSubmit={create} className="card flex flex-col gap-2 sm:flex-row"><input className="input" placeholder="New group, e.g. Goa trip" value={name} onChange={e => setName(e.target.value)} /><button className="btn shrink-0">Create group</button></form>
      <Alert message={error} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-4">
          <div><p className="eyebrow">Automation</p><h2 className="text-xl font-bold">Recurring bills</h2></div>
          <form onSubmit={createBill} className="space-y-2">
            <input className="input" placeholder="Bill name" value={billForm.name} onChange={e => setBillForm(f => ({ ...f, name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input" type="number" min="0.01" step="0.01" placeholder="Amount" value={billForm.amount} onChange={e => setBillForm(f => ({ ...f, amount: e.target.value }))} />
              <select className="input" value={billForm.frequency} onChange={e => setBillForm(f => ({ ...f, frequency: e.target.value }))}>{['Weekly', 'Monthly', 'Quarterly', 'Yearly'].map(f => <option key={f}>{f}</option>)}</select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className="input" type="date" value={billForm.nextDate} onChange={e => setBillForm(f => ({ ...f, nextDate: e.target.value }))} />
              <select className="input" value={billForm.group} onChange={e => setBillForm(f => ({ ...f, group: e.target.value }))}>{groups.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}</select>
            </div>
            <button className="btn w-full" disabled={!groups.length}>Add recurring bill</button>
          </form>
          <div className="space-y-2">
            {bills.length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No recurring bills yet.</p> : bills.slice(0, 4).map(bill => (
              <div key={bill._id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                <div><p className="font-semibold">{bill.name}</p><p className="text-xs text-slate-500">{bill.group?.name || 'Group'} · {bill.frequency} · {new Date(bill.nextDate).toLocaleDateString()}</p></div>
                <div className="flex items-center gap-2"><b>{money(bill.amount)}</b><button aria-label={`Delete ${bill.name}`} className="text-xs text-red-600 hover:underline" onClick={() => removeBill(bill._id)}>×</button></div>
              </div>
            ))}
          </div>
        </section>

        <section className="card space-y-4">
          <div><p className="eyebrow">Payments</p><h2 className="text-xl font-bold">Settlements</h2></div>
          {settlementRows.length === 0 ? <div className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">Everyone is settled.</div> : <div className="space-y-2">{settlementRows.slice(0, 5).map((p, i) => {
            const mine = String(p.from) === String(user.id);
            return <div key={`${p.groupId}-${i}`} className={`rounded-xl border p-3 ${mine ? 'border-red-200 bg-red-50' : String(p.to) === String(user.id) ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-sm"><b>{mine ? 'You' : p.fromName}</b> owe <b>{String(p.to) === String(user.id) ? 'you' : p.toName}</b></p>
              <p className="mt-1 text-xs text-slate-500">{p.groupName}</p>
              <div className="mt-2 flex items-center justify-between"><b className={mine ? 'text-red-700' : 'text-emerald-700'}>{mine ? '-' : '+'}{money(p.amount)}</b>{mine && <button className="btn !px-3 !py-1 text-xs" onClick={() => settle(p)}>Mark paid</button>}</div>
            </div>;
          })}</div>}
          <Link to="/notifications" className="inline-block text-sm font-semibold text-pine hover:underline">View payment activity</Link>
        </section>

      </div>
      {loading ? <p>Loading groups…</p> : groups.length === 0 ? (
        <div className="card py-12 text-center"><p className="text-4xl">🧾</p><p className="mt-2 font-semibold">No groups yet</p><p className="text-sm text-slate-500">Create one above, then add friends by email.</p></div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g, i) => (
            <li key={g._id}>{(() => {
              const mine = Number(groupBalances[g._id]?.net?.[String(user.id)] || 0);
              return <Link to={`/groups/${g._id}`} className={`group block overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${mine < 0 ? 'border-red-200' : mine > 0 ? 'border-emerald-200' : 'border-slate-200/70'}`}>
              <div className={`h-16 bg-gradient-to-r ${GRAD[i % GRAD.length]}`} />
              <div className="flex items-end justify-between p-4"><div><h2 className="text-lg font-bold">{g.name}</h2><p className="text-sm text-slate-500">{g.members.length} member{g.members.length !== 1 && 's'}</p></div>
                <Stack names={g.members.map(m => m.name || '?')} /></div>
              <div className={`border-t px-4 py-3 text-sm font-bold ${mine < 0 ? 'border-red-100 bg-red-50 text-red-700' : mine > 0 ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-slate-100 bg-slate-50 text-slate-600'}`}>{mine < 0 ? `You owe ${money(-mine)}` : mine > 0 ? `You are owed ${money(mine)}` : 'Settled'}</div>
            </Link>; })()}</li>))}
        </ul>)}
      {activity.length > 0 && <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Recent activity</h2><Link to="/notifications" className="text-sm font-semibold text-pine hover:underline">View all</Link></div><div className="grid gap-2 md:grid-cols-2">{activity.slice(0, 6).map(e => <Link key={e._id} to={`/groups/${e.group}`} className="card flex items-center justify-between !p-4 transition hover:-translate-y-0.5 hover:shadow-md"><div><p className="font-semibold">{e.description}</p><p className="text-xs text-slate-500">{e.groupName} · {new Date(e.createdAt).toLocaleDateString()}</p></div><strong>{money(e.amount)}</strong></Link>)}</div></section>}
    </div>
  );
}
