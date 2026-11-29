// Vérifie que chaque exercice du catalogue existe bien dans free-exercise-db et possède 2 images.
// Usage : node scripts/check-exercises.mjs [chemin/vers/exercises.json]
// Sans argument, le fichier est téléchargé depuis GitHub.
import { readFile } from 'node:fs/promises';
import { EXERCISES } from '../src/data/exercises.js';

const src = process.argv[2];
const db = src
  ? JSON.parse(await readFile(src, 'utf8'))
  : await (await fetch('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json')).json();
const byId = new Map(db.map((e) => [e.id, e]));

let errors = 0;
for (const ex of EXERCISES) {
  const ref = byId.get(ex.id);
  if (!ref) { console.error(`✗ introuvable : ${ex.id}`); errors++; continue; }
  if (!ref.images || ref.images.length < 2) { console.error(`✗ moins de 2 images : ${ex.id}`); errors++; }
}
const ids = EXERCISES.map((e) => e.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) { console.error('✗ doublons :', dupes); errors++; }
console.log(`${EXERCISES.length} exercices vérifiés, ${errors} erreur(s).`);
process.exit(errors ? 1 : 0);
