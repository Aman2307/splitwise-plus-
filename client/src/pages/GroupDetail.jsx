import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, money } from '../api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import AddMember from '../components/AddMember';
import ExpenseForm from '../components/ExpenseForm';
import Balances from '../components/Balances';
import { ICON, Stack } from '../components/Avatar';

export default function GroupDetail() {
  const { id } = useParams(), { user } = useAuth();
  const [group, setGroup] = useState(null), [expenses, setExpenses] = useState([]), [balances, setBalances] = useState(null);
  const [error, setError] = useState(''), [loading, setLoading] = useState(true), [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ description: '', amount: '', paidBy: '', category: 'Other', splitAmong: [] });

  const refresh = useCallback(async () => {
    try {
      const [g, e, b] = await Promise.all([api(`/groups/${id}`), api(`/groups/${id}/expenses`), api(`/groups/${id}/balances`)]);
      setGroup(g); setExpenses(e); setBalances(b); setError('');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { refresh(); }, [refresh]);

  const byCategory = useMemo(() => {
    const t = {}; expenses.filter(e => e.type === 'expense').forEach(e => (t[e.category] = (t[e.category] || 0) + e.amount));
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  }, [expenses]);
  const mine = balances?.net ? Number(balances.net[String(user.id)] || 0) : 0;
  const total = byCategory.reduce((s, [, v]) => s + v, 0);

  const add = async body => { await api(`/groups/${id}/expenses`, { method: 'POST', body }); await refresh(); };
  const settle = p => add({ description: 'Settlement', amount: p.amount, paidBy: p.from, splitAmong: [p.to], type: 'settlement', category: 'Other' }).catch(e => setError(e.message));
  const remove = async eid => { try { await api(`/groups/${id}/expenses/${eid}`, { method: 'DELETE' }); await refresh(); } catch (e) { setError(e.message); } };
  const startEdit = expense => {
    setEditing(expense._id);
    setEditForm({
      description: expense.description,
      amount: String(expense.amount),
      paidBy: expense.paidBy._id,
      category: expense.category || 'Other',
      splitAmong: expense.splitAmong.map(member => member._id),
      type: expense.type,
    });
  };
  const toggleEditSplit = memberId => setEditForm(form => ({
    ...form,
    splitAmong: form.splitAmong.includes(memberId)
      ? form.splitAmong.filter(id => id !== memberId)
      : [...form.splitAmong, memberId],
  }));
  const saveEdit = async e => {
    e.preventDefault();
    setError('');
    if (!editForm.description.trim() || !(Number(editForm.amount) > 0)) return setError('Description and amount are required');
    if (!editForm.splitAmong.length) return setError('Pick at least one person to split with');
    try {
      await api(`/groups/${id}/expenses/${editing}`, { method: 'PATCH', body: { ...editForm, amount: Number(editForm.amount) } });
      setEditing(null);
      await refresh();
    } catch (err) { setError(err.message); }
  };

  if (loading) return <p>Loading group…</p>;
  if (!group) return <div className="space-y-3"><Alert message={error} /><Link className="underline" to="/">Back to groups</Link></div>;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-pine to-emerald-950 p-6 text-white shadow-lg shadow-pine/20">
        <Link to="/" className="text-sm text-emerald-200 hover:underline">← All groups</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-3xl font-extrabold sm:text-4xl">{group.name}</h1><div className="mt-3"><Stack names={group.members.map(m => m.name)} /></div></div>
          <div className="flex gap-3 text-sm">
            <div className="rounded-2xl bg-white/10 px-4 py-2 backdrop-blur"><p className="text-emerald-200">Total spent</p><p className="text-xl font-bold">{money(total)}</p></div>
            <div className={`rounded-2xl px-4 py-2 ${mine > 0 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : mine < 0 ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-white text-slate-700'}`}><p className={mine > 0 ? 'text-emerald-600' : mine < 0 ? 'text-red-600' : 'text-slate-500'}>{mine > 0 ? 'You are owed' : mine < 0 ? 'You owe' : 'Your balance'}</p>
              <p className="text-xl font-bold">{mine > 0 ? `+${money(mine)}` : mine < 0 ? `-${money(-mine)}` : 'Settled'}</p></div>
          </div>
        </div>
      </div>
      <Alert message={error} />
      <Balances members={group.members} balances={balances} meId={user.id} onSettle={settle} />
      <div className="grid gap-6 md:grid-cols-2">
        <ExpenseForm members={group.members} meId={user.id} onAdd={add} />
        <div className="space-y-6">
          <section className="card space-y-2"><h2 className="text-lg font-bold">Add people</h2><AddMember groupId={id} onAdded={g => setGroup(g)} /></section>
          {total > 0 && (
            <section className="card space-y-2"><h2 className="text-lg font-bold">Spending by category</h2>
              {byCategory.map(([c, v]) => (
                <div key={c} className="text-sm"><div className="flex justify-between"><span>{ICON[c]} {c}</span><span>{money(v)}</span></div>
                  <div className="h-2 rounded bg-mint"><div className="h-2 rounded bg-pine" style={{ width: `${(v / total) * 100}%` }} /></div></div>))}
            </section>)}
        </div>
      </div>
      <section className="space-y-2"><h2 className="text-lg font-bold">Activity</h2>
        {expenses.length === 0 ? <p className="card text-slate-600">No expenses yet. Add the first one above.</p> : (
          <ul className="space-y-2">{expenses.map(e => (
            <li key={e._id} className="card !py-3">
              {editing === e._id ? (
                <form onSubmit={saveEdit} className="space-y-3">
                  <div className="flex items-center justify-between"><h3 className="font-bold">Edit expense</h3><button type="button" className="text-sm text-slate-500 hover:underline" onClick={() => setEditing(null)}>Cancel</button></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input className="input" value={editForm.description} onChange={event => setEditForm(form => ({ ...form, description: event.target.value }))} placeholder="Description" />
                    <input className="input" type="number" min="0.01" step="0.01" value={editForm.amount} onChange={event => setEditForm(form => ({ ...form, amount: event.target.value }))} placeholder="Amount" />
                    <select className="input" value={editForm.paidBy} onChange={event => setEditForm(form => ({ ...form, paidBy: event.target.value }))}>{group.members.map(member => <option key={member._id} value={member._id}>{member._id === user.id ? 'You paid' : `${member.name} paid`}</option>)}</select>
                    {editForm.type !== 'settlement' && <select className="input" value={editForm.category} onChange={event => setEditForm(form => ({ ...form, category: event.target.value }))}>{['Food', 'Travel', 'Rent', 'Fun', 'Bills', 'Other'].map(category => <option key={category}>{category}</option>)}</select>}
                  </div>
                  {editForm.type !== 'settlement' && <fieldset><legend className="mb-2 text-sm font-medium">Split equally between</legend><div className="flex flex-wrap gap-2">{group.members.map(member => <label key={member._id} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${editForm.splitAmong.includes(member._id) ? 'border-pine bg-mint' : 'border-slate-300'}`}><input type="checkbox" className="sr-only" checked={editForm.splitAmong.includes(member._id)} onChange={() => toggleEditSplit(member._id)} />{member.name}</label>)}</div></fieldset>}
                  <button className="btn" type="submit">Save changes</button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint text-lg">{e.type === 'settlement' ? '🤝' : ICON[e.category]}</span><div><p className="font-semibold">{e.type === 'settlement' ? `${e.paidBy.name} paid ${e.splitAmong[0]?.name}` : e.description}</p>
                    <p className="text-xs text-slate-500">{e.type === 'expense' ? `${e.paidBy.name} paid · split ${e.splitAmong.length} way${e.splitAmong.length > 1 ? 's' : ''} · ${e.category}` : 'Settlement'} · {new Date(e.createdAt).toLocaleDateString()}</p></div></div>
                  <div className="flex items-center gap-3"><b className={e.type === 'settlement' ? 'text-pine' : ''}>{money(e.amount)}</b>
                    {e.type === 'expense' && <button className="text-sm font-semibold text-pine hover:underline" onClick={() => startEdit(e)}>Edit</button>}
                    <button aria-label="Delete" className="text-sm text-red-600 hover:underline" onClick={() => remove(e._id)}>Delete</button></div>
                </div>
              )}
            </li>))}</ul>)}
      </section>
    </div>
  );
}
