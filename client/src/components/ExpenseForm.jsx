import { useState } from 'react';
import Alert from './Alert';
import { ICON } from './Avatar';
const CATS = ['Food', 'Travel', 'Rent', 'Fun', 'Bills', 'Other'];

export default function ExpenseForm({ members, meId, onAdd }) {
  const [f, setF] = useState({ description: '', amount: '', paidBy: meId, category: 'Food' });
  const [split, setSplit] = useState(members.map(m => m._id));
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);

  const toggle = id => setSplit(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const submit = async e => {
    e.preventDefault(); setError('');
    if (!f.description.trim()) return setError('Add a description');
    if (!(Number(f.amount) > 0)) return setError('Amount must be greater than 0');
    if (!split.length) return setError('Pick at least one person to split with');
    setBusy(true);
    try { await onAdd({ ...f, amount: Number(f.amount), splitAmong: split }); setF({ ...f, description: '', amount: '' }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="card space-y-3">
      <h2 className="text-lg font-bold">Add an expense</h2>
      <Alert message={error} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="What was it for?" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
        <input className="input" type="number" min="0" step="0.01" placeholder="Amount (₹)" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
        <select className="input" value={f.paidBy} onChange={e => setF({ ...f, paidBy: e.target.value })}>
          {members.map(m => <option key={m._id} value={m._id}>{m._id === meId ? 'You paid' : `${m.name} paid`}</option>)}
        </select>
        <select className="input" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c} value={c}>{ICON[c]} {c}</option>)}</select>
      </div>
      <fieldset><legend className="mb-1 text-sm font-medium">Split equally between</legend>
        <div className="flex flex-wrap gap-2">
          {members.map(m => (
            <label key={m._id} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${split.includes(m._id) ? 'border-pine bg-mint' : 'border-slate-300'}`}>
              <input type="checkbox" className="sr-only" checked={split.includes(m._id)} onChange={() => toggle(m._id)} />{m.name}
            </label>))}
        </div>
      </fieldset>
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Add expense'}</button>
    </form>
  );
}
