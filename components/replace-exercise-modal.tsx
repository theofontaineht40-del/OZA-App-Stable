import { Ionicons } from "@expo/vector-icons";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Colors } from "../constants/colors";
import { ExerciseTemplate } from "../constants/exercise-library";
import { Radius } from "../constants/tokens";
import ExerciseThumb from "./exercise-thumb";

// Choix d'un exercice de remplacement pendant la séance (matériel pris, pas
// disponible...). La liste vient de services/exercise-alternatives.ts.
export default function ReplaceExerciseModal({
  currentName,
  alternatives,
  originalName,
  onSelect,
  onRestore,
  onClose,
}: {
  // null = fermé.
  currentName: string | null;
  alternatives: ExerciseTemplate[];
  // Nom prévu au programme, si l'exercice a déjà été remplacé.
  originalName?: string;
  onSelect: (exercise: ExerciseTemplate) => void;
  onRestore: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={currentName !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title}>Remplacer l'exercice</Text>
              <Text style={styles.sub} numberOfLines={2}>
                {currentName} · même muscle principal, avec ton matériel
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {!!originalName && (
            <TouchableOpacity style={styles.restore} onPress={onRestore}>
              <Ionicons name="arrow-undo-outline" size={16} color={Colors.primary} />
              <Text style={styles.restoreText} numberOfLines={1}>
                Revenir à l'exercice prévu : {originalName}
              </Text>
            </TouchableOpacity>
          )}

          <ScrollView style={styles.list}>
            {alternatives.length === 0 ? (
              <Text style={styles.empty}>
                Aucune alternative trouvée avec ton matériel. Demande à ton coach.
              </Text>
            ) : (
              alternatives.map((e) => (
                <TouchableOpacity key={e.id} style={styles.item} onPress={() => onSelect(e)}>
                  <ExerciseThumb exercise={e} size={48} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.itemName}>{e.nom}</Text>
                    <Text style={styles.itemSub} numberOfLines={1}>
                      {[e.materiel.join(", "), e.groupesMusculaires.join(", ")].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          <Text style={styles.note}>
            Si tu changes à cause d'une douleur, arrête et préviens ton coach : cette liste ne tient pas compte des blessures.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(6, 45, 43, 0.6)", justifyContent: "center", padding: 16 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 16, maxHeight: "85%", width: "100%", maxWidth: 480, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 10 },
  title: { fontSize: 17, fontWeight: "700", color: Colors.text },
  sub: { fontSize: 12.5, color: Colors.textSecondary, marginTop: 2 },
  restore: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  restoreText: { flex: 1, fontSize: 13, fontWeight: "600", color: Colors.primary },
  list: { flexGrow: 0 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  itemName: { fontSize: 14.5, fontWeight: "600", color: Colors.text },
  itemSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  empty: { fontSize: 13.5, color: Colors.textSecondary, paddingVertical: 16 },
  note: { fontSize: 11, color: Colors.textSecondary, marginTop: 10, lineHeight: 15 },
});
