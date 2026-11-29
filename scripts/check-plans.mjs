// Génère tous les programmes possibles et signale les séances trop courtes ou vides.
import { generatePlan, computeNutrition } from '../src/lib/plan.js';

const goals = ['muscle', 'fat_loss', 'glutes', 'tone'];
const places = ['gym', 'dumbbells', 'dumbbells_bands', 'bodyweight'];
let problems = 0, count = 0;
for (const type of goals) for (const place of places) for (const level of [1, 2, 3]) for (const days of [2, 3, 4, 5, 6]) for (const duration of [30, 45, 60, 90]) {
  const plan = generatePlan({ level }, { type, place, days, duration });
  count++;
  for (const s of plan.sessions) {
    if (s.items.length < 3) { problems++; console.log(`⚠ ${type}/${place}/niv${level}/${days}j/${duration}min ${s.name}: ${s.items.length} exercice(s)`); }
  }
}
console.log(`${count} programmes générés, ${problems} séance(s) à moins de 3 exercices.`);

const sample = generatePlan({ level: 1 }, { type: 'glutes', place: 'dumbbells', days: 3, duration: 60 });
for (const s of sample.sessions) console.log(`\n${s.day} — ${s.name} (~${s.estimated} min)\n` + s.items.map((i) => `  ${i.exerciseId} ${i.sets}×${i.reps} repos ${i.rest}s`).join('\n'));
console.log(computeNutrition({ sex: 'f', age: 24, height: 165, weight: 58, lifestyle: 1.2, level: 1 }, { type: 'glutes', targetWeight: 61, weeks: 16, days: 3 }));
console.log(computeNutrition({ sex: 'm', age: 30, height: 180, weight: 95, lifestyle: 1.2, level: 1 }, { type: 'fat_loss', targetWeight: 80, weeks: 8, days: 4 }));
