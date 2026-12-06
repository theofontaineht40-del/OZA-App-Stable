import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Colors } from "../constants/colors";
import { resolveExerciseMuscles } from "../constants/exercise-muscles";
import { MUSCLE_LABELS } from "../constants/muscle-groups";
import { Radius, Shadow, Type } from "../constants/tokens";
import { computeWeekBilan, formatMinutes, progressionByExercise } from "../services/bilan";
import { todayKey } from "../services/load";
import { SessionRecord } from "../services/tracking";
import DonutChart from "./donut-chart";
import ProgressionChart from "./progression-chart";

const PALETTE = [Colors.primary, Colors.primaryLight, Colors.canard, "#E0B000", "#9DB3B1", "#C9D8D6"];

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
function shortDate(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

function weekTitle(offset: number): string {
  if (offset === 0) return "Cette semaine";
  if (offset === -1) return "Semaine dernière";
  return `Il y a ${-offset} semaines`;
}

// Mon bilan : la semaine en chiffres, la répartition du travail par muscle et
// la progression d'un exercice. Tout vient des séances enregistrées (exercices
// cochés « fait »), rien n'est estimé.
export default function BilanView({ sessions, target }: { sessions: SessionRecord[]; target: number | null }) {
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const today = todayKey();
  const bilan = useMemo(
    () => computeWeekBilan(sessions, (name) => resolveExerciseMuscles({ name })[0] ?? null, today, offset),
    [sessions, today, offset],
  );
  const progression = useMemo(() => progressionByExercise(sessions), [sessions]);
  // Par défaut, l'exercice le plus souvent fait (le plus parlant pour une courbe).
  const exercises = Object.keys(progression).sort(
    (a, b) => progression[b].length - progression[a].length || a.localeCompare(b, "fr"),
  );
  const current = selected && progression[selected] ? selected : exercises[0] ?? null;

  const slices = useMemo(() => {
    const top = bilan.muscles.slice(0, 5);
    const rest = bilan.muscles.slice(5).reduce((a, m) => a + m.sets, 0);
    const items = top.map((m, i) => ({ label: MUSCLE_LABELS[m.group], sets: m.sets, share: m.share, color: PALETTE[i] }));
    if (rest > 0) items.push({ label: "Autres", sets: rest, share: rest / bilan.totalSets, color: PALETTE[5] });
    return items;
  }, [bilan]);

  const progressText = target ? `${bilan.sessions} / ${target}` : String(bilan.sessions);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace("/sportif"))}>
        <Ionicons name="chevron-back" size={20} color={Colors.text} />
        <Text style={styles.backText}>Retour</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Mon bilan</Text>

      <View style={styles.weekRow}>
        <TouchableOpacity style={styles.weekBtn} onPress={() => setOffset(offset - 1)} accessibilityLabel="Semaine précédente">
          <Ionicons name="chevron-back" size={18} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.weekTitle}>{weekTitle(offset)}</Text>
          <Text style={styles.weekRange}>
            {shortDate(bilan.range.start)} au {shortDate(bilan.range.end)}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.weekBtn, offset === 0 && { opacity: 0.3 }]}
          disabled={offset === 0}
          onPress={() => setOffset(offset + 1)}
          accessibilityLabel="Semaine suivante"
        >
          <Ionicons name="chevron-forward" size={18} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.tiles}>
        <Tile icon="barbell-outline" value={progressText} label={target || bilan.sessions > 1 ? "séances" : "séance"} />
        <Tile icon="time-outline" value={formatMinutes(bilan.minutes)} label="de temps" />
        <Tile icon="flash-outline" value={String(Math.round(bilan.load))} label="charge (UA)" />
        <Tile icon="trophy-outline" value={String(bilan.records.length)} label={bilan.records.length > 1 ? "records" : "record"} />
      </View>

      {bilan.records.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Records de la semaine</Text>
          {bilan.records.map((r) => (
            <View key={r.exerciceNom} style={styles.recordRow}>
              <Ionicons name="trophy" size={16} color="#E0B000" />
              <Text style={styles.recordName} numberOfLines={1}>
                {r.exerciceNom}
              </Text>
              <Text style={styles.recordValue}>
                {r.value} kg <Text style={styles.recordPrev}>(avant : {r.previousBest} kg)</Text>
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Muscles travaillés</Text>
        {bilan.totalSets === 0 ? (
          <Text style={styles.empty}>
            Aucun exercice coché « fait » sur cette semaine. Coche tes exercices pendant la séance pour voir la répartition.
          </Text>
        ) : (
          <View style={styles.donutRow}>
            <DonutChart slices={slices.map((s) => ({ value: s.sets, color: s.color }))} centerValue={String(bilan.totalSets)} centerLabel="séries" />
            <View style={styles.legend}>
              {slices.map((s) => (
                <View key={s.label} style={styles.legendRow}>
                  <View style={[styles.dot, { backgroundColor: s.color }]} />
                  <Text style={styles.legendName} numberOfLines={1}>
                    {s.label}
                  </Text>
                  <Text style={styles.legendPct}>{Math.round(s.share * 100)} %</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        {bilan.totalSets > 0 && <Text style={styles.note}>Séries comptées pour le muscle principal de chaque exercice.</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Progression de la charge</Text>
        {exercises.length === 0 ? (
          <Text style={styles.empty}>Pas encore de charge enregistrée sur un exercice coché « fait ».</Text>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {exercises.map((nom) => (
                <TouchableOpacity key={nom} style={[styles.chip, current === nom && styles.chipActive]} onPress={() => setSelected(nom)}>
                  <Text style={[styles.chipText, current === nom && styles.chipTextActive]}>{nom}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {current && <ProgressionChart points={progression[current]} />}
            <Text style={styles.note}>Meilleure charge (kg) de chaque séance.</Text>
          </>
        )}
      </View>

      <TouchableOpacity style={styles.historyLink} onPress={() => router.push("/sportif/historique")}>
        <Text style={styles.historyText}>Voir toutes mes séances</Text>
        <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
      </TouchableOpacity>
    </ScrollView>
  );
}

function Tile({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={20} color={Colors.primary} />
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 64, paddingBottom: 110, maxWidth: 720, width: "100%", alignSelf: "center" },
  back: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  backText: { fontSize: 14, fontWeight: "600", color: Colors.text },
  title: { fontFamily: Type.heading, fontSize: 28, color: Colors.text, textTransform: "uppercase" },
  weekRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14, marginBottom: 16 },
  weekBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center", ...Shadow.card },
  weekTitle: { fontSize: 15, fontWeight: "700", color: Colors.text },
  weekRange: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  tile: { flexGrow: 1, flexBasis: "45%", minWidth: 130, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 14, gap: 2, ...Shadow.card },
  tileValue: { fontFamily: Type.heading, fontSize: 26, color: Colors.text, marginTop: 4 },
  tileLabel: { fontSize: 12, color: Colors.textSecondary },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 16, marginBottom: 14, ...Shadow.card },
  cardTitle: { fontSize: 14, fontWeight: "700", color: Colors.text, marginBottom: 12 },
  empty: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  note: { fontSize: 11, color: Colors.textSecondary, marginTop: 10 },
  recordRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  recordName: { flex: 1, minWidth: 0, fontSize: 14, color: Colors.text, fontWeight: "600" },
  recordValue: { fontSize: 13, fontWeight: "700", color: Colors.text },
  recordPrev: { fontSize: 11, fontWeight: "400", color: Colors.textSecondary },
  donutRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 18 },
  legend: { flex: 1, minWidth: 150, gap: 8 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendName: { flex: 1, minWidth: 0, fontSize: 13.5, color: Colors.text },
  legendPct: { fontSize: 13, fontWeight: "700", color: Colors.text },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: Colors.surfaceAlt, marginRight: 8 },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 12.5, fontWeight: "600", color: Colors.text },
  chipTextActive: { color: Colors.white },
  historyLink: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 12 },
  historyText: { fontSize: 14, fontWeight: "700", color: Colors.primary },
});
