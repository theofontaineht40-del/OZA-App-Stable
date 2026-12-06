import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { Colors } from "../constants/colors";

export type DonutSlice = { value: number; color: string };

const SIZE = 148;
const STROKE = 24;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

// Anneau de répartition (parts en pourcentage du total). Le centre affiche un
// chiffre et un libellé au choix de l'appelant.
export default function DonutChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerValue: string;
  centerLabel: string;
}) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  let offset = 0;

  return (
    <View style={styles.wrap} accessibilityRole="image" accessibilityLabel={`${centerValue} ${centerLabel}`}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={Colors.surfaceAlt} strokeWidth={STROKE} fill="none" />
          {total > 0 &&
            slices.map((s, i) => {
              const len = (s.value / total) * CIRC;
              const circle = (
                <Circle
                  key={i}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  stroke={s.color}
                  strokeWidth={STROKE}
                  fill="none"
                  strokeDasharray={`${Math.max(len - 1.5, 0)} ${CIRC}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return circle;
            })}
        </G>
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.centerValue}>{centerValue}</Text>
        <Text style={styles.centerLabel}>{centerLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  center: { position: "absolute", alignItems: "center", justifyContent: "center" },
  centerValue: { fontSize: 24, fontWeight: "700", color: Colors.text },
  centerLabel: { fontSize: 11, color: Colors.textSecondary },
});
