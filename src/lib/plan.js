/*
 * Générateur de programme personnalisé + calcul nutritionnel.
 * Tout est déterministe : à partir du profil et de l'objectif, on reconstruit le même programme.
 */
import { EXERCISES, EXERCISE_BY_ID, EQUIP_BY_PLACE } from '../data/exercises.js';

/* ========================= OBJECTIFS ========================= */
export const GOALS = {
  muscle:   { label: 'Prise de masse',          short: 'Masse',     icon: 'dumbbell',    desc: 'Gagner du muscle et du poids de façon propre.', direction: 'up' },
  fat_loss: { label: 'Perte de poids',          short: 'Perte',     icon: 'flame',       desc: 'Perdre du gras en gardant ses muscles.',        direction: 'down' },
  glutes:   { label: 'Fessiers & galbe',        short: 'Fessiers',  icon: 'sparkles',    desc: 'Développer et galber les fessiers et les jambes.', direction: 'any' },
  tone:     { label: 'Remise en forme',         short: 'Forme',     icon: 'heart-pulse', desc: 'Se tonifier, gagner en énergie et en endurance.', direction: 'any' },
};

export const LEVELS = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
export const PLACES = {
  gym: 'Salle de sport complète',
  dumbbells: 'Maison : haltères + banc',
  dumbbells_bands: 'Maison : haltères + banc + élastiques',
  bodyweight: 'Maison : sans matériel',
};
export const LIFESTYLES = {
  1.2:  'Assis la plupart du temps (bureau, études)',
  1.35: 'Debout / je marche souvent',
  1.5:  'Travail physique',
};
export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAY_MAP = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

/* ========================= NUTRITION ========================= */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function computeNutrition(profile, goal) {
  const w = clamp(+profile.weight || 70, 35, 250);
  const h = clamp(+profile.height || 170, 130, 230);
  const a = clamp(+profile.age || 25, 16, 90);
  const bmr = 10 * w + 6.25 * h - 5 * a + (profile.sex === 'f' ? -161 : 5);
  const activity = (+profile.lifestyle || 1.2) + (+goal.days || 3) * 0.055;
  const tdee = bmr * activity;

  // Rythme demandé vs rythme sain
  const target = +goal.targetWeight || w;
  const weeks = clamp(+goal.weeks || 12, 2, 104);
  const diff = target - w;
  const askedRate = diff / weeks; // kg / semaine
  const maxGain = w * (profile.level >= 2 ? 0.0035 : 0.005);
  const maxLoss = w * 0.01;
  let rate = askedRate;
  let warning = null;
  if (askedRate > maxGain) {
    rate = maxGain;
    warning = `Prendre ${diff.toFixed(1).replace('.', ',')} kg en ${weeks} semaines est trop rapide : au-delà de ${(maxGain).toFixed(2).replace('.', ',')} kg/semaine, tu stockes surtout du gras.`;
  } else if (askedRate < -maxLoss) {
    rate = -maxLoss;
    warning = `Perdre ${Math.abs(diff).toFixed(1).replace('.', ',')} kg en ${weeks} semaines est trop rapide : au-delà de ${maxLoss.toFixed(2).replace('.', ',')} kg/semaine, tu risques de perdre du muscle et de reprendre le poids.`;
  }
  const realisticWeeks = Math.abs(rate) > 0.001 ? Math.ceil(Math.abs(diff) / Math.abs(rate)) : weeks;

  let delta = (rate * 7700) / 7; // kcal / jour
  delta = clamp(delta, -tdee * 0.25, 500);
  if (goal.type === 'muscle' && delta < 150) delta = Math.max(delta, 200); // légère marge pour construire du muscle
  const floor = profile.sex === 'f' ? 1200 : 1500;
  const calories = Math.max(floor, Math.round((tdee + delta) / 10) * 10);

  const proteinPerKg = { muscle: 1.8, fat_loss: 2.0, glutes: 1.8, tone: 1.6 }[goal.type] || 1.8;
  const protein = Math.round(w * proteinPerKg);
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return {
    bmr: Math.round(bmr), tdee: Math.round(tdee), calories, delta: Math.round(calories - tdee),
    protein, fat, carbs, proteinPerKg,
    water: Math.round(w * 35) / 1000,
    steps: goal.type === 'fat_loss' ? 10000 : 8000,
    rate, askedRate, warning, realisticWeeks, weeks, diff,
  };
}

/* ========================= SÉANCES TYPES ========================= */
// Chaque créneau : [motifs possibles (ordre de préférence), rôle (compound|iso|cardio), variante]
const S = (patterns, role = 'compound', v = 0) => ({ patterns: Array.isArray(patterns) ? patterns : [patterns], role, v });

const SESSION_TYPES = {
  full_A:   { name: 'Full Body A',    focus: 'Tout le corps · force',     slots: [S('squat'), S('push_h'), S('pull_h'), S('hinge'), S('push_v'), S('core', 'iso')] },
  full_B:   { name: 'Full Body B',    focus: 'Tout le corps · volume',    slots: [S('hinge', 'compound', 1), S('push_incline'), S('pull_v'), S('lunge'), S('lateral', 'iso'), S('triceps', 'iso'), S('core', 'iso', 1)] },
  full_C:   { name: 'Full Body C',    focus: 'Tout le corps · fessiers',  slots: [S('lunge', 'compound', 1), S('push_h', 'compound', 1), S('pull_h', 'compound', 1), S('glute_bridge'), S('rear_delt', 'iso'), S('biceps', 'iso'), S('calves', 'iso')] },
  upper_A:  { name: 'Haut du corps A', focus: 'Pecs · dos · épaules (force)', slots: [S('push_h'), S('pull_h'), S('push_v'), S('pull_v'), S('biceps', 'iso'), S('triceps', 'iso')] },
  upper_B:  { name: 'Haut du corps B', focus: 'Pecs · dos · bras (volume)', slots: [S('push_incline'), S('pull_v', 'compound', 1), S('chest_fly', 'iso'), S('pull_h', 'compound', 1), S('lateral', 'iso'), S('biceps', 'iso', 1), S('triceps', 'iso', 1)] },
  lower_A:  { name: 'Bas du corps A', focus: 'Quadriceps · ischios',      slots: [S('squat'), S('hinge'), S('lunge'), S(['leg_curl', 'hinge'], 'iso', 1), S('calves', 'iso'), S('core', 'iso')] },
  lower_B:  { name: 'Bas du corps B', focus: 'Fessiers · ischios',        slots: [S('squat', 'compound', 1), S('glute_bridge'), S(['leg_ext', 'lunge'], 'iso', 1), S(['leg_curl', 'hinge'], 'iso'), S('calves', 'iso', 1), S('core', 'iso', 1)] },
  push:     { name: 'Push',           focus: 'Pectoraux · épaules · triceps', slots: [S('push_h'), S('push_v'), S('push_incline'), S('lateral', 'iso'), S('triceps', 'iso'), S('triceps', 'iso', 1)] },
  pull:     { name: 'Pull',           focus: 'Dos · biceps · arrière d’épaules', slots: [S('pull_v'), S('pull_h'), S('pull_h', 'compound', 1), S('rear_delt', 'iso'), S('biceps', 'iso'), S('biceps', 'iso', 1)] },
  legs:     { name: 'Legs',           focus: 'Quadriceps · ischios · fessiers', slots: [S('squat'), S('hinge'), S('lunge'), S(['leg_curl', 'hinge'], 'iso', 1), S(['leg_ext', 'squat'], 'iso', 1), S('calves', 'iso')] },
  glute_A:  { name: 'Fessiers A',     focus: 'Fessiers · force',          slots: [S('glute_bridge'), S('squat'), S('hinge'), S(['abduction', 'glute_extra'], 'iso'), S(['kickback', 'glute_extra'], 'iso'), S('core', 'iso')] },
  glute_B:  { name: 'Fessiers B',     focus: 'Fessiers · volume',         slots: [S('hinge', 'compound', 1), S('lunge'), S('glute_bridge', 'compound', 1), S(['kickback', 'glute_extra'], 'iso', 1), S(['abduction', 'glute_extra'], 'iso', 1), S('calves', 'iso')] },
  glute_C:  { name: 'Fessiers C',     focus: 'Fessiers · unilatéral',     slots: [S('lunge', 'compound', 1), S(['glute_extra', 'squat'], 'compound'), S('glute_bridge'), S(['leg_curl', 'hinge'], 'iso'), S(['abduction', 'glute_extra'], 'iso'), S('core', 'iso', 1)] },
  upper_light: { name: 'Haut du corps', focus: 'Dos · épaules · bras',   slots: [S('pull_v'), S('push_h'), S('pull_h'), S('push_v'), S('lateral', 'iso'), S('core', 'iso')] },
  cardio:   { name: 'Cardio & abdos', focus: 'Endurance · brûle-calories', slots: [S('cardio_liss', 'cardio'), S('core', 'iso'), S('core', 'iso', 1), S('core', 'iso', 2)] },
};

const SPLITS = {
  muscle:   { 2: ['full_A', 'full_B'], 3: ['full_A', 'full_B', 'full_C'], 4: ['upper_A', 'lower_A', 'upper_B', 'lower_B'], 5: ['push', 'pull', 'legs', 'upper_A', 'lower_B'], 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] },
  fat_loss: { 2: ['full_A', 'full_B'], 3: ['full_A', 'full_B', 'full_C'], 4: ['upper_A', 'lower_A', 'upper_B', 'lower_B'], 5: ['upper_A', 'lower_A', 'cardio', 'upper_B', 'lower_B'], 6: ['upper_A', 'lower_A', 'cardio', 'upper_B', 'lower_B', 'cardio'] },
  glutes:   { 2: ['glute_A', 'full_B'], 3: ['glute_A', 'upper_light', 'glute_B'], 4: ['glute_A', 'upper_light', 'glute_B', 'upper_B'], 5: ['glute_A', 'upper_light', 'glute_B', 'upper_B', 'glute_C'], 6: ['glute_A', 'upper_light', 'glute_B', 'cardio', 'glute_C', 'upper_B'] },
  tone:     { 2: ['full_A', 'full_B'], 3: ['full_A', 'full_B', 'full_C'], 4: ['full_A', 'full_B', 'cardio', 'full_C'], 5: ['upper_A', 'lower_A', 'cardio', 'upper_B', 'lower_B'], 6: ['upper_A', 'lower_A', 'cardio', 'upper_B', 'lower_B', 'cardio'] },
};

// Séries / répétitions / repos selon l'objectif
const SCHEMES = {
  muscle:   { compound: { reps: '6-10', rest: 120 }, iso: { reps: '10-15', rest: 75 } },
  fat_loss: { compound: { reps: '10-12', rest: 75 }, iso: { reps: '12-15', rest: 45 } },
  glutes:   { compound: { reps: '8-12', rest: 90 },  iso: { reps: '12-20', rest: 45 } },
  tone:     { compound: { reps: '10-15', rest: 60 }, iso: { reps: '12-15', rest: 45 } },
};
const TIMED = new Set(['Plank', 'Side_Bridge', 'Mountain_Climbers']);

/* ========================= SÉLECTION DES EXERCICES ========================= */
export function candidatesFor(patterns, place, level) {
  const allowed = EQUIP_BY_PLACE[place] || EQUIP_BY_PLACE.gym;
  for (const p of patterns) {
    const list = EXERCISES.filter((e) => e.patterns.includes(p) && allowed.includes(e.equip) && e.level <= level + 1);
    if (list.length) {
      // les exercices du niveau de l'utilisateur d'abord, puis ceux juste au-dessus
      return [...list.filter((e) => e.level <= level), ...list.filter((e) => e.level > level)];
    }
  }
  return [];
}

export function generatePlan(profile, goal, swaps = {}) {
  const level = +profile.level || 1;
  const days = clamp(+goal.days || 3, 2, 6);
  const duration = +goal.duration || 60;
  let split = (SPLITS[goal.type] || SPLITS.muscle)[days];
  // Sans matériel, il n'y a pas assez d'exercices de tirage pour un split Push/Pull/Legs
  if (goal.place === 'bodyweight' && split.includes('pull')) {
    split = ['upper_A', 'lower_A', 'full_B', 'upper_B', 'lower_B', 'full_C'].slice(0, days);
  }
  const scheme = SCHEMES[goal.type] || SCHEMES.muscle;
  const seen = {};

  const sessions = split.map((typeKey, i) => {
    const type = SESSION_TYPES[typeKey];
    seen[typeKey] = (seen[typeKey] || 0) + 1;
    const repeat = seen[typeKey] - 1; // séance répétée dans la semaine → variantes différentes
    const key = `${typeKey}-${repeat}`;
    const used = new Set();
    let items = [];

    type.slots.forEach((slot, si) => {
      let cands = candidatesFor(slot.patterns, goal.place, level).filter((e) => !used.has(e.id));
      // Avec du matériel, on privilégie les exercices chargés (sauf gainage/cardio)
      if (goal.place !== 'bodyweight' && !slot.patterns.some((p) => p === 'core' || p.startsWith('cardio'))) {
        const loaded = cands.filter((e) => e.equip !== 'body');
        if (loaded.length) cands = loaded;
      }
      if (!cands.length) return;
      const swapKey = `${key}:${si}`;
      let ex = swaps[swapKey] && EXERCISE_BY_ID[swaps[swapKey]];
      if (!ex) ex = cands[(slot.v + repeat) % cands.length];
      used.add(ex.id);

      if (slot.role === 'cardio') {
        items.push({ slot: si, swapKey, patterns: slot.patterns, exerciseId: ex.id, cardio: true, minutes: duration >= 60 ? 35 : 25, sets: 1, reps: `${duration >= 60 ? 35 : 25} min`, rest: 0 });
        return;
      }
      const sc = scheme[slot.role];
      let sets = slot.role === 'compound' ? (level >= 2 ? 4 : 3) : 3;
      if (goal.type === 'tone' && slot.role === 'iso') sets = 2;
      const reps = TIMED.has(ex.id) ? (level >= 2 ? '45 s' : '30 s') : sc.reps;
      items.push({ slot: si, swapKey, patterns: slot.patterns, exerciseId: ex.id, sets, reps, rest: sc.rest, role: slot.role });
    });

    // Ajustement à la durée choisie
    const warmup = 8;
    const minutesOf = (list) => warmup + list.reduce((t, it) => t + (it.cardio ? it.minutes : (it.sets * (45 + it.rest)) / 60 + 1), 0);
    while (minutesOf(items) > duration && items.length > 3) {
      const iso = [...items].reverse().find((it) => it.role === 'iso' && it.sets > 2);
      if (iso) iso.sets -= 1; else items = items.slice(0, -1);
    }
    // Finisher cardio pour la perte de poids et la remise en forme
    let finisher = null;
    if ((goal.type === 'fat_loss' || goal.type === 'tone') && typeKey !== 'cardio') {
      const left = duration - minutesOf(items);
      if (left >= 8) {
        const c = candidatesFor(['cardio_hiit'], goal.place, level);
        if (c.length) {
          const ex = c[i % c.length];
          const minutes = Math.min(20, Math.floor(left));
          finisher = { exerciseId: ex.id, minutes, protocol: minutes >= 15 ? '30 s effort / 30 s récup' : '20 s effort / 40 s récup' };
        }
      }
    }
    const estimated = Math.round(minutesOf(items) + (finisher ? finisher.minutes : 0));
    return {
      key, index: i, day: WEEKDAYS[DAY_MAP[days][i]], name: repeat ? `${type.name} (bis)` : type.name, focus: type.focus,
      items, finisher, estimated, totalSets: items.reduce((s, it) => s + (it.cardio ? 1 : it.sets), 0),
    };
  });

  return { sessions, days, duration, split };
}

/* ========================= CONSEILS ========================= */
export function goalTips(goalType) {
  return {
    muscle: ['Ajoute 1 répétition ou un peu de charge chaque semaine (surcharge progressive).', 'Vise 0,25 à 0,5 % de prise de poids par semaine.', 'Dors 7 à 9 h : c’est là que le muscle se construit.'],
    fat_loss: ['Garde des charges lourdes : c’est ce qui préserve tes muscles.', 'Vise 8 000 à 10 000 pas par jour en plus des séances.', 'Mange des protéines à chaque repas pour limiter la faim.'],
    glutes: ['Pousse fort dans les talons et serre les fessiers 1 s en haut de chaque répétition.', 'Augmente régulièrement les charges sur le hip thrust : c’est l’exercice roi.', 'Assez de protéines (1,6 à 2 g/kg) pour que les fessiers se développent.'],
    tone: ['La régularité compte plus que l’intensité : 3 séances par semaine suffisent.', 'Augmente progressivement le nombre de répétitions.', 'Bouge tous les jours : marche, escaliers, vélo.'],
  }[goalType] || [];
}
