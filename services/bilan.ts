import type { MuscleGroup } from "../constants/muscle-groups";

// « Mon bilan » : résumé d'une semaine (lundi à dimanche) calculé uniquement
// à partir des séances enregistrées. Aucun chiffre estimé : pas de calories,
// pas de 1RM calculé. Seuls les exercices cochés « fait » comptent.

export type BilanLog = { exerciceNom: string; seriesReelles: string; chargeReelle: string; complete: boolean };
export type BilanSession = { date: string; duration: number; load: number; exerciseLogs: BilanLog[] | null };

export type WeekRange = { start: string; end: string };

const DAY = 86400000;
const parse = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
};
const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// Lundi et dimanche de la semaine qui contient `today`, décalés de `offset` semaines.
export function weekRange(today: string, offset = 0): WeekRange {
  const t = parse(today);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // lundi = 0
  const start = t - dow * DAY + offset * 7 * DAY;
  return { start: fmt(start), end: fmt(start + 6 * DAY) };
}

const num = (v: string | undefined) => {
  const n = parseFloat((v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export type MuscleShare = { group: MuscleGroup; sets: number; share: number };
export type WeekRecord = { exerciceNom: string; value: number; previousBest: number };

export type WeekBilan = {
  range: WeekRange;
  sessions: number;
  minutes: number;
  load: number;
  records: WeekRecord[];
  muscles: MuscleShare[];
  totalSets: number;
};

// `mainMuscle` : muscle principal d'un exercice (ou null s'il est inconnu).
export function computeWeekBilan(
  sessions: BilanSession[],
  mainMuscle: (exerciseName: string) => MuscleGroup | null,
  today: string,
  offset = 0,
): WeekBilan {
  const range = weekRange(today, offset);
  const inWeek = sessions.filter((s) => s.date >= range.start && s.date <= range.end);
  const before = sessions.filter((s) => s.date < range.start);

  // Meilleure charge connue avant la semaine, par exercice.
  const prior = new Map<string, number>();
  for (const s of before) {
    for (const l of s.exerciseLogs ?? []) {
      if (!l.complete) continue;
      const v = num(l.chargeReelle);
      if (v > 0 && v > (prior.get(l.exerciceNom) ?? 0)) prior.set(l.exerciceNom, v);
    }
  }

  const weekBest = new Map<string, number>();
  const sets = new Map<MuscleGroup, number>();
  for (const s of inWeek) {
    for (const l of s.exerciseLogs ?? []) {
      if (!l.complete) continue;
      const v = num(l.chargeReelle);
      if (v > (weekBest.get(l.exerciceNom) ?? 0)) weekBest.set(l.exerciceNom, v);
      const g = mainMuscle(l.exerciceNom);
      const n = num(l.seriesReelles);
      if (g && n > 0) sets.set(g, (sets.get(g) ?? 0) + n);
    }
  }

  // Un record demande une charge antérieure à battre : la première fois, rien à comparer.
  const records: WeekRecord[] = [];
  for (const [exerciceNom, value] of weekBest) {
    const previousBest = prior.get(exerciceNom);
    if (previousBest !== undefined && value > previousBest) records.push({ exerciceNom, value, previousBest });
  }

  const totalSets = [...sets.values()].reduce((a, b) => a + b, 0);
  const muscles = [...sets.entries()]
    .map(([group, n]) => ({ group, sets: n, share: totalSets > 0 ? n / totalSets : 0 }))
    .sort((a, b) => b.sets - a.sets);

  return {
    range,
    sessions: inWeek.length,
    minutes: inWeek.reduce((a, s) => a + (s.duration || 0), 0),
    load: inWeek.reduce((a, s) => a + (s.load || 0), 0),
    records,
    muscles,
    totalSets,
  };
}

// Progression par exercice : meilleure charge de chaque séance où il a été fait.
export function progressionByExercise(sessions: BilanSession[]): Record<string, { date: string; value: number }[]> {
  const map: Record<string, Map<string, number>> = {};
  for (const s of sessions) {
    for (const l of s.exerciseLogs ?? []) {
      if (!l.complete) continue;
      const v = num(l.chargeReelle);
      if (v <= 0) continue;
      const byDate = (map[l.exerciceNom] ??= new Map());
      if (v > (byDate.get(s.date) ?? 0)) byDate.set(s.date, v);
    }
  }
  const out: Record<string, { date: string; value: number }[]> = {};
  for (const [name, byDate] of Object.entries(map)) {
    out[name] = [...byDate.entries()].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));
  }
  return out;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
