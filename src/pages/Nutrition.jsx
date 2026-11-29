import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, ChevronLeft, ChevronRight, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store.jsx';
import { DEMO, SAMPLE_SCAN, SCAN_ENABLED, ScanUnavailableError, scanMeal } from '../lib/backend.js';

const SCAN_SOON = 'Le scan photo arrive bientôt ! En attendant, ajoute ton repas manuellement : nom, calories et protéines.';
import { fmtDate, nf, parseISO, resizeImage, todayISO, uid } from '../lib/utils.js';
import { Modal, PageTitle, Progress, Spinner } from '../components/ui.jsx';

const MEAL_TYPES = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collation' };
const defaultMealType = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner'; };

export default function Nutrition({ nav }) {
  const { data, update, nutrition } = useApp();
  const [day, setDay] = useState(todayISO());
  const [scan, setScan] = useState(null); // { image, status, result, error }
  const [manual, setManual] = useState(false);
  const fileRef = useRef(null);
  const galleryRef = useRef(null);

  // Hors mode démo, si le scan n'est pas activé, on explique au lieu d'ouvrir l'appareil photo
  const openScan = () => {
    if (!SCAN_ENABLED && !DEMO) setScan({ status: 'error', error: SCAN_SOON, demo: true });
    else fileRef.current?.click();
  };
  useEffect(() => { if (nav.scan) openScan(); }, [nav.scan]); // eslint-disable-line react-hooks/exhaustive-deps

  const meals = data.meals.filter((m) => m.date === day);
  const tot = meals.reduce((s, m) => ({ kcal: s.kcal + m.kcal, p: s.p + m.protein_g, c: s.c + m.carbs_g, f: s.f + m.fat_g }), { kcal: 0, p: 0, c: 0, f: 0 });
  const shiftDay = (n) => { const d = parseISO(day); d.setDate(d.getDate() + n); setDay(todayISO(d)); };

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await resizeImage(file);
      setScan({ image: img.dataUrl, status: 'loading' });
      const result = await scanMeal(img.base64, img.mediaType);
      setScan({ image: img.dataUrl, status: 'done', result });
    } catch (err) {
      setScan((s) => ({ image: s?.image, status: 'error', error: err.message, demo: err instanceof ScanUnavailableError }));
    }
  }

  function addMeal(meal) {
    update((d) => { d.meals.push({ id: uid(), date: day, ...meal }); return d; });
  }

  return (
    <div className="space-y-5">
      <PageTitle title="Nutrition" subtitle="Tes besoins du jour, ton journal et le scan de repas.">
        <div className="flex gap-2">
          {SCAN_ENABLED || DEMO ? <>
            <button className="btn-primary" onClick={openScan}><Camera className="h-4 w-4" />Scanner un plat</button>
            <button className="btn-ghost" onClick={() => setManual(true)} aria-label="Ajouter un repas manuellement"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Manuel</span></button>
          </> : <>
            <button className="btn-primary" onClick={() => setManual(true)}><Plus className="h-4 w-4" />Ajouter un repas</button>
            <button className="btn-ghost" onClick={openScan}><Camera className="h-4 w-4" />Scan<span className="rounded bg-orange-400/20 px-1.5 text-[10px] text-orange-300">bientôt</span></button>
          </>}
        </div>
      </PageTitle>
      {/* capture="environment" ouvre directement l'appareil photo arrière sur téléphone */}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

      <div className="flex items-center justify-between">
        <button className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/5" onClick={() => shiftDay(-1)} aria-label="Jour précédent"><ChevronLeft className="h-5 w-5" /></button>
        <p className="font-semibold">{day === todayISO() ? 'Aujourd’hui' : fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <button className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/5 disabled:opacity-30" onClick={() => shiftDay(1)} disabled={day >= todayISO()} aria-label="Jour suivant"><ChevronRight className="h-5 w-5" /></button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="grid gap-5 sm:grid-cols-[auto,1fr] sm:items-center">
            <Ring value={tot.kcal} max={nutrition.calories} />
            <div className="space-y-3">
              <MacroBar label="Protéines" value={tot.p} max={nutrition.protein} color="bg-lime-400" />
              <MacroBar label="Glucides" value={tot.c} max={nutrition.carbs} color="bg-sky-400" />
              <MacroBar label="Lipides" value={tot.f} max={nutrition.fat} color="bg-orange-400" />
            </div>
          </div>
        </div>
        <div className="card space-y-2 p-5 text-sm">
          <h2 className="font-semibold">Tes besoins</h2>
          <Line k="Calories" v={`${nf(nutrition.calories)} kcal`} />
          <Line k="Maintenance" v={`${nf(nutrition.tdee)} kcal`} />
          <Line k="Écart" v={`${nutrition.delta >= 0 ? '+' : ''}${nf(nutrition.delta)} kcal`} />
          <Line k="Protéines" v={`${nutrition.protein} g (${String(nutrition.proteinPerKg).replace('.', ',')} g/kg)`} />
          <Line k="Glucides / Lipides" v={`${nutrition.carbs} g / ${nutrition.fat} g`} />
          <Line k="Eau" v={`${nf(nutrition.water, 1)} L`} />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">Journal</h2>
        {meals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
            <Camera className="mx-auto h-8 w-8 text-gray-600" />
            {SCAN_ENABLED || DEMO ? <>
              <p className="mt-2 text-sm text-gray-400">Aucun repas enregistré. Prends ton assiette en photo pour connaître ses calories.</p>
              <button className="btn-ghost mt-3" onClick={() => galleryRef.current?.click()}><ImagePlus className="h-4 w-4" />Choisir une photo</button>
            </> : <>
              <p className="mt-2 text-sm text-gray-400">Aucun repas enregistré aujourd’hui.</p>
              <button className="btn-ghost mt-3" onClick={() => setManual(true)}><Plus className="h-4 w-4" />Ajouter un repas</button>
            </>}
          </div>
        ) : (
          Object.entries(MEAL_TYPES).map(([type, label]) => {
            const list = meals.filter((m) => m.type === type);
            if (!list.length) return null;
            return (
              <div key={type} className="mb-4 last:mb-0">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
                <ul className="space-y-2">
                  {list.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-2 pl-3">
                      {m.thumb && <img src={m.thumb} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{m.name}</span>
                        <span className="text-xs text-gray-500 num">{nf(m.kcal)} kcal · P {nf(m.protein_g)} g · G {nf(m.carbs_g)} g · L {nf(m.fat_g)} g</span>
                      </span>
                      <button className="grid h-11 w-11 place-items-center rounded-xl text-gray-500 hover:text-red-400" aria-label={`Supprimer ${m.name}`}
                        onClick={() => update((d) => { d.meals = d.meals.filter((x) => x.id !== m.id); return d; })}><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>

      <ScanModal scan={scan} onClose={() => setScan(null)} onRetry={() => fileRef.current?.click()}
        onManual={() => { setScan(null); setManual(true); }}
        onDemo={() => setScan((s) => ({ ...s, status: 'done', result: SAMPLE_SCAN }))}
        onAdd={(meal) => { addMeal(meal); setScan(null); }} />
      <ManualModal open={manual} onClose={() => setManual(false)} onAdd={(meal) => { addMeal(meal); setManual(false); }} />
    </div>
  );
}

async function makeThumb(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 96; c.height = 96;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
      resolve(c.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function ScanModal({ scan, onClose, onRetry, onDemo, onAdd, onManual }) {
  const [portion, setPortion] = useState(1);
  const [type, setType] = useState(defaultMealType());
  useEffect(() => { setPortion(1); setType(defaultMealType()); }, [scan?.image]);
  if (!scan) return null;
  const r = scan.result;

  async function add() {
    const thumb = scan.image ? await makeThumb(scan.image) : null;
    onAdd({
      type, name: r.dish + (portion !== 1 ? ` (×${String(portion).replace('.', ',')})` : ''), source: 'scan', thumb,
      kcal: Math.round(r.total.kcal * portion), protein_g: Math.round(r.total.protein_g * portion),
      carbs_g: Math.round(r.total.carbs_g * portion), fat_g: Math.round(r.total.fat_g * portion),
    });
  }

  return (
    <Modal open onClose={onClose} title="Scan du repas">
      {scan.image && <img src={scan.image} alt="Photo du repas" className="max-h-64 w-full rounded-2xl object-cover" />}
      {scan.status === 'loading' && (
        <div className="py-8 text-center text-lime-400">
          <Spinner className="h-8 w-8" />
          <p className="mt-3 text-sm text-gray-300">Analyse de ton assiette…</p>
          <p className="text-xs text-gray-500">Identification des aliments et estimation des portions</p>
        </div>
      )}
      {scan.status === 'error' && (
        <div className="mt-4 space-y-3">
          <p className="flex gap-2 rounded-xl bg-orange-400/10 p-3 text-sm text-orange-100"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />{scan.error}</p>
          {!scan.demo && <button className="btn-primary w-full" onClick={onRetry}><Camera className="h-4 w-4" />Reprendre une photo</button>}
          {scan.demo && !DEMO && <button className="btn-primary w-full" onClick={onManual}><Plus className="h-4 w-4" />Ajouter mon repas manuellement</button>}
          {scan.demo && <button className={`${DEMO ? 'btn-primary' : 'btn-ghost'} w-full`} onClick={onDemo}>Voir un exemple de résultat</button>}
        </div>
      )}
      {scan.status === 'done' && r && (!r.is_food ? (
        <div className="mt-4 space-y-3">
          <p className="rounded-xl bg-orange-400/10 p-3 text-sm text-orange-100">Je ne vois pas de nourriture sur cette photo. {r.notes}</p>
          <button className="btn-primary w-full" onClick={onRetry}><Camera className="h-4 w-4" />Reprendre une photo</button>
        </div>
      ) : (
        <div className="mt-4">
          <h3 className="text-lg font-semibold">{r.dish}</h3>
          <p className="text-xs text-gray-500">Fiabilité de l’estimation : {r.confidence}</p>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            <Macro label="kcal" value={r.total.kcal * portion} accent />
            <Macro label="Protéines" value={r.total.protein_g * portion} unit="g" />
            <Macro label="Glucides" value={r.total.carbs_g * portion} unit="g" />
            <Macro label="Lipides" value={r.total.fat_g * portion} unit="g" />
          </div>
          <ul className="mt-4 divide-y divide-white/5 text-sm">
            {r.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-3 py-2">
                <span>{it.name} <span className="text-gray-500 num">· {nf(it.quantity_g * portion)} g</span></span>
                <span className="text-gray-300 num">{nf(it.kcal * portion)} kcal</span>
              </li>
            ))}
          </ul>
          {r.notes && <p className="mt-2 text-xs text-gray-500">{r.notes}</p>}
          <div className="mt-4">
            <span className="label">Quantité mangée</span>
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 1, 1.5, 2].map((v) => <button key={v} className={`chip justify-center ${portion === v ? 'chip-on' : ''}`} onClick={() => setPortion(v)}>{v === 1 ? 'Tout' : `×${String(v).replace('.', ',')}`}</button>)}
            </div>
          </div>
          <div className="mt-3">
            <label className="label" htmlFor="scan-type">Repas</label>
            <select id="scan-type" className="inp" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(MEAL_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <button className="btn-primary mt-4 w-full" onClick={add}><Plus className="h-4 w-4" />Ajouter à mon journal</button>
          <p className="mt-2 text-center text-[11px] text-gray-500">Estimation par IA à partir de la photo : les valeurs réelles peuvent varier de ±20 %.</p>
        </div>
      ))}
    </Modal>
  );
}

function ManualModal({ open, onClose, onAdd }) {
  const empty = { name: '', kcal: '', protein_g: '', carbs_g: '', fat_g: '', type: defaultMealType() };
  const [f, setF] = useState(empty);
  useEffect(() => { if (open) setF(empty); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  function submit(e) {
    e.preventDefault();
    onAdd({ type: f.type, name: f.name.trim() || 'Repas', source: 'manual', kcal: +f.kcal || 0, protein_g: +f.protein_g || 0, carbs_g: +f.carbs_g || 0, fat_g: +f.fat_g || 0 });
  }
  return (
    <Modal open={open} onClose={onClose} title="Ajouter un repas">
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label" htmlFor="m-name">Nom</label><input id="m-name" className="inp" required value={f.name} onChange={set('name')} placeholder="ex. Omelette 3 œufs" /></div>
        <div className="grid grid-cols-2 gap-3">
          {[['kcal', 'Calories (kcal)'], ['protein_g', 'Protéines (g)'], ['carbs_g', 'Glucides (g)'], ['fat_g', 'Lipides (g)']].map(([k, l]) => (
            <div key={k}><label className="label" htmlFor={`m-${k}`}>{l}</label><input id={`m-${k}`} type="number" min="0" inputMode="decimal" className="inp num" required={k === 'kcal'} value={f[k]} onChange={set(k)} /></div>
          ))}
        </div>
        <div><label className="label" htmlFor="m-type">Repas</label>
          <select id="m-type" className="inp" value={f.type} onChange={set('type')}>{Object.entries(MEAL_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <button className="btn-primary w-full"><Plus className="h-4 w-4" />Ajouter</button>
      </form>
    </Modal>
  );
}

function Ring({ value, max }) {
  const r = 52, c = 2 * Math.PI * r, pct = Math.min(1, max ? value / max : 0);
  const over = value > max * 1.1;
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" stroke="rgba(255,255,255,.08)" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke={over ? '#f97316' : '#a3e635'} strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .4s' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><p className="font-display text-3xl font-bold num">{nf(value)}</p><p className="text-[11px] text-gray-500">/ {nf(max)} kcal</p></div>
      </div>
    </div>
  );
}
const MacroBar = ({ label, value, max, color }) => (
  <div>
    <div className="flex justify-between text-sm"><span className="text-gray-400">{label}</span><span className="num"><b>{nf(value)}</b> / {nf(max)} g</span></div>
    <Progress value={value} max={max} color={color} className="mt-1.5" />
  </div>
);
const Macro = ({ label, value, unit = '', accent }) => (
  <div className={`rounded-xl p-2 ${accent ? 'bg-lime-400/10' : 'bg-white/5'}`}>
    <p className={`font-display text-xl font-bold num ${accent ? 'text-lime-400' : ''}`}>{nf(value)}{unit && <span className="text-xs text-gray-500"> {unit}</span>}</p>
    <p className="text-[10px] text-gray-500">{label}</p>
  </div>
);
const Line = ({ k, v }) => <p className="flex justify-between gap-3"><span className="text-gray-400">{k}</span><span className="font-semibold num">{v}</span></p>;
