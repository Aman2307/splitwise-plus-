import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ExpenseForm from '../components/ExpenseForm';

export default function AddExpense() {
  const { user } = useAuth(), nav = useNavigate();
  const [groups, setGroups] = useState([]), [selected, setSelected] = useState(''), [group, setGroup] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  useEffect(() => { api('/groups').then(data => { setGroups(data); if (data[0]) setSelected(data[0]._id); }).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (!selected) return setGroup(null); api(`/groups/${selected}`).then(setGroup).catch(e => setError(e.message)); }, [selected]);
  const add = async body => { await api(`/groups/${selected}/expenses`, { method: 'POST', body }); nav(`/groups/${selected}`); };
  return <div className="mx-auto max-w-3xl space-y-6">
    <div><p className="eyebrow">New transaction</p><h1 className="page-title">Add an expense</h1><p className="mt-2 text-slate-600">Record it once and everyone sees the updated balance.</p></div>
    <Alert message={error} />
    {loading ? <p>Loading groups…</p> : groups.length === 0 ? <div className="card text-center"><p className="font-semibold">Create a group first</p><Link to="/groups" className="mt-3 inline-block text-pine underline">Go to groups</Link></div> : <>
      <label className="block text-sm font-semibold">Group<select className="input mt-2" value={selected} onChange={e => setSelected(e.target.value)}>{groups.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}</select></label>
      {group && <ExpenseForm members={group.members} meId={user.id} onAdd={add} />}
    </>}
  </div>;
}
