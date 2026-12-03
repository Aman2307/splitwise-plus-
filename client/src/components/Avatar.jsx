const COLORS = ['bg-emerald-600', 'bg-orange-500', 'bg-sky-600', 'bg-violet-600', 'bg-rose-500', 'bg-amber-500', 'bg-teal-600'];
export const ICON = { Food: '🍕', Travel: '✈️', Rent: '🏠', Fun: '🎉', Bills: '💡', Other: '🧾' };
export default function Avatar({ name = '?', size = 'h-8 w-8' }) {
  const c = COLORS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORS.length];
  return <span title={name} className={`${size} ${c} inline-grid shrink-0 place-items-center rounded-full text-xs font-bold text-white ring-2 ring-white`}>{name[0]?.toUpperCase()}</span>;
}
export const Stack = ({ names }) => <div className="flex -space-x-2">{names.slice(0, 5).map((n, i) => <Avatar key={i} name={n} />)}{names.length > 5 && <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-xs ring-2 ring-white">+{names.length - 5}</span>}</div>;
