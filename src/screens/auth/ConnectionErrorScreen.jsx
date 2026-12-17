// src/screens/auth/ConnectionErrorScreen.jsx
// Exibida quando o usuário está logado mas o GET /users/me falhou
// (sem internet, servidor acordando, erro 5xx). Evita mandar um membro
// com igreja para a tela de "escolher igreja".
import React, { useState } from "react";
import { View, StyleSheet, Platform, SafeAreaView } from "react-native";
import { ActivityIndicator, Icon, Text, TouchableRipple } from "react-native-paper";
import { useAuth } from "../../context/AuthContext";

// ── Design tokens (Design Manual) ─────────────────────────────────────────
const NAVY        = "#1A2366";
const BRAND_BLUE  = "#4158D0";
const BG          = "#F5F6FA";
const MUTED       = "#9198B5";
const BORDER      = "#E4E6F0";
const DANGER      = "#E84D4D";
const DANGER_BG   = "#FEECEC";

export default function ConnectionErrorScreen() {
  const { retryMe, signOut, meError } = useAuth();
  const [retrying, setRetrying] = useState(false);

  async function handleRetry() {
    if (retrying) return;
    setRetrying(true);
    try {
      await retryMe();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <View style={styles.card}>
          <View style={[styles.cardStrip, { backgroundColor: DANGER }]} />
          <View style={styles.cardBody}>
            <View style={styles.iconWrap}>
              <Icon source="alert-circle-outline" size={30} color={DANGER} />
            </View>

            <Text style={styles.title}>Não conseguimos conectar</Text>
            <Text style={styles.desc}>
              Verifique sua internet. Se acabou de abrir o app, o servidor pode
              levar alguns segundos para responder.
            </Text>

            {!!meError && (
              <View style={styles.errorBox}>
                <Icon source="information-outline" size={14} color={DANGER} />
                <Text style={styles.errorText} numberOfLines={3}>{String(meError)}</Text>
              </View>
            )}

            <TouchableRipple
              onPress={handleRetry}
              disabled={retrying}
              borderless
              style={[styles.primaryBtn, retrying && { opacity: 0.55 }]}
            >
              {retrying
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.primaryBtnText}>Tentar novamente</Text>}
            </TouchableRipple>

            <TouchableRipple onPress={signOut} borderless style={styles.outlineBtn}>
              <View style={styles.outlineBtnInner}>
                <Icon source="logout" size={16} color={NAVY} />
                <Text style={styles.outlineBtnText}>Sair da conta</Text>
              </View>
            </TouchableRipple>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: BG },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 16 },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
    ...Platform.select({
      ios:     { shadowColor: NAVY, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 2 },
    }),
  },
  cardStrip: { height: 4 },
  cardBody:  { padding: 24, gap: 12, alignItems: "center" },

  iconWrap: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: DANGER_BG,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "900", color: NAVY, letterSpacing: -0.4, textAlign: "center" },
  desc:  { fontSize: 13, color: MUTED, textAlign: "center", lineHeight: 20 },

  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "stretch",
    backgroundColor: DANGER_BG, borderRadius: 12, padding: 10,
  },
  errorText: { flex: 1, fontSize: 12, color: DANGER, fontWeight: "600" },

  primaryBtn: {
    alignSelf: "stretch", height: 52, borderRadius: 16,
    backgroundColor: BRAND_BLUE, alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  primaryBtnText: { fontSize: 15, fontWeight: "900", color: "#fff", letterSpacing: -0.2 },

  outlineBtn: {
    alignSelf: "stretch", height: 48, borderRadius: 16,
    borderWidth: 1.5, borderColor: BORDER, alignItems: "center", justifyContent: "center",
  },
  outlineBtnInner: { flexDirection: "row", alignItems: "center", gap: 7 },
  outlineBtnText:  { fontSize: 14, fontWeight: "800", color: NAVY },
});
