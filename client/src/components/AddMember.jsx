import { useState } from 'react';
import { api } from '../api';
export default function AddMember({ groupId, onAdded }) {
  const [email, setEmail] = useState(''), [msg, setMsg] = useState(''), [bad, setBad] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setBad(true); return setMsg('Enter a valid email'); }
    try { onAdded(await api(`/groups/${groupId}/members`, { method: 'POST', body: { email } })); setEmail(''); setBad(false); setMsg('Member added'); }
    catch (err) { setBad(true); setMsg(err.message); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-1">
      <div className="flex gap-2"><input className="input" placeholder="Friend's email" value={email} onChange={e => setEmail(e.target.value)} /><button className="btn shrink-0">Add</button></div>
      {msg && <p className={`text-xs ${bad ? 'text-red-600' : 'text-pine'}`}>{msg}</p>}
    </form>
  );
}
