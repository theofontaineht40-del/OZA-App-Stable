import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExerciseTemplate } from "../constants/exercise-library";
import { availableMateriel, findAlternatives } from "./exercise-alternatives";

const ex = (
  id: string,
  groupes: string[],
  materiel: string[],
  pattern?: string,
  qualites: string[] = ["Force"],
): ExerciseTemplate =>
  ({ id, nom: id, groupesMusculaires: groupes, materiel, sports: [], qualitesPhysiques: qualites, icon: "barbell-outline", pattern }) as any;

const squat = ex("Squat barre", ["Quadriceps", "Fessiers"], ["Barre"], "squat");
const library = [
  squat,
  ex("Presse", ["Quadriceps"], ["Machine"]),
  ex("Goblet squat", ["Quadriceps", "Fessiers"], ["Haltères"], "squat"),
  ex("Squat poids du corps", ["Quadriceps", "Fessiers"], ["Poids du corps"], "squat"),
  ex("Hip thrust", ["Fessiers"], ["Barre", "Banc"], "hinge"),
  ex("Développé couché", ["Pectoraux"], ["Barre", "Banc"], "push"),
];

test("seuls les exercices du même muscle principal sont proposés, jamais l'exercice lui-même", () => {
  const names = findAlternatives(squat, library).map((e) => e.nom);
  assert.deepEqual([...names].sort(), ["Goblet squat", "Presse", "Squat poids du corps"]);
});

test("le même mouvement passe devant", () => {
  const res = findAlternatives(squat, library);
  assert.equal(res[res.length - 1].nom, "Presse");
});

test("le matériel déclaré filtre les propositions", () => {
  assert.deepEqual(findAlternatives(squat, library, { materiel: ["poids_du_corps"] }).map((e) => e.nom), ["Squat poids du corps"]);
  assert.deepEqual(
    findAlternatives(squat, library, { materiel: ["halteres"] }).map((e) => e.nom).sort(),
    ["Goblet squat", "Squat poids du corps"],
  );
});

test("salle complète ou matériel non renseigné : aucun filtre", () => {
  assert.equal(availableMateriel(["salle", "elastiques"]), null);
  assert.equal(availableMateriel([]), null);
  assert.equal(findAlternatives(squat, library, { materiel: ["salle"] }).length, 3);
});

test("les exercices déjà dans la séance sont écartés, et la liste est limitée", () => {
  assert.ok(!findAlternatives(squat, library, { excludeNames: ["Presse"] }).some((e) => e.nom === "Presse"));
  assert.equal(findAlternatives(squat, library, { limit: 1 }).length, 1);
});

test("un exercice sans muscle connu n'a pas d'alternative", () => {
  assert.deepEqual(findAlternatives(ex("Inconnu", [], []), library), []);
});

test("un exercice d'une autre qualité n'est proposé que s'il n'y a rien d'autre", () => {
  const saut = ex("Saut", ["Quadriceps"], ["Poids du corps"], "squat", ["Puissance"]);
  assert.ok(!findAlternatives(squat, [...library, saut]).some((e) => e.nom === "Saut"));
  assert.deepEqual(findAlternatives(squat, [squat, saut]).map((e) => e.nom), ["Saut"]);
});

test("les fiches « schéma », doublons d'illustration, ne sont pas proposées", () => {
  const doublons = [ex("Back squat (schéma)", ["Quadriceps"], ["Barre"], "squat"), ex("Front squat (variante schéma)", ["Quadriceps"], ["Barre"], "squat")];
  assert.ok(!findAlternatives(squat, [...library, ...doublons]).some((e) => e.nom.includes("schéma")));
});
