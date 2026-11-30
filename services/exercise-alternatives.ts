import type { ExerciseTemplate, Materiel } from "../constants/exercise-library";
import type { MaterielKey } from "../constants/onboarding";

// « Remplacer un exercice » : propose d'autres exercices qui travaillent le même
// muscle principal avec le matériel du sportif. C'est un choix par proximité
// (muscle, mouvement, qualités), pas un avis médical : il ne tient pas compte
// d'une douleur ou d'une blessure.

// Matériel de la bibliothèque rendu disponible par chaque réponse du
// questionnaire. « Poids du corps » est toujours disponible.
const AVAILABLE: Record<MaterielKey, Materiel[] | "tout"> = {
  salle: "tout",
  barre_rack: ["Barre", "Banc"],
  halteres: ["Haltères", "Kettlebell"],
  elastiques: ["Élastique"],
  poids_du_corps: [],
  terrain: [],
  cardio: [],
};

// null = matériel non renseigné : on ne filtre rien.
export function availableMateriel(profile: MaterielKey[]): Set<Materiel> | null {
  if (profile.length === 0 || profile.some((k) => AVAILABLE[k] === "tout")) return null;
  const set = new Set<Materiel>(["Poids du corps"]);
  for (const key of profile) {
    const list = AVAILABLE[key];
    if (Array.isArray(list)) for (const m of list) set.add(m);
  }
  return set;
}

export function isDoable(exercise: ExerciseTemplate, available: Set<Materiel> | null): boolean {
  if (!available) return true;
  return exercise.materiel.every((m) => available.has(m));
}

export function findAlternatives(
  current: ExerciseTemplate,
  library: ExerciseTemplate[],
  options: { materiel?: MaterielKey[]; excludeNames?: string[]; limit?: number } = {},
): ExerciseTemplate[] {
  const main = current.groupesMusculaires[0];
  if (!main) return [];
  const available = availableMateriel(options.materiel ?? []);
  const excluded = new Set([current.nom, ...(options.excludeNames ?? [])].map((n) => n.toLowerCase()));

  const score = (e: ExerciseTemplate) =>
    (e.pattern && e.pattern === current.pattern ? 4 : 0) +
    (e.groupesMusculaires[0] === main ? 3 : 0) +
    e.groupesMusculaires.filter((g) => current.groupesMusculaires.includes(g)).length +
    e.qualitesPhysiques.filter((q) => current.qualitesPhysiques.includes(q)).length;

  const candidates = library
    .filter((e) => e.id !== current.id && !excluded.has(e.nom.toLowerCase()))
    // Les fiches « (schéma) » sont des illustrations en double d'autres exercices.
    .filter((e) => !/schéma\)/i.test(e.nom))
    .filter((e) => e.groupesMusculaires.includes(main))
    .filter((e) => isDoable(e, available));
  // On garde la même qualité travaillée (un saut ne remplace pas un squat lourd),
  // sauf s'il ne reste alors plus rien à proposer.
  const sameQuality = candidates.filter((e) => e.qualitesPhysiques.some((q) => current.qualitesPhysiques.includes(q)));

  return (sameQuality.length > 0 ? sameQuality : candidates)
    .sort((a, b) => score(b) - score(a) || a.nom.localeCompare(b.nom, "fr"))
    .slice(0, options.limit ?? 10);
}
