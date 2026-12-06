import { router } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import BilanView from "../../components/bilan-view";
import { Colors } from "../../constants/colors";
import { auth } from "../../firebase";
import { getAthleteProfile } from "../../services/athlete-profile";
import { getSessionsForSportif, SessionRecord } from "../../services/tracking";

export default function BilanScreen() {
  const [sessions, setSessions] = useState<SessionRecord[] | null>(null);
  const [target, setTarget] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }
      getAthleteProfile(user.uid)
        .then((p) => setTarget(p?.seancesParSemaine ?? null))
        .catch(() => {});
      try {
        setSessions(await getSessionsForSportif(user.uid));
      } catch {
        setSessions([]);
      }
    });
    return unsubscribe;
  }, []);

  if (!sessions) return <View style={{ flex: 1, backgroundColor: Colors.background }} />;
  return <BilanView sessions={sessions} target={target} />;
}
