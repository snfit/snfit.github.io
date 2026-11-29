import { Lightbulb, Youtube } from 'lucide-react';
import { EQUIP_LABELS, exerciseVideoUrl } from '../data/exercises.js';
import { LEVELS } from '../lib/plan.js';
import { ExerciseMedia, Modal } from './ui.jsx';

export default function ExerciseModal({ exercise, onClose, extra }) {
  if (!exercise) return null;
  return (
    <Modal open onClose={onClose} title={exercise.name}>
      <ExerciseMedia id={exercise.id} className="aspect-[4/3] w-full rounded-2xl" />
      <p className="mt-2 text-center text-[11px] text-gray-500">Position de départ ↔ position d’arrivée</p>
      <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-md bg-sky-400/10 px-2 py-1 text-sky-300">{exercise.group}</span>
        <span className="rounded-md bg-white/5 px-2 py-1 text-gray-300">{EQUIP_LABELS[exercise.equip]}</span>
        <span className="rounded-md bg-white/5 px-2 py-1 text-gray-300">{LEVELS[exercise.level]}</span>
      </div>
      {extra}
      <h3 className="mt-5 font-semibold">Exécution</h3>
      <ol className="mt-2 space-y-2">
        {exercise.steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-sm text-gray-300">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-400/15 text-xs font-bold text-lime-400">{i + 1}</span>{s}
          </li>
        ))}
      </ol>
      <p className="mt-4 flex gap-2 rounded-xl border border-orange-400/20 bg-orange-400/10 p-3 text-sm text-orange-100">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />{exercise.tip}
      </p>
      <a href={exerciseVideoUrl(exercise)} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4 w-full">
        <Youtube className="h-4 w-4 text-red-500" />Voir une démonstration vidéo
      </a>
    </Modal>
  );
}
