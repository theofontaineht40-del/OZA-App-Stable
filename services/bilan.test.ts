import assert from "node:assert/strict";
import { test } from "node:test";

import type { MuscleGroup } from "../constants/muscle-groups";
import { computeWeekBilan, formatMinutes, progressionByExercise, weekRange } from "./bilan";

const main = (n: string): MuscleGroup | null => ({ Squat: "quadriceps", Développé: "chest", Tractions: "back" } as Record<string, MuscleGroup>)[n] ?? null;
const log = (exerciceNom: string, seriesReelles: string, chargeReelle: string, complete = true) => ({ exerciceNom, seriesReelles, chargeReelle, complete });
const sess = (date: string, logs: ReturnType<typeof log>[], duration = 60, load = 420) => ({ date, duration, load, exerciseLogs: logs });

// 2026-12-06 est un dimanche : sa semaine va du lundi 30 novembre au dimanche 6 décembre.
const TODAY = "2026-12-06";

test("la semaine va du lundi au dimanche, et se décale", () => {
  assert.deepEqual(weekRange("2026-12-06"), { start: "2026-11-30", end: "2026-12-06" });
  assert.deepEqual(weekRange("2026-12-02"), { start: "2026-11-30", end: "2026-12-06" });
  assert.deepEqual(weekRange("2026-12-07"), { start: "2026-12-07", end: "2026-12-13" });
  assert.deepEqual(weekRange("2026-12-06", -1), { start: "2026-11-23", end: "2026-11-29" });
});

test("séances, minutes et charge de la semaine seulement", () => {
  const b = computeWeekBilan([sess("2026-12-01", []), sess("2026-12-04", [], 45, 300), sess("2026-11-20", [], 90, 900)], main, TODAY);
  assert.equal(b.sessions, 2);
  assert.equal(b.minutes, 105);
  assert.equal(b.load, 720);
});

test("répartition des séries par muscle principal, exercices non cochés écartés", () => {
  const b = computeWeekBilan(
    [sess("2026-12-01", [log("Squat", "5", "100"), log("Développé", "3", "60"), log("Tractions", "4", "0", false), log("Inconnu", "9", "10")])],
    main,
    TODAY,
  );
  assert.equal(b.totalSets, 8);
  assert.deepEqual(b.muscles.map((m) => [m.group, m.sets]), [["quadriceps", 5], ["chest", 3]]);
  assert.equal(b.muscles[0].share, 5 / 8);
});

test("un record exige une charge antérieure à battre", () => {
  const b = computeWeekBilan(
    [
      sess("2026-11-10", [log("Squat", "5", "100"), log("Développé", "3", "60")]),
      sess("2026-12-02", [log("Squat", "5", "110"), log("Développé", "3", "60"), log("Tractions", "3", "20")]),
    ],
    main,
    TODAY,
  );
  assert.deepEqual(b.records, [{ exerciceNom: "Squat", value: 110, previousBest: 100 }]);
});

test("semaine précédente : offset -1", () => {
  const b = computeWeekBilan([sess("2026-11-25", [log("Squat", "5", "100")]), sess("2026-12-02", [])], main, TODAY, -1);
  assert.equal(b.sessions, 1);
  assert.equal(b.totalSets, 5);
});

test("progression : meilleure charge par jour, exercices cochés, triée par date", () => {
  const p = progressionByExercice();
  function progressionByExercice() {
    return progressionByExercise([
      sess("2026-12-02", [log("Squat", "5", "110")]),
      sess("2026-11-10", [log("Squat", "5", "100"), log("Squat", "3", "105")]),
      sess("2026-11-12", [log("Squat", "5", "200", false)]),
    ]);
  }
  assert.deepEqual(p.Squat, [{ date: "2026-11-10", value: 105 }, { date: "2026-12-02", value: 110 }]);
});

test("durées lisibles", () => {
  assert.equal(formatMinutes(45), "45 min");
  assert.equal(formatMinutes(120), "2 h");
  assert.equal(formatMinutes(105), "1 h 45");
});
