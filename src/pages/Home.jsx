import { Camera, CheckCircle2, Clock, Droplets, Footprints, Lightbulb, Play, Target, Utensils } from 'lucide-react';
import { DEMO, SCAN_ENABLED } from '../lib/backend.js';
import { useApp } from '../store.jsx';
import { GOALS, WEEKDAYS, goalTips } from '../lib/plan.js';
import { fmtDate, nf, todayISO, weekStart, weekdayIndex } from '../lib/utils.js';
import { GOAL_ICONS, Progress } from '../components/ui.jsx';

export function todaySession(plan) {
  const today = WEEKDAYS[weekdayIndex()];
  const s = plan.sessions.find((x) => x.day === today);
  if (s) return { session: s, isToday: true };
  for (let k = 1; k <= 7; k++) {
    const d = WEEKDAYS[(weekdayIndex() + k) % 7];
    const n = plan.sessions.find((x) => x.day === d);
    if (n) return { session: n, isToday: false };
  }
  return { session: plan.sessions[0], isToday: false };
}

export default function Home({ go }) {
  const { data, plan, nutrition, currentWeight } = useApp();
  const { profile, goal } = data;
  const GoalIcon = GOAL_ICONS[goal.type];
  const { session, isToday } = todaySession(plan);
  const doneToday = data.workouts.some((w) => w.date === todayISO() && w.sessionKey === session.key);

  const ws = weekStart().getTime();
  const weekDone = data.workouts.filter((w) => new Date(w.date + 'T12:00:00').getTime() >= ws).length;

  const meals = data.meals.filter((m) => m.date === todayISO());
  const eaten = meals.reduce((s, m) => ({ kcal: s.kcal + m.kcal, p: s.p + m.protein_g }), { kcal: 0, p: 0 });

  const start = +goal.startWeight, target = +goal.targetWeight;
  const totalDiff = target - start;
  const progressPct = Math.abs(totalDiff) < 0.1 ? 100 : Math.max(0, Math.min(100, ((currentWeight - start) / totalDiff) * 100));
  const end = new Date(goal.startDate + 'T00:00:00'); end.setDate(end.getDate() + goal.weeks * 7);
  const weeksLeft = Math.max(0, Math.ceil((end - new Date()) / (7 * 864e5)));

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-lime-400/15 via-gray-900 to-orange-500/10 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-400/10 blur-3xl" />
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-lime-400">{GOALS[goal.type].label}</p>
        <h1 className="mt-1 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">Salut {profile.name} 👋</h1>
        <p className="mt-3 max-w-xl text-gray-300">
          {isToday ? (doneToday ? 'Séance du jour terminée, bravo ! Récupère bien.' : `Aujourd’hui : ${session.name}. On y va ?`) : `Jour de repos. Prochaine séance : ${session.day.toLowerCase()} (${session.name}).`}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-primary" onClick={() => go('program', { session: session.key })}><Play className="h-4 w-4" />{isToday && !doneToday ? 'Commencer la séance' : 'Voir la séance'}</button>
          {SCAN_ENABLED || DEMO
            ? <button className="btn-ghost" onClick={() => go('nutrition', { scan: true })}><Camera className="h-4 w-4" />Scanner un plat</button>
            : <button className="btn-ghost" onClick={() => go('nutrition')}><Utensils className="h-4 w-4" />Mes repas du jour</button>}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><GoalIcon className="h-4 w-4 text-lime-400" />Mon objectif</h2>
            <span className="text-xs text-gray-500">{weeksLeft} sem. restantes · fin le {fmtDate(todayISO(end),{ day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <Stat label="Départ" value={`${nf(start, 1)} kg`} />
            <Stat label="Actuel" value={`${nf(currentWeight, 1)} kg`} accent />
            <Stat label="Cible" value={`${nf(target, 1)} kg`} />
          </div>
          <Progress value={progressPct} max={100} className="mt-4 !h-3" />
          <p className="mt-2 text-xs text-gray-500">{nf(progressPct)} % du chemin parcouru · pèse-toi chaque semaine dans « Suivi ».</p>
        </div>

        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4 text-lime-400" />Cette semaine</h2>
          <p className="mt-3 font-display text-4xl font-bold num">{weekDone}<span className="text-xl text-gray-500"> / {goal.days}</span></p>
          <p className="text-sm text-gray-400">séances terminées</p>
          <Progress value={weekDone} max={goal.days} className="mt-3" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5 sm:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Calories du jour</h2>
            <button className="text-xs font-semibold text-lime-400" onClick={() => go('nutrition')}>Détails →</button>
          </div>
          <div className="mt-3 space-y-3">
            <div>
              <div className="flex justify-between text-sm"><span className="text-gray-400">Calories</span><span className="num"><b>{nf(eaten.kcal)}</b> / {nf(nutrition.calories)} kcal</span></div>
              <Progress value={eaten.kcal} max={nutrition.calories} className="mt-1.5" color={eaten.kcal > nutrition.calories * 1.1 ? 'bg-orange-500' : 'bg-lime-400'} />
            </div>
            <div>
              <div className="flex justify-between text-sm"><span className="text-gray-400">Protéines</span><span className="num"><b>{nf(eaten.p)}</b> / {nutrition.protein} g</span></div>
              <Progress value={eaten.p} max={nutrition.protein} className="mt-1.5" color="bg-sky-400" />
            </div>
          </div>
        </div>
        <MiniStat icon={Droplets} color="text-sky-400" label="Eau" value={`${nf(nutrition.water, 1)} L`} sub="par jour" />
        <MiniStat icon={Footprints} color="text-orange-400" label="Pas" value={nf(nutrition.steps)} sub="par jour" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Clock className="h-4 w-4 text-lime-400" />Ma semaine d’entraînement</h2>
          <ul className="mt-3 space-y-2">
            {plan.sessions.map((s) => {
              const done = data.workouts.some((w) => w.sessionKey === s.key && new Date(w.date + 'T12:00:00').getTime() >= ws);
              return (
                <li key={s.key}>
                  <button onClick={() => go('program', { session: s.key })} className="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2.5 text-left hover:border-white/15">
                    <span className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-bold ${done ? 'bg-lime-400 text-black' : 'bg-white/5 text-gray-400'}`}>{done ? '✓' : s.day.slice(0, 3)}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.name}</span><span className="block truncate text-xs text-gray-500">{s.focus}</span></span>
                    <span className="text-xs text-gray-500 num">~{s.estimated} min</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-orange-400" />Conseils pour ton objectif</h2>
          <ul className="mt-3 space-y-3">
            {goalTips(goal.type).map((t) => <li key={t} className="flex gap-2 text-sm text-gray-300"><Target className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />{t}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

const Stat = ({ label, value, accent }) => (
  <div><p className="text-xs text-gray-500">{label}</p><p className={`font-display text-2xl font-bold num ${accent ? 'text-lime-400' : ''}`}>{value}</p></div>
);
const MiniStat = ({ icon: Icon, color, label, value, sub }) => (
  <div className="card p-5">
    <div className="flex items-center justify-between text-xs text-gray-400"><span>{label}</span><Icon className={`h-4 w-4 ${color}`} /></div>
    <p className="mt-2 font-display text-3xl font-bold num">{value}</p>
    <p className="text-xs text-gray-500">{sub}</p>
  </div>
);
