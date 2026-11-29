import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Dumbbell } from 'lucide-react';
import { useApp } from '../store.jsx';
import { GOALS, LEVELS, LIFESTYLES, PLACES, computeNutrition } from '../lib/plan.js';
import { nf, todayISO, uid } from '../lib/utils.js';
import { GOAL_ICONS } from '../components/ui.jsx';

const STEPS = ['Toi', 'Objectif', 'Cible', 'Entraînement', 'Récap'];

export default function Onboarding({ edit = false, onDone }) {
  const { user, data, update, currentWeight } = useApp();
  const [step, setStep] = useState(edit ? 1 : 0);
  const [p, setP] = useState(() => ({
    name: data.profile?.name || user.name || '', sex: data.profile?.sex || 'm', age: data.profile?.age || '',
    height: data.profile?.height || '', weight: edit ? currentWeight : '', level: data.profile?.level || 1, lifestyle: data.profile?.lifestyle || 1.2,
  }));
  const [g, setG] = useState(() => ({
    type: data.goal?.type || '', targetWeight: data.goal?.targetWeight || '', weeks: data.goal?.weeks || 12,
    days: data.goal?.days || 3, duration: data.goal?.duration || 60, place: data.goal?.place || 'gym',
  }));
  const [err, setErr] = useState('');
  const setPf = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.value === '' ? '' : +e.target.value }));

  const nutrition = useMemo(() => (g.type && p.weight ? computeNutrition(p, g) : null), [p, g]);

  function chooseGoal(type) {
    const w = +p.weight || 70;
    const defaults = { muscle: w + 4, fat_loss: w - 5, glutes: w + 2, tone: w };
    setG((x) => ({ ...x, type, targetWeight: x.type === type && x.targetWeight ? x.targetWeight : Math.round(defaults[type]) }));
  }

  function validate() {
    if (step === 0) {
      if (!p.name.trim()) return 'Indique ton prénom.';
      if (!(p.age >= 16 && p.age <= 90)) return 'L’âge doit être compris entre 16 et 90 ans.';
      if (!(p.height >= 130 && p.height <= 230)) return 'La taille doit être comprise entre 130 et 230 cm.';
      if (!(p.weight >= 35 && p.weight <= 250)) return 'Le poids doit être compris entre 35 et 250 kg.';
    }
    if (step === 1 && !g.type) return 'Choisis un objectif.';
    if (step === 2) {
      const t = +g.targetWeight;
      if (!(t >= 35 && t <= 250)) return 'Indique un poids cible valide.';
      if (g.type === 'muscle' && t < p.weight) return 'Pour une prise de masse, le poids cible doit être supérieur ou égal à ton poids actuel.';
      if (g.type === 'fat_loss' && t >= p.weight) return 'Pour une perte de poids, le poids cible doit être inférieur à ton poids actuel.';
    }
    return '';
  }
  function next() {
    const e = validate();
    setErr(e);
    if (!e) { setStep((s) => s + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }

  function finish() {
    update((d) => {
      d.profile = { ...p, name: p.name.trim() };
      const sameSplit = d.goal && d.goal.type === g.type && d.goal.days === g.days && d.goal.place === g.place;
      d.goal = { ...g, startDate: edit && d.goal?.startDate ? d.goal.startDate : todayISO(), startWeight: edit && d.goal?.startWeight ? d.goal.startWeight : p.weight };
      if (!sameSplit) { d.swaps = {}; d.active = {}; }
      const today = todayISO();
      const existing = d.weights.find((w) => w.date === today);
      if (existing) existing.weight = p.weight; else if (!edit || p.weight !== currentWeight) d.weights.push({ id: uid(), date: today, weight: p.weight });
      return d;
    });
    onDone?.();
  }

  const GoalIcon = g.type ? GOAL_ICONS[g.type] : Dumbbell;

  return (
    <div className={edit ? '' : 'min-h-screen px-4 py-8'}>
      <div className="mx-auto max-w-xl">
        {!edit && (
          <div className="mb-6">
            <span className="font-display text-2xl font-bold uppercase">Mass<span className="text-lime-400">Lab</span></span>
            <p className="text-sm text-gray-400">Bienvenue {p.name || user.name} ! Quelques questions pour créer ton programme.</p>
          </div>
        )}
        <ol className="mb-6 flex gap-1.5" aria-label="Étapes">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-lime-400' : 'bg-white/10'}`} />
              <p className={`mt-1.5 hidden text-[11px] sm:block ${i === step ? 'text-lime-400' : 'text-gray-500'}`}>{s}</p>
            </li>
          ))}
        </ol>

        <div className="card fade-in p-5 sm:p-6" key={step}>
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase">Parle-moi de toi</h2>
              <div><label className="label" htmlFor="ob-name">Prénom</label><input id="ob-name" className="inp" value={p.name} onChange={(e) => setP((x) => ({ ...x, name: e.target.value }))} /></div>
              <div>
                <span className="label">Sexe</span>
                <div className="grid grid-cols-2 gap-2">
                  {[['m', 'Homme'], ['f', 'Femme']].map(([v, l]) => (
                    <button key={v} type="button" onClick={() => setP((x) => ({ ...x, sex: v }))} className={`chip justify-center ${p.sex === v ? 'chip-on' : ''}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="label" htmlFor="ob-age">Âge</label><input id="ob-age" type="number" inputMode="numeric" className="inp num" value={p.age} onChange={setPf('age')} placeholder="25" /></div>
                <div><label className="label" htmlFor="ob-h">Taille (cm)</label><input id="ob-h" type="number" inputMode="numeric" className="inp num" value={p.height} onChange={setPf('height')} placeholder="170" /></div>
                <div><label className="label" htmlFor="ob-w">Poids (kg)</label><input id="ob-w" type="number" inputMode="decimal" step="0.1" className="inp num" value={p.weight} onChange={setPf('weight')} placeholder="65" /></div>
              </div>
              {p.age && p.age < 18 && <p className="text-xs text-orange-300">Tu as moins de 18 ans : demande l’avis d’un adulte ou d’un professionnel de santé avant de changer ton alimentation.</p>}
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl font-bold uppercase">Quel est ton objectif ?</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {Object.entries(GOALS).map(([k, goal]) => {
                  const Icon = GOAL_ICONS[k];
                  const on = g.type === k;
                  return (
                    <button key={k} type="button" onClick={() => chooseGoal(k)} aria-pressed={on}
                      className={`rounded-2xl border p-4 text-left transition ${on ? 'border-lime-400 bg-lime-400/10' : 'border-white/10 bg-black/20 hover:border-white/25'}`}>
                      <span className={`grid h-11 w-11 place-items-center rounded-xl ${on ? 'bg-lime-400 text-black' : 'bg-white/5 text-lime-400'}`}><Icon className="h-5 w-5" /></span>
                      <p className="mt-3 font-semibold">{goal.label}</p>
                      <p className="mt-0.5 text-sm text-gray-400">{goal.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase"><GoalIcon className="h-6 w-6 text-lime-400" />Ta cible</h2>
              <div className="grid grid-cols-2 gap-3">
                <div><span className="label">Poids actuel</span><p className="inp flex items-center num text-gray-400">{nf(p.weight, 1)} kg</p></div>
                <div><label className="label" htmlFor="ob-target">Poids visé (kg)</label><input id="ob-target" type="number" step="0.5" inputMode="decimal" className="inp num" value={g.targetWeight} onChange={(e) => setG((x) => ({ ...x, targetWeight: e.target.value === '' ? '' : +e.target.value }))} /></div>
              </div>
              <div>
                <div className="flex items-center justify-between"><label className="label" htmlFor="ob-weeks">En combien de temps ?</label><span className="text-sm font-semibold text-lime-400 num">{g.weeks} semaines · ~{nf(g.weeks / 4.345, 1)} mois</span></div>
                <input id="ob-weeks" type="range" min="4" max="52" step="1" value={g.weeks} onChange={(e) => setG((x) => ({ ...x, weeks: +e.target.value }))} />
                <div className="flex justify-between text-[11px] text-gray-500"><span>1 mois</span><span>1 an</span></div>
              </div>
              {nutrition && g.targetWeight !== '' && (
                <div className="space-y-2">
                  {nutrition.warning ? (
                    <div className="flex gap-2 rounded-xl border border-orange-400/30 bg-orange-400/10 p-3 text-sm text-orange-100">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                      <span>{nutrition.warning} Délai réaliste : <b>{nutrition.realisticWeeks} semaines</b>.{' '}
                        <button type="button" className="font-semibold text-lime-400 underline" onClick={() => setG((x) => ({ ...x, weeks: Math.min(104, nutrition.realisticWeeks) }))}>Utiliser ce délai</button>
                      </span>
                    </div>
                  ) : (
                    <p className="flex gap-2 rounded-xl border border-lime-400/20 bg-lime-400/10 p-3 text-sm text-lime-100">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                      {Math.abs(nutrition.diff) < 0.5
                        ? 'Objectif de recomposition : on garde ton poids en transformant gras en muscle.'
                        : `Objectif réaliste : ${nutrition.rate > 0 ? '+' : '−'}${nf(Math.abs(nutrition.rate), 2)} kg par semaine.`}
                    </p>
                  )}
                  <p className="text-sm text-gray-400">Calories conseillées : <b className="text-white num">{nf(nutrition.calories)} kcal/jour</b> ({nutrition.delta >= 0 ? '+' : ''}{nf(nutrition.delta)} par rapport à ta maintenance).</p>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold uppercase">Ton entraînement</h2>
              <ChipGroup label="Ton niveau" value={p.level} onChange={(v) => setP((x) => ({ ...x, level: v }))} options={Object.entries(LEVELS).map(([k, l]) => [+k, l])} />
              <ChipGroup label="Séances par semaine" value={g.days} onChange={(v) => setG((x) => ({ ...x, days: v }))} options={[2, 3, 4, 5, 6].map((d) => [d, `${d} j`])} />
              <ChipGroup label="Durée d’une séance" value={g.duration} onChange={(v) => setG((x) => ({ ...x, duration: v }))} options={[30, 45, 60, 75, 90].map((d) => [d, `${d} min`])} />
              <div>
                <span className="label">Où t’entraînes-tu ?</span>
                <div className="grid gap-2">
                  {Object.entries(PLACES).map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setG((x) => ({ ...x, place: k }))} className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${g.place === k ? 'border-lime-400 bg-lime-400/10 text-white' : 'border-white/10 text-gray-300 hover:border-white/25'}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label" htmlFor="ob-life">En dehors du sport, ton quotidien</label>
                <select id="ob-life" className="inp" value={p.lifestyle} onChange={(e) => setP((x) => ({ ...x, lifestyle: +e.target.value }))}>
                  {Object.entries(LIFESTYLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
            </div>
          )}

          {step === 4 && nutrition && (
            <div>
              <h2 className="font-display text-2xl font-bold uppercase">Ton plan est prêt</h2>
              <ul className="mt-4 divide-y divide-white/5 text-sm">
                <Row k="Objectif" v={GOALS[g.type].label} />
                <Row k="Poids" v={`${nf(p.weight, 1)} → ${nf(+g.targetWeight, 1)} kg en ${g.weeks} semaines`} />
                <Row k="Entraînement" v={`${g.days} séances de ${g.duration} min · ${PLACES[g.place]}`} />
                <Row k="Calories" v={`${nf(nutrition.calories)} kcal / jour`} />
                <Row k="Protéines" v={`${nutrition.protein} g / jour`} />
                <Row k="Eau" v={`${nf(nutrition.water, 1)} L / jour`} />
              </ul>
              {nutrition.warning && <p className="mt-3 text-xs text-orange-300">{nutrition.warning}</p>}
            </div>
          )}

          {err && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300" role="alert">{err}</p>}

          <div className="mt-6 flex gap-2">
            {(step > 0 && !(edit && step === 1)) && <button type="button" className="btn-ghost" onClick={() => { setErr(''); setStep((s) => s - 1); }}><ArrowLeft className="h-4 w-4" />Retour</button>}
            {edit && step === 1 && <button type="button" className="btn-ghost" onClick={onDone}>Annuler</button>}
            {step < 4
              ? <button type="button" className="btn-primary ml-auto" onClick={next}>Continuer<ArrowRight className="h-4 w-4" /></button>
              : <button type="button" className="btn-primary ml-auto" onClick={finish}><Check className="h-4 w-4" />{edit ? 'Mettre à jour mon programme' : 'Créer mon programme'}</button>}
          </div>
        </div>
        {!edit && <p className="mt-4 text-center text-xs text-gray-500">Informations générales, ne remplace pas l’avis d’un médecin ou d’un diététicien.</p>}
      </div>
    </div>
  );
}

function ChipGroup({ label, value, onChange, options }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => <button key={v} type="button" onClick={() => onChange(v)} className={`chip ${value === v ? 'chip-on' : ''}`}>{l}</button>)}
      </div>
    </div>
  );
}
const Row = ({ k, v }) => <li className="flex justify-between gap-4 py-2.5"><span className="text-gray-400">{k}</span><span className="text-right font-semibold">{v}</span></li>;
