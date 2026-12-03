import { money } from '../api';
import Avatar from './Avatar';
export default function Balances({ members, balances, meId, onSettle }) {
  if (!balances) return null;
  const idOf = id => String(id || '');
  const who = id => members.find(m => idOf(m._id) === idOf(id))?.name || 'Someone';
  const lbl = id => (idOf(id) === idOf(meId) ? 'You' : who(id));
  const youOwe = balances.plan.filter(p => idOf(p.from) === idOf(meId)).reduce((sum, p) => sum + Number(p.amount), 0);
  const owedToYou = balances.plan.filter(p => idOf(p.to) === idOf(meId)).reduce((sum, p) => sum + Number(p.amount), 0);
  return (
    <section className="card space-y-3">
      <h2 className="text-lg font-bold">Settle up</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-orange-50 p-3"><p className="text-xs font-medium text-slate-500">You owe</p><p className="mt-1 text-lg font-extrabold text-owed">{money(youOwe)}</p></div>
        <div className="rounded-xl bg-mint p-3"><p className="text-xs font-medium text-slate-500">Friends owe you</p><p className="mt-1 text-lg font-extrabold text-pine">{money(owedToYou)}</p></div>
      </div>
      {balances.plan.length === 0 ? <p className="rounded-xl bg-mint p-3 font-medium text-pine">🎉 Everyone is settled. Nothing owed.</p> : (
        <ul className="space-y-2">
          {balances.plan.map((p, i) => (
            <li key={i} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${idOf(p.from) === idOf(meId) ? 'border-red-200 bg-red-50' : idOf(p.to) === idOf(meId) ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
              <span className="flex items-center gap-2"><Avatar name={who(p.from)} /><span><b>{lbl(p.from)}</b> {idOf(p.from) === idOf(meId) ? 'owe' : 'owes'} <b>{lbl(p.to)}</b></span></span>
              <span className="flex items-center gap-3"><b className={idOf(p.from) === idOf(meId) ? 'text-red-700' : idOf(p.to) === idOf(meId) ? 'text-emerald-700' : 'text-slate-700'}>{idOf(p.from) === idOf(meId) ? '-' : '+'}{money(p.amount)}</b>
                {idOf(p.from) === idOf(meId) && <button className="btn !px-3 !py-1 text-sm" onClick={() => onSettle(p)}>Mark as paid</button>}</span>
            </li>))}
        </ul>)}
      <p className="text-xs text-slate-500">Debts are simplified to the fewest possible payments.</p>
    </section>
  );
}
