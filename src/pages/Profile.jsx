import { useState } from 'react';
import { Download, LogOut, Pencil } from 'lucide-react';
import { useApp } from '../store.jsx';
import { DEMO, signOut } from '../lib/backend.js';
import { GOALS, LEVELS, LIFESTYLES, PLACES } from '../lib/plan.js';
import { fmtDate, nf, todayISO } from '../lib/utils.js';
import { PageTitle } from '../components/ui.jsx';
import Onboarding from './Onboarding.jsx';

export default function Profile({ go }) {
  const { user, data, nutrition, currentWeight, saveState } = useApp();
  const [editing, setEditing] = useState(false);
  const { profile, goal } = data;

  if (editing) return <Onboarding edit onDone={() => { setEditing(false); go('program'); }} />;

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `masslab-${todayISO()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle title="Mon profil" subtitle={user.email} />
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Objectif et programme</h2>
          <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Modifier</button>
        </div>
        <dl className="mt-3 divide-y divide-white/5 text-sm">
          <Row k="Objectif" v={GOALS[goal.type].label} />
          <Row k="Poids" v={`${nf(goal.startWeight, 1)} → ${nf(currentWeight, 1)} → ${nf(goal.targetWeight, 1)} kg`} />
          <Row k="Délai" v={`${goal.weeks} semaines (depuis le ${fmtDate(goal.startDate, { day: 'numeric', month: 'long', year: 'numeric' })})`} />
          <Row k="Entraînement" v={`${goal.days} × ${goal.duration} min · ${PLACES[goal.place]}`} />
          <Row k="Niveau" v={LEVELS[profile.level]} />
          <Row k="Calories / protéines" v={`${nf(nutrition.calories)} kcal · ${nutrition.protein} g`} />
        </dl>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold">Informations</h2>
        <dl className="mt-3 divide-y divide-white/5 text-sm">
          <Row k="Prénom" v={profile.name} />
          <Row k="Sexe" v={profile.sex === 'f' ? 'Femme' : 'Homme'} />
          <Row k="Âge" v={`${profile.age} ans`} />
          <Row k="Taille" v={`${profile.height} cm`} />
          <Row k="Quotidien" v={LIFESTYLES[profile.lifestyle]} />
        </dl>
      </div>
      <div className="card space-y-2 p-5">
        <h2 className="font-semibold">Compte</h2>
        <p className="text-sm text-gray-400">
          {DEMO ? 'Mode démo : tes données sont enregistrées dans ce navigateur uniquement.' : 'Tes données sont synchronisées sur ton compte.'}{' '}
          <span className="text-gray-500">({saveState === 'saving' ? 'enregistrement…' : saveState === 'error' ? 'erreur d’enregistrement' : 'à jour'})</span>
        </p>
        <button className="btn-ghost w-full justify-start" onClick={exportData}><Download className="h-4 w-4" />Exporter mes données</button>
        <button className="btn-danger w-full justify-start" onClick={() => signOut()}><LogOut className="h-4 w-4" />Se déconnecter</button>
      </div>
    </div>
  );
}

const Row = ({ k, v }) => <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-400">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;
