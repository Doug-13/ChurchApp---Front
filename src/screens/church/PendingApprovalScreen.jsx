// src/screens/church/PendingApprovalScreen.jsx
// Solicitação de entrada aguardando aprovação de um responsável.
// Abre direto quando o /users/me devolve accessStatus PENDING.
import React, { useCallback, useMemo, useState } from "react";
import { View, StyleSheet, ScrollView, Platform, Alert } from "react-native";
import {
  ActivityIndicator,
  Avatar,
  Icon,
  Snackbar,
  Surface,
  Text,
  TouchableRipple,
  useTheme,
} from "react-native-paper";

import { useAuth } from "../../context/AuthContext";
import { cancelJoinRequest } from "../../services/churchService";

// ── Design tokens — Design Manual ─────────────────────────────────────────
const NAVY          = "#1A2366";
const BRAND_BLUE    = "#4158D0";
const BRAND_LIGHT   = "#EEF0FA";
const BG            = "#F5F6FA";
const MUTED         = "#9198B5";
const BORDER        = "#E4E6F0";
const WARNING       = "#F5A623";
const WARNING_LIGHT = "#FEF5E7";
const DANGER        = "#E84D4D";

function dedupeById(list) {
  const map = new Map();
  for (const item of list) {
    if (item?.id != null) map.set(String(item.id), item);
  }
  return Array.from(map.values());
}

function formatRequestedAt(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

// ── Sub-componentes (nível de módulo, sem hooks) ──────────────────────────

function PendingChurchRow({ church, tc, cancelling, onCancel }) {
  const subtitle = [church.city, church.state].filter(Boolean).join(" • ");
  const requested = formatRequestedAt(church.requestedAt);

  return (
    <View style={[styles.churchRow, { borderBottomColor: tc.outline }]}>
      <View style={[styles.sideBar, { backgroundColor: WARNING }]} />
      {church.logoUrl ? (
        <Avatar.Image size={40} source={{ uri: church.logoUrl }} style={{ borderRadius: 12 }} />
      ) : (
        <View style={[styles.churchIcon, { backgroundColor: WARNING_LIGHT }]}>
          <Icon source="church" size={20} color={WARNING} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.churchName} numberOfLines={1}>{church.name || "Igreja"}</Text>
        <Text style={styles.churchMeta} numberOfLines={1}>
          {[subtitle, requested ? `Pedido em ${requested}` : null].filter(Boolean).join(" • ") || "Aguardando aprovação"}
        </Text>
      </View>
      {!!church.id && (
        <TouchableRipple
          borderless
          disabled={cancelling}
          onPress={() => onCancel(church)}
          style={styles.cancelPill}
        >
          {cancelling
            ? <ActivityIndicator size="small" color={DANGER} />
            : <Text style={styles.cancelPillText}>Cancelar</Text>}
        </TouchableRipple>
      )}
    </View>
  );
}

function PrimaryButton({ label, onPress, loading }) {
  return (
    <TouchableRipple
      onPress={onPress}
      disabled={loading}
      borderless
      style={[styles.primaryBtn, loading && { opacity: 0.55 }]}
    >
      {loading
        ? <ActivityIndicator color="#fff" size="small" />
        : <Text style={styles.primaryBtnText}>{label}</Text>}
    </TouchableRipple>
  );
}

function OutlineButton({ label, icon, onPress, color = NAVY }) {
  return (
    <TouchableRipple onPress={onPress} borderless style={styles.outlineBtn}>
      <View style={styles.outlineBtnInner}>
        {!!icon && <Icon source={icon} size={16} color={color} />}
        <Text style={[styles.outlineBtnText, { color }]}>{label}</Text>
      </View>
    </TouchableRipple>
  );
}

// ── Tela ──────────────────────────────────────────────────────────────────

export default function PendingApprovalScreen({ route, navigation }) {
  const theme = useTheme();
  const { refreshMe, signOut, pendingChurches } = useAuth();

  const tc = useMemo(() => ({
    surface: theme.colors.surface,
    bg:      theme.colors.background,
    outline: theme.colors.outlineVariant,
    text:    theme.colors.onSurface,
    muted:   theme.colors.onSurfaceVariant,
    primary: theme.colors.primary,
  }), [theme]);

  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [snack, setSnack] = useState("");

  // Igrejas pendentes: as do /users/me + a que veio por parâmetro (se houver)
  const churches = useMemo(() => {
    const fromParams = route.params?.church ? [route.params.church] : [];
    return dedupeById([...pendingChurches, ...fromParams]);
  }, [pendingChurches, route.params?.church]);

  const goOnboarding = useCallback(() => {
    navigation.navigate("ChurchOnboarding");
  }, [navigation]);

  // Se aprovado, o refreshMe() muda o churchStatus e o app abre sozinho.
  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const me = await refreshMe();
      if (me && me.accessStatus !== "ACTIVE" && !me.activeChurchId) {
        setSnack("Ainda aguardando aprovação.");
      }
    } catch (e) {
      setSnack("Não foi possível atualizar. Verifique sua conexão.");
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, refreshMe]);

  const doCancel = useCallback(async (church) => {
    setCancellingId(String(church.id));
    try {
      await cancelJoinRequest(church.id);
      await refreshMe();
      if (route.params?.church?.id === church.id) {
        navigation.setParams({ church: undefined });
      }
      setSnack("Solicitação cancelada.");
    } catch (e) {
      Alert.alert("Erro", String(e?.message || "Não foi possível cancelar a solicitação."));
    } finally {
      setCancellingId(null);
    }
  }, [refreshMe, navigation, route.params?.church?.id]);

  const handleCancel = useCallback((church) => {
    Alert.alert(
      "Cancelar solicitação",
      `Deseja cancelar o pedido de entrada em “${church.name || "igreja"}”?`,
      [
        { text: "Voltar", style: "cancel" },
        { text: "Cancelar pedido", style: "destructive", onPress: () => doCancel(church) },
      ],
    );
  }, [doCancel]);

  const title = churches.length === 1 ? churches[0].name : null;

  return (
    <View style={[styles.root, { backgroundColor: BG }]}>
      {/* ── Hero (NAVY fixo — Design Manual) ── */}
      <View style={styles.hero}>
        <View style={[styles.blob, { width: 220, height: 220, top: -60, right: -50, backgroundColor: "rgba(255,255,255,0.07)" }]} />
        <View style={[styles.blob, { width: 140, height: 140, bottom: -70, left: -30, backgroundColor: "rgba(255,255,255,0.05)" }]} />

        <View style={styles.heroTopRow}>
          <TouchableRipple borderless onPress={goOnboarding} style={styles.heroPillBtn}>
            <View style={styles.heroPillBtnInner}>
              <Icon source="arrow-left" size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroPillBtnText}>Igrejas</Text>
            </View>
          </TouchableRipple>
          <TouchableRipple borderless onPress={signOut} style={styles.heroPillBtn}>
            <View style={styles.heroPillBtnInner}>
              <Icon source="logout" size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroPillBtnText}>Sair</Text>
            </View>
          </TouchableRipple>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.heroIcon}>
            <Icon source="clock-outline" size={26} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGreet}>Solicitação enviada</Text>
            <Text style={styles.heroTitle} numberOfLines={2}>Aguardando aprovação</Text>
            <View style={styles.heroPill}>
              <View style={[styles.heroPillDot, { backgroundColor: "#FFD97D" }]} />
              <Text style={styles.heroPillText} numberOfLines={1}>
                {title || (churches.length > 1 ? `${churches.length} igrejas` : "Pendente")}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ── Card de status ── */}
        <Surface style={[styles.card, { backgroundColor: tc.surface }]} elevation={0}>
          <View style={[styles.cardStrip, { backgroundColor: WARNING }]} />
          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: WARNING_LIGHT }]}>
                <Icon source="account-clock-outline" size={18} color={WARNING} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Quase lá</Text>
                <Text style={styles.cardDesc}>
                  Assim que um responsável aprovar, você terá acesso ao app da igreja.
                  Toque em “Atualizar status” para verificar.
                </Text>
              </View>
            </View>

            {churches.length > 0 && (
              <View style={[styles.rowsWrap, { borderColor: tc.outline }]}>
                {churches.map((c) => (
                  <PendingChurchRow
                    key={String(c.id ?? c.name)}
                    church={c}
                    tc={tc}
                    cancelling={cancellingId === String(c.id)}
                    onCancel={handleCancel}
                  />
                ))}
              </View>
            )}

            <PrimaryButton label="Atualizar status" onPress={handleRefresh} loading={refreshing} />
            <OutlineButton label="Escolher outra igreja" icon="magnify" onPress={goOnboarding} />
          </View>
        </Surface>

        <View style={styles.infoBadge}>
          <Icon source="information-outline" size={13} color={BRAND_BLUE} />
          <Text style={styles.infoBadgeText}>
            Você pode fechar o app. Ao voltar, verificamos sua solicitação automaticamente.
          </Text>
        </View>
      </ScrollView>

      <Snackbar visible={!!snack} onDismiss={() => setSnack("")} duration={2500}>
        {snack}
      </Snackbar>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },

  hero: {
    backgroundColor: NAVY,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === "android" ? 36 : 22,
    paddingBottom: 22,
    overflow: "hidden",
  },
  blob: { position: "absolute", borderRadius: 999 },

  heroTopRow:       { flexDirection: "row", justifyContent: "space-between", marginBottom: 16, zIndex: 2 },
  heroPillBtn:      { borderRadius: 999 },
  heroPillBtnInner: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.15)" },
  heroPillBtnText:  { fontSize: 12, fontWeight: "700", color: "rgba(255,255,255,0.85)" },

  heroBody:    { flexDirection: "row", alignItems: "center", gap: 14, zIndex: 2 },
  heroIcon:    { width: 48, height: 48, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  heroGreet:   { fontSize: 12, fontWeight: "600", color: "rgba(255,255,255,0.72)" },
  heroTitle:   { fontSize: 22, fontWeight: "900", color: "#FFFFFF", letterSpacing: -0.6, marginTop: 2 },
  heroPill:    { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.15)" },
  heroPillDot: { width: 6, height: 6, borderRadius: 999 },
  heroPillText:{ fontSize: 11, fontWeight: "600", color: "rgba(255,255,255,0.85)" },

  scroll: { padding: 16, gap: 12, paddingBottom: 32 },

  card: {
    borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: BORDER,
    ...Platform.select({
      ios:     { shadowColor: NAVY, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 2 },
    }),
  },
  cardStrip:  { height: 4 },
  cardBody:   { padding: 16, gap: 12 },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIcon:   { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardTitle:  { fontSize: 15, fontWeight: "900", color: NAVY, letterSpacing: -0.3 },
  cardDesc:   { fontSize: 12, color: MUTED, marginTop: 3, lineHeight: 18 },

  rowsWrap:   { borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  churchRow:  { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, paddingRight: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  sideBar:    { width: 3, alignSelf: "stretch", borderRadius: 999 },
  churchIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  churchName: { fontSize: 13, fontWeight: "800", color: NAVY, letterSpacing: -0.2 },
  churchMeta: { fontSize: 11, color: MUTED, marginTop: 2, fontWeight: "600" },
  cancelPill: { minWidth: 76, height: 30, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: "#FECACA", alignItems: "center", justifyContent: "center" },
  cancelPillText: { fontSize: 11, fontWeight: "800", color: DANGER },

  primaryBtn:     { height: 52, borderRadius: 16, backgroundColor: BRAND_BLUE, alignItems: "center", justifyContent: "center", marginTop: 4 },
  primaryBtnText: { fontSize: 15, fontWeight: "900", color: "#fff", letterSpacing: -0.2 },

  outlineBtn:      { height: 48, borderRadius: 16, borderWidth: 1.5, borderColor: BORDER, alignItems: "center", justifyContent: "center" },
  outlineBtnInner: { flexDirection: "row", alignItems: "center", gap: 7 },
  outlineBtnText:  { fontSize: 14, fontWeight: "800" },

  infoBadge:     { flexDirection: "row", alignItems: "flex-start", gap: 7, backgroundColor: BRAND_LIGHT, borderRadius: 12, padding: 10 },
  infoBadgeText: { flex: 1, fontSize: 11.5, color: BRAND_BLUE, lineHeight: 17, fontWeight: "600" },
});
