import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import Avatar, { Stack } from '../components/Avatar';

export default function Admin() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/groups').then(setGroups).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const removeMember = async (groupId, memberId) => {
    try {
      const updated = await api(`/groups/${groupId}/members/${memberId}`, { method: 'DELETE' });
      setGroups(items => items.map(g => g._id === groupId ? updated : g));
      setError('');
    } catch (e) { setError(e.message); }
  };

  const deleteGroup = async groupId => {
    if (!window.confirm('Delete this group and all its expenses and recurring bills?')) return;
    try {
      await api(`/groups/${groupId}`, { method: 'DELETE' });
      setGroups(items => items.filter(g => g._id !== groupId));
      setError('');
    } catch (e) { setError(e.message); }
  };

  const managed = groups.filter(g => String(g.createdBy) === String(user.id));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div><p className="eyebrow">Creator tools</p><h1 className="page-title">Admin panel</h1><p className="mt-2 text-slate-600">Manage groups you created and control their membership.</p></div>
      <Alert message={error} />
      {loading ? <p>Loading admin settings…</p> : managed.length === 0 ? (
        <div className="card py-14 text-center"><p className="text-4xl">🛡️</p><p className="mt-2 font-semibold">No managed groups</p><p className="mt-1 text-sm text-slate-500">Create a group to access admin controls.</p><Link to="/groups" className="btn mt-4 inline-block">Go to groups</Link></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {managed.map(group => (
            <section key={group._id} className="card space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-xl font-bold">{group.name}</h2><p className="text-sm text-slate-500">{group.members.length} member{group.members.length !== 1 && 's'}</p></div>
                <Stack names={group.members.map(member => member.name)} />
              </div>
              <div className="space-y-2">
                {group.members.map(member => (
                  <div key={member._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="flex items-center gap-2"><Avatar name={member.name} /><span className="text-sm font-semibold">{member.name}{String(member._id) === String(user.id) ? ' (you)' : ''}</span></span>
                    {String(member._id) !== String(user.id) && <button className="text-xs font-semibold text-red-600 hover:underline" onClick={() => removeMember(group._id, member._id)}>Remove</button>}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Link to={`/groups/${group._id}`} className="text-sm font-semibold text-pine hover:underline">Open group</Link>
                <button className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => deleteGroup(group._id)}>Delete group</button>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
