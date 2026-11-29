import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../store.jsx';
import { EQUIP_BY_PLACE, EQUIP_LABELS, EXERCISES, GROUPS } from '../data/exercises.js';
import { norm } from '../lib/utils.js';
import { ExerciseMedia, PageTitle } from '../components/ui.jsx';
import ExerciseModal from '../components/ExerciseModal.jsx';

export default function Library() {
  const { data } = useApp();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');
  const [mine, setMine] = useState(true);
  const [equip, setEquip] = useState('all');
  const [detail, setDetail] = useState(null);
  const allowed = EQUIP_BY_PLACE[data.goal.place];

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return EXERCISES.filter((e) =>
      (group === 'all' || e.group === group) &&
      (!mine || allowed.includes(e.equip)) &&
      (equip === 'all' || e.equip === equip) &&
      (!nq || norm(`${e.name} ${e.group}`).includes(nq)));
  }, [q, group, mine, equip, allowed]);

  return (
    <div>
      <PageTitle title="Exercices" subtitle={`${EXERCISES.length} exercices illustrés · photos et vidéos de démonstration`} />
      <div className="mb-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input type="search" className="inp pl-9" placeholder="Rechercher (squat, fessiers, haltères…)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un exercice" />
        </div>
        <select className="inp sm:w-56" value={equip} onChange={(e) => setEquip(e.target.value)} aria-label="Filtrer par matériel">
          <option value="all">Tout le matériel</option>
          {Object.entries(EQUIP_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <button onClick={() => setMine((m) => !m)} aria-pressed={mine} className={`chip justify-center ${mine ? 'chip-on' : ''}`}>Mon matériel uniquement</button>
      </div>
      <div className="scroll-x -mx-4 mb-4 flex gap-2 px-4 pb-1">
        {['all', ...GROUPS].map((g) => (
          <button key={g} onClick={() => setGroup(g)} className={`chip ${group === g ? 'chip-on' : ''}`}>{g === 'all' ? 'Tous' : g}</button>
        ))}
      </div>
      <p className="mb-3 text-sm text-gray-500">{list.length} exercice(s)</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((e) => (
          <button key={e.id} onClick={() => setDetail(e)} className="card overflow-hidden text-left transition hover:border-white/20">
            <ExerciseMedia id={e.id} className="aspect-square w-full" animate={false} />
            <div className="p-3">
              <p className="text-sm font-semibold leading-tight">{e.name}</p>
              <p className="mt-1 text-xs text-gray-500">{e.group} · {EQUIP_LABELS[e.equip]}</p>
            </div>
          </button>
        ))}
      </div>
      {!list.length && <p className="mt-8 text-center text-gray-500">Aucun exercice ne correspond à ta recherche.</p>}
      <ExerciseModal exercise={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
