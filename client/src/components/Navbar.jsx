import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
export default function Navbar() {
  const { user, logout } = useAuth(), nav = useNavigate();
  const links = [['/', 'Dashboard'], ['/groups', 'Groups'], ['/expenses/new', 'Add expense'], ['/analytics', 'Analytics'], ['/notifications', 'Notifications'], ['/admin', 'Admin']];
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-pine text-white">S+</span>Splitwise<span className="text-owed">+</span></Link>
        {user ? (
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 text-sm">
            <nav className="flex min-w-0 gap-1 overflow-x-auto">
              {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `whitespace-nowrap rounded-lg px-2.5 py-2 font-medium transition ${isActive ? 'bg-mint text-pine' : 'text-slate-600 hover:bg-slate-100'}`}>{label}</NavLink>)}
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              <Link to="/profile" className="hidden items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-mint sm:flex"><Avatar name={user.name} />{user.name}</Link>
              <button className="rounded-xl border border-slate-200 px-3 py-1.5 hover:bg-mint" onClick={() => { logout(); nav('/login'); }}>Log out</button>
            </div>
          </div>
        ) : (
          <nav className="flex items-center gap-3 text-sm font-medium"><Link to="/login">Log in</Link><Link className="btn !py-1.5 text-sm" to="/register">Sign up</Link></nav>
        )}
      </div>
    </header>
  );
}
