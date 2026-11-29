import { useState } from 'react';
import { Check, CheckCircle2, Clock, Flame, Info, Repeat, RotateCcw, Timer, Youtube } from 'lucide-react';
import { useApp } from '../store.jsx';
import { useTimer } from '../components/RestTimer.jsx';
import { EXERCISE_BY_ID, EQUIP_LABELS, exerciseVideoUrl } from '../data/exercises.js';
import { GOALS, PLACES, candidatesFor } from '../lib/plan.js';
import { fmtRest, todayISO, uid } from '../lib/utils.js';
import { ExerciseMedia, Modal, PageTitle, Progress } from '../components/ui.jsx';
import ExerciseModal from '../components/ExerciseModal.jsx';
import { todaySession } from './Home.jsx';

export default function Program({ nav }) {
  const { data, plan, update } = useApp();
  const timer = useTimer();
  const [selKey, setSelKey] = useState(() => nav.session || todaySession(plan).session.key);
  const [detail, setDetail] = useState(null);
  const [swapFor, setSwapFor] = useState(null);
  const [toast, setToast] = useState('');

  const session = plan.sessions.find((s) => s.key === selKey) || plan.sessions[0];
  const progress = data.active[session.key] || { sets: {}, loads: {} };
  const done = Object.values(progress.sets).filter(Boolean).length;

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2600); };

  function toggleSet(it, si) {
    const k = `${it.slot}-${si}`;
    const turningOn = !progress.sets[k];
    update((d) => {
      const a = d.active[session.key] || (d.active[session.key] = { sets: {}, loads: {}, startedAt: Date.now() });
      if (turningOn) a.sets[k] = true; else delete a.sets[k];
      return d;
    });
    if (turningOn && it.rest) timer.start(it.rest, EXERCISE_BY_ID[it.exerciseId].name);
  }
  function setLoad(it, si, value) {
    update((d) => {
      const a = d.active[session.key] || (d.active[session.key] = { sets: {}, loads: {}, startedAt: Date.now() });
      a.loads[`${it.slot}-${si}`] = value;
      return d;
    });
  }
  function resetSession() {
    if (!confirm('Décocher toutes les séries de cette séance ?')) return;
    update((d) => { delete d.active[session.key]; return d; });
  }
  function finish() {
    if (done === 0 && !confirm('Aucune série validée. Enregistrer quand même la séance ?')) return;
    update((d) => {
      const a = d.active[session.key] || { sets: {}, loads: {} };
      session.items.forEach((it) => {
        if (it.cardio) return;
        const prev = d.lastLoads[it.exerciseId] || [];
        d.lastLoads[it.exerciseId] = Array.from({ length: it.sets }, (_, si) => {
          const v = a.loads[`${it.slot}-${si}`];
          return v !== undefined && v !== '' ? v : prev[si] ?? '';
        });
      });
      const minutes = a.startedAt ? Math.round((Date.now() - a.startedAt) / 60000) : session.estimated;
      d.workouts.push({ id: uid(), date: todayISO(), sessionKey: session.key, name: session.name, setsDone: done, total: session.totalSets, minutes: Math.min(minutes, 240) });
      delete d.active[session.key];
      return d;
    });
    flash('Séance enregistrée 💪 Bravo !');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function swap(exId) {
    const it = swapFor;
    update((d) => {
      d.swaps[it.swapKey] = exId;
      const a = d.active[session.key];
      if (a) Object.keys(a.sets).concat(Object.keys(a.loads)).forEach((k) => { if (k.startsWith(`${it.slot}-`)) { delete a.sets[k]; delete a.loads[k]; } });
      return d;
    });
    setSwapFor(null);
  }

  return (
    <div>
      <PageTitle title="Mon programme" subtitle={`${GOALS[data.goal.type].label} · ${data.goal.days} séances/semaine · ${PLACES[data.goal.place]}`} />

      <div className="scroll-x -mx-4 mb-5 flex gap-2 px-4 pb-1">
        {plan.sessions.map((s) => (
          <button key={s.key} onClick={() => setSelKey(s.key)} className={`chip ${s.key === session.key ? 'chip-on' : ''}`}>
            <span className="opacity-60">{s.day.slice(0, 3)}</span>{s.name}
          </button>
        ))}
      </div>

      <div className="card mb-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-lime-400">{session.day}</p>
            <h2 className="font-display text-3xl font-bold uppercase">{session.name}</h2>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-gray-400">
              <span>{session.focus}</span>
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />~{session.estimated} min (échauffement inclus)</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={resetSession} aria-label="Réinitialiser la séance"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Réinitialiser</span></button>
            <button className="btn-primary" onClick={finish}><CheckCircle2 className="h-4 w-4" />Terminer</button>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Progress value={done} max={session.totalSets} className="flex-1" />
          <span className="text-sm font-semibold num">{done}/{session.totalSets}</span>
        </div>
        <p className="mt-3 rounded-xl bg-white/5 p-3 text-xs text-gray-400"><b className="text-gray-200">Échauffement (8 min) :</b> 5 min de cardio léger, puis 1 à 2 séries légères du premier exercice.</p>
      </div>

      {toast && <p className="fade-in mb-4 rounded-xl bg-lime-400 p-3 text-center text-sm font-semibold text-black" role="status">{toast}</p>}

      <div className="space-y-3">
        {session.items.map((it, idx) => {
          const ex = EXERCISE_BY_ID[it.exerciseId];
          const last = data.lastLoads[it.exerciseId] || [];
          const exDone = Array.from({ length: it.sets }, (_, si) => progress.sets[`${it.slot}-${si}`]).filter(Boolean).length;
          return (
            <article key={it.swapKey} className={`card p-4 sm:p-5 ${exDone === it.sets ? '!border-lime-400/30' : ''}`}>
              <div className="flex gap-4">
                <button onClick={() => setDetail(ex)} className="shrink-0" aria-label={`Voir les détails de ${ex.name}`}>
                  <ExerciseMedia id={ex.id} className="h-24 w-24 rounded-xl sm:h-28 sm:w-28" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-600">{String(idx + 1).padStart(2, '0')}</p>
                      <h3 className="font-semibold leading-tight">{ex.name}</h3>
                    </div>
                    {exDone === it.sets && <CheckCircle2 className="h-5 w-5 shrink-0 text-lime-400" />}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded-md bg-sky-400/10 px-2 py-0.5 text-sky-300">{ex.group}</span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-gray-200 num">{it.cardio ? it.reps : `${it.sets} × ${it.reps}`}</span>
                    {!!it.rest && <span className="rounded-md bg-white/5 px-2 py-0.5 text-gray-400">Repos {fmtRest(it.rest)}</span>}
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-gray-400">{EQUIP_LABELS[ex.equip]}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <SmallBtn onClick={() => setDetail(ex)} icon={Info}>Technique</SmallBtn>
                    <SmallBtn href={exerciseVideoUrl(ex)} icon={Youtube}>Vidéo</SmallBtn>
                    <SmallBtn onClick={() => setSwapFor(it)} icon={Repeat}>Changer</SmallBtn>
                    {!!it.rest && <SmallBtn onClick={() => timer.start(it.rest, ex.name)} icon={Timer}>Repos</SmallBtn>}
                  </div>
                </div>
              </div>
              {it.cardio ? (
                <button onClick={() => toggleSet(it, 0)} className={`mt-3 w-full ${progress.sets[`${it.slot}-0`] ? 'btn-primary' : 'btn-ghost'}`}>
                  <Check className="h-4 w-4" />{progress.sets[`${it.slot}-0`] ? 'Cardio terminé' : `Valider ${it.minutes} min de cardio`}
                </button>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Array.from({ length: it.sets }, (_, si) => {
                    const k = `${it.slot}-${si}`; const on = !!progress.sets[k];
                    const val = progress.loads[k] ?? last[si] ?? '';
                    return (
                      <div key={si} className={`flex items-center gap-2 rounded-xl border p-1.5 transition ${on ? 'border-lime-400/40 bg-lime-400/10' : 'border-white/10 bg-black/20'}`}>
                        <button onClick={() => toggleSet(it, si)} aria-pressed={on} aria-label={`Valider la série ${si + 1}`}
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-bold transition ${on ? 'bg-lime-400 text-black' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}>
                          {on ? <Check className="h-5 w-5" /> : si + 1}
                        </button>
                        <input type="number" inputMode="decimal" step="0.5" min="0" placeholder={ex.equip === 'body' ? 'lest' : 'kg'} value={val}
                          onChange={(e) => setLoad(it, si, e.target.value)} aria-label={`Charge série ${si + 1} en kg`}
                          className="w-full min-w-0 bg-transparent text-sm font-semibold num placeholder:text-gray-600 focus:outline-none" />
                        <span className="pr-1 text-[11px] text-gray-500">kg</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}

        {session.finisher && (() => {
          const ex = EXERCISE_BY_ID[session.finisher.exerciseId];
          return (
            <article className="card border-orange-400/20 p-4 sm:p-5">
              <div className="flex gap-4">
                <button onClick={() => setDetail(ex)} className="shrink-0"><ExerciseMedia id={ex.id} className="h-24 w-24 rounded-xl" /></button>
                <div>
                  <p className="flex items-center gap-1 text-xs font-bold uppercase text-orange-400"><Flame className="h-3.5 w-3.5" />Finisher cardio</p>
                  <h3 className="font-semibold">{ex.name}</h3>
                  <p className="text-sm text-gray-400">{session.finisher.minutes} min · {session.finisher.protocol}</p>
                </div>
              </div>
            </article>
          );
        })()}
      </div>

      <p className="mt-6 text-center text-xs text-gray-500">Progression : quand tu réussis le haut de la fourchette de répétitions sur toutes les séries, augmente légèrement la charge.</p>

      <ExerciseModal exercise={detail} onClose={() => setDetail(null)} />

      <Modal open={!!swapFor} onClose={() => setSwapFor(null)} title="Changer d’exercice">
        {swapFor && (
          <div className="space-y-2">
            <p className="mb-3 text-sm text-gray-400">Exercices qui travaillent les mêmes muscles avec ton matériel :</p>
            {candidatesFor(swapFor.patterns, data.goal.place, 3).map((c) => (
              <button key={c.id} onClick={() => swap(c.id)} className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${c.id === swapFor.exerciseId ? 'border-lime-400 bg-lime-400/10' : 'border-white/10 hover:border-white/25'}`}>
                <ExerciseMedia id={c.id} className="h-16 w-16 shrink-0 rounded-lg" animate={false} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{c.name}</span>
                  <span className="text-xs text-gray-500">{EQUIP_LABELS[c.equip]} · niveau {c.level}</span>
                </span>
                {c.id === swapFor.exerciseId && <Check className="mr-2 h-5 w-5 text-lime-400" />}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

function SmallBtn({ onClick, href, icon: Icon, children }) {
  const cls = 'inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-gray-400 hover:bg-white/5 hover:text-white';
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}><Icon className="h-3.5 w-3.5" />{children}</a>;
  return <button onClick={onClick} className={cls}><Icon className="h-3.5 w-3.5" />{children}</button>;
}
