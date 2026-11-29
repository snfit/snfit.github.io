import { useState } from 'react';
import { Line } from 'react-chartjs-2';
import { CategoryScale, Chart as ChartJS, Filler, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { CalendarDays, Check, Dumbbell, Scale, Trash2 } from 'lucide-react';
import { useApp } from '../store.jsx';
import { fmtDate, nf, todayISO, uid } from '../lib/utils.js';
import { PageTitle } from '../components/ui.jsx';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);
ChartJS.defaults.color = '#9ca3af';
ChartJS.defaults.borderColor = 'rgba(255,255,255,.06)';
ChartJS.defaults.font.family = 'Inter, system-ui, sans-serif';

export default function Progress() {
  const { data, update, currentWeight } = useApp();
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState('');
  const [msg, setMsg] = useState('');
  const weights = [...data.weights].sort((a, b) => a.date.localeCompare(b.date));
  const target = +data.goal.targetWeight;
  const start = +data.goal.startWeight;

  function submit(e) {
    e.preventDefault();
    const w = parseFloat(weight);
    if (!(w >= 30 && w <= 300)) { setMsg('Entre un poids valide.'); return; }
    update((d) => {
      const ex = d.weights.find((x) => x.date === date);
      if (ex) ex.weight = w; else d.weights.push({ id: uid(), date, weight: w });
      return d;
    });
    setWeight(''); setMsg('Poids enregistré ✓');
    setTimeout(() => setMsg(''), 2000);
  }

  const chartData = {
    labels: weights.map((w) => fmtDate(w.date)),
    datasets: [
      { label: 'Poids', data: weights.map((w) => w.weight), borderColor: '#a3e635', backgroundColor: 'rgba(163,230,53,.15)', fill: true, tension: 0.3, pointRadius: 4, borderWidth: 2.5 },
      { label: 'Objectif', data: weights.map(() => target), borderColor: '#f97316', borderDash: [6, 6], pointRadius: 0, borderWidth: 1.5 },
    ],
  };
  const options = {
    responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: { tooltip: { callbacks: { label: (c) => ` ${c.dataset.label} : ${nf(c.raw, 1)} kg` } } },
    scales: { x: { grid: { display: false } }, y: { suggestedMin: Math.min(target, start) - 2, suggestedMax: Math.max(target, start) + 2 } },
  };

  const totalSets = data.workouts.reduce((s, w) => s + (w.setsDone || 0), 0);
  const totalMin = data.workouts.reduce((s, w) => s + (w.minutes || 0), 0);
  const change = currentWeight - start;

  return (
    <div className="space-y-5">
      <PageTitle title="Suivi" subtitle="Pèse-toi le matin à jeun, 1 à 3 fois par semaine, et regarde la tendance." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Scale} label="Poids actuel" value={`${nf(currentWeight, 1)} kg`} />
        <Kpi icon={Scale} label="Évolution" value={`${change > 0 ? '+' : ''}${nf(change, 1)} kg`} accent={(data.goal.type === 'fat_loss' ? change < 0 : change > 0) ? 'text-lime-400' : ''} />
        <Kpi icon={Dumbbell} label="Séances terminées" value={data.workouts.length} sub={`${nf(totalSets)} séries`} />
        <Kpi icon={CalendarDays} label="Temps d’entraînement" value={`${nf(totalMin / 60, 1)} h`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={submit} className="card space-y-3 p-5">
          <h2 className="font-semibold">Nouvelle pesée</h2>
          <div><label className="label" htmlFor="w-date">Date</label><input id="w-date" type="date" className="inp" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} required /></div>
          <div><label className="label" htmlFor="w-kg">Poids (kg)</label><input id="w-kg" type="number" step="0.1" inputMode="decimal" className="inp num" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder={nf(currentWeight, 1)} required /></div>
          <button className="btn-primary w-full"><Check className="h-4 w-4" />Enregistrer</button>
          {msg && <p className="text-center text-sm text-lime-400" role="status">{msg}</p>}
        </form>
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Évolution du poids</h2>
          <div className="relative h-72">
            {weights.length ? <Line data={chartData} options={options} aria-label="Graphique du poids" /> : <p className="grid h-full place-items-center text-sm text-gray-500">Ajoute une pesée pour voir ta courbe.</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Pesées</h2>
          <ul className="max-h-80 space-y-1 overflow-y-auto">
            {[...weights].reverse().map((w) => (
              <li key={w.id || w.date} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-white/5">
                <span className="text-sm text-gray-300">{fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span className="flex items-center gap-2"><b className="num">{nf(w.weight, 1)} kg</b>
                  <button className="grid h-10 w-10 place-items-center rounded-lg text-gray-500 hover:text-red-400" aria-label="Supprimer"
                    onClick={() => confirm('Supprimer cette pesée ?') && update((d) => { d.weights = d.weights.filter((x) => x.date !== w.date); return d; })}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Historique des séances</h2>
          {data.workouts.length === 0 ? <p className="text-sm text-gray-500">Termine ta première séance pour la voir ici.</p> : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {[...data.workouts].reverse().map((w) => (
                <li key={w.id} className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2 text-sm">
                  <span><b>{w.name}</b> <span className="text-xs text-gray-500">· {fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span></span>
                  <span className="text-xs text-gray-400 num">{w.setsDone}/{w.total} séries · {w.minutes} min</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const Kpi = ({ icon: Icon, label, value, sub, accent = '' }) => (
  <div className="card p-4">
    <div className="flex items-center justify-between text-xs text-gray-400"><span>{label}</span><Icon className="h-4 w-4 text-gray-600" /></div>
    <p className={`mt-1 font-display text-2xl font-bold num ${accent}`}>{value}</p>
    {sub && <p className="text-xs text-gray-500">{sub}</p>}
  </div>
);
