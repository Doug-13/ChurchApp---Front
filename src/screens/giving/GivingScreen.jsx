// src/screens/giving/GivingScreen.jsx
// Tela de contribuição (dízimos e ofertas).
// Apenas exibe as informações configuradas pela igreja: o membro copia a chave
// ou lê o QR code e paga no app do próprio banco. O app não processa pagamentos.

import React, { useCallback, useMemo, useRef, useState } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Divider,
  Icon,
  Snackbar,
  Surface,
  Text,
  TouchableRipple,
  useTheme,
} from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import Clipboard from "@react-native-clipboard/clipboard";
import QRCode from "react-native-qrcode-svg";

import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";

// ─── Design tokens — Design Manual ChurchApp ─────────────────────────────────
const NAVY        = "#1A2366";
const BRAND       = "#4158D0";
const BRAND_LIGHT = "#EEF0FA";
const SUCCESS     = "#2DBF8A";
const SUCCESS_BG  = "#E8F9F3";
const WARNING     = "#F5A623";
const WARNING_BG  = "#FEF5E7";

export const PIX_KEY_TYPE_LABELS = {
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  PHONE: "Telefone",
  RANDOM: "Chave aleatória",
};

const ACCOUNT_TYPE_LABELS = {
  CORRENTE: "Conta corrente",
  POUPANCA: "Poupança",
};

function formatPixKey(key, type) {
  const k = String(key || "");
  if (type === "CPF" && k.length === 11) {
    return k.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (type === "CNPJ" && k.length === 14) {
    return k.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  }
  if (type === "PHONE" && /^\+55\d{10,11}$/.test(k)) {
    const d = k.slice(3);
    return d.length === 11
      ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
      : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return k;
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function SectionLabel({ title, color }) {
  return <Text style={[s.sectionLabel, { color }]}>{title}</Text>;
}

function CopyRow({ icon, label, value, copyValue, onCopy, tc, last }) {
  if (!value) return null;
  return (
    <>
      <TouchableRipple onPress={() => onCopy(copyValue ?? value, label)} style={s.infoRow}>
        <View style={s.infoRowInner}>
          <View style={[s.infoIcon, { backgroundColor: BRAND + "18" }]}>
            <Icon source={icon} size={18} color={BRAND} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.infoLabel, { color: tc.muted }]}>{label}</Text>
            <Text style={[s.infoValue, { color: tc.text }]} selectable>
              {value}
            </Text>
          </View>
          <Icon source="content-copy" size={18} color={tc.muted} />
        </View>
      </TouchableRipple>
      {!last && <Divider style={[s.divider, { backgroundColor: tc.outline }]} />}
    </>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function GivingScreen({ navigation }) {
  const theme = useTheme();
  const { activeChurchId, apiFetchAuth } = useAuth();
  // apiFetchAuth muda de identidade a cada render do AuthProvider: guardar em ref
  // evita recarregar a tela em loop.
  const apiRef = useRef(apiFetchAuth);
  apiRef.current = apiFetchAuth;
  const { isAdmin } = usePermissions();

  const tc = useMemo(
    () => ({
      surface: theme.colors.surface,
      bg: theme.colors.background,
      outline: theme.colors.outlineVariant,
      text: theme.colors.onSurface,
      muted: theme.colors.onSurfaceVariant,
      primary: theme.colors.primary,
    }),
    [theme],
  );

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [snack, setSnack] = useState("");

  const load = useCallback(async () => {
    if (!activeChurchId) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const res = await apiRef.current(`/churches/${activeChurchId}/giving`, { method: "GET" });
      setData(res && typeof res === "object" ? res : null);
    } catch (e) {
      console.warn("[GivingScreen] load error:", e?.message);
      setError("Não foi possível carregar as informações de contribuição.");
    }
  }, [activeChurchId]);

  // Carrega ao abrir e ao voltar da tela de configuração
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const copy = useCallback((value, label) => {
    Clipboard.setString(String(value || ""));
    setSnack(`${label} copiado`);
  }, []);

  const openSettings = () => navigation.navigate("GivingSettings");

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[s.root, s.center, { backgroundColor: tc.bg }]}>
        <ActivityIndicator color={BRAND} size="large" />
        <Text style={[s.loadingText, { color: tc.muted }]}>Carregando...</Text>
      </View>
    );
  }

  const enabled = !!data?.enabled;
  const pix = data?.pix;
  const bank = data?.bank;

  return (
    <View style={[s.root, { backgroundColor: tc.bg }]}>
      <ScrollView
        contentContainerStyle={s.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={BRAND} />}
      >
        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <View style={s.hero}>
          <View style={s.blobOne} />
          <View style={s.blobTwo} />
          <View style={s.heroIcon}>
            <Icon source="hand-heart-outline" size={26} color="#FFFFFF" />
          </View>
          <Text style={s.heroTitle}>Dízimos e ofertas</Text>
          <Text style={s.heroText}>
            {data?.message || "Sua contribuição ajuda a manter a obra e os projetos da igreja."}
          </Text>
          {!!data?.verse && <Text style={s.heroVerse}>“{data.verse}”</Text>}
        </View>

        {!!error && (
          <Surface elevation={0} style={[s.card, s.noticeCard, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
            <Text style={{ color: tc.text, fontSize: 13 }}>{error}</Text>
            <Button mode="contained" buttonColor={BRAND} style={s.primaryBtn} onPress={onRefresh}>
              Tentar novamente
            </Button>
          </Surface>
        )}

        {/* ── Sem configuração ──────────────────────────────────────────── */}
        {!error && !enabled && (
          <Surface elevation={0} style={[s.card, s.emptyCard, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
            <View style={[s.emptyIcon, { backgroundColor: WARNING_BG }]}>
              <Icon source="information-outline" size={26} color={WARNING} />
            </View>
            <Text style={[s.emptyTitle, { color: tc.text }]}>Em breve</Text>
            <Text style={[s.emptyText, { color: tc.muted }]}>
              {isAdmin
                ? "Cadastre a chave PIX e os dados bancários da igreja para que os membros possam contribuir."
                : "A igreja ainda não cadastrou as informações de contribuição no app."}
            </Text>
            {isAdmin && (
              <Button mode="contained" buttonColor={BRAND} icon="cog-outline" style={s.primaryBtn} onPress={openSettings}>
                Configurar contribuição
              </Button>
            )}
          </Surface>
        )}

        {/* ── PIX ───────────────────────────────────────────────────────── */}
        {enabled && !!pix && (
          <>
            <SectionLabel title="PIX" color={tc.muted} />
            <Surface elevation={0} style={[s.card, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
              <View style={s.accentStrip} />
              <View style={s.pixBody}>
                {!!data?.pixPayload && (
                  <View style={s.qrWrap}>
                    {/* QR sempre em fundo branco para leitura em qualquer tema */}
                    <QRCode value={data.pixPayload} size={196} color={NAVY} backgroundColor="#FFFFFF" />
                  </View>
                )}
                <Text style={[s.qrHint, { color: tc.muted }]}>
                  Abra o app do seu banco, escolha pagar com PIX e leia o QR code ou use o código copia e cola.
                </Text>

                <View style={s.pillRow}>
                  <View style={[s.pill, { backgroundColor: BRAND_LIGHT }]}>
                    <Text style={[s.pillText, { color: BRAND }]}>{PIX_KEY_TYPE_LABELS[pix.keyType] || "Chave"}</Text>
                  </View>
                </View>
                <Text style={[s.pixKey, { color: tc.text }]} selectable>
                  {formatPixKey(pix.key, pix.keyType)}
                </Text>
                {!!pix.receiverName && (
                  <Text style={[s.pixReceiver, { color: tc.muted }]}>{pix.receiverName}</Text>
                )}

                <View style={s.btnRow}>
                  <Button
                    mode="contained"
                    icon="content-copy"
                    buttonColor={BRAND}
                    style={[s.primaryBtn, { flex: 1 }]}
                    labelStyle={s.btnLabel}
                    onPress={() => copy(pix.key, "Chave PIX")}
                  >
                    Copiar chave
                  </Button>
                </View>
                {!!data?.pixPayload && (
                  <Button
                    mode="outlined"
                    icon="qrcode"
                    textColor={BRAND}
                    style={[s.outlineBtn, { borderColor: BRAND }]}
                    labelStyle={s.btnLabel}
                    onPress={() => copy(data.pixPayload, "PIX copia e cola")}
                  >
                    Copiar PIX copia e cola
                  </Button>
                )}
              </View>
            </Surface>
          </>
        )}

        {/* ── Dados bancários ───────────────────────────────────────────── */}
        {enabled && !!bank && (
          <>
            <SectionLabel title="TRANSFERÊNCIA BANCÁRIA" color={tc.muted} />
            <Surface elevation={0} style={[s.card, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
              {(() => {
                const rows = [
                  { icon: "bank-outline", label: "Banco", value: [bank.bankCode, bank.bankName].filter(Boolean).join(" · ") },
                  { icon: "office-building-outline", label: "Agência", value: bank.agency },
                  {
                    icon: "card-account-details-outline",
                    label: ACCOUNT_TYPE_LABELS[bank.accountType] || "Conta",
                    value: bank.account,
                  },
                  { icon: "account-outline", label: "Titular", value: bank.holderName },
                  { icon: "file-document-outline", label: "CPF/CNPJ", value: bank.holderDocument },
                ].filter((r) => !!r.value);
                return rows.map((r, i) => (
                  <CopyRow key={r.label} {...r} onCopy={copy} tc={tc} last={i === rows.length - 1} />
                ));
              })()}
            </Surface>
          </>
        )}

        {/* ── Outras formas ─────────────────────────────────────────────── */}
        {enabled && !!data?.otherInfo && (
          <>
            <SectionLabel title="OUTRAS FORMAS DE CONTRIBUIR" color={tc.muted} />
            <Surface elevation={0} style={[s.card, s.otherCard, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
              <View style={[s.infoIcon, { backgroundColor: SUCCESS_BG }]}>
                <Icon source="gift-outline" size={18} color={SUCCESS} />
              </View>
              <Text style={[s.otherText, { color: tc.text }]} selectable>
                {data.otherInfo}
              </Text>
            </Surface>
          </>
        )}

        {/* ── Aviso ─────────────────────────────────────────────────────── */}
        {enabled && (
          <View style={[s.noticeBox, { backgroundColor: BRAND_LIGHT }]}>
            <Icon source="shield-check-outline" size={18} color={BRAND} />
            <Text style={[s.noticeText, { color: NAVY }]}>
              O pagamento é feito no app do seu banco, direto para a conta da igreja. Confira o nome do recebedor antes de confirmar.
            </Text>
          </View>
        )}

        {/* ── Atalho admin ──────────────────────────────────────────────── */}
        {isAdmin && enabled && (
          <Button mode="text" icon="cog-outline" textColor={BRAND} style={{ marginTop: 12 }} onPress={openSettings}>
            Editar informações de contribuição
          </Button>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      <Snackbar visible={!!snack} onDismiss={() => setSnack("")} duration={1800} style={s.snack}>
        {snack}
      </Snackbar>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  container: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  loadingText: { marginTop: 12, fontSize: 13 },

  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 4,
  },

  // Hero — fundo NAVY fixo (manual: nunca trocar pelo tema)
  hero: {
    backgroundColor: NAVY,
    borderRadius: 20,
    padding: 20,
    overflow: "hidden",
  },
  blobOne: {
    position: "absolute", width: 180, height: 180, borderRadius: 999,
    top: -60, right: -40, backgroundColor: "rgba(255,255,255,0.07)",
  },
  blobTwo: {
    position: "absolute", width: 120, height: 120, borderRadius: 999,
    bottom: -50, left: -30, backgroundColor: "rgba(255,255,255,0.05)",
  },
  heroIcon: {
    width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)", marginBottom: 12,
  },
  heroTitle: { fontSize: 22, fontWeight: "900", color: "#FFFFFF", letterSpacing: -0.6 },
  heroText: { fontSize: 14, color: "rgba(255,255,255,0.85)", marginTop: 6, lineHeight: 20 },
  heroVerse: { fontSize: 12, fontStyle: "italic", color: "rgba(255,255,255,0.72)", marginTop: 10, lineHeight: 18 },

  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    ...Platform.select({
      ios: { shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 2 },
    }),
  },
  accentStrip: { height: 4, backgroundColor: BRAND },
  divider: { marginLeft: 64 },

  pixBody: { padding: 20, alignItems: "center" },
  qrWrap: {
    padding: 14, borderRadius: 18, backgroundColor: "#FFFFFF",
    borderWidth: 1, borderColor: "#E4E6F0",
  },
  qrHint: { fontSize: 12, lineHeight: 17, textAlign: "center", marginTop: 14 },
  pillRow: { flexDirection: "row", marginTop: 16 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "800" },
  pixKey: { fontSize: 16, fontWeight: "900", marginTop: 8, textAlign: "center", letterSpacing: -0.2 },
  pixReceiver: { fontSize: 12, marginTop: 4, textAlign: "center" },
  btnRow: { flexDirection: "row", alignSelf: "stretch", marginTop: 16 },
  primaryBtn: { borderRadius: 16, marginTop: 14 },
  outlineBtn: { borderRadius: 16, marginTop: 10, alignSelf: "stretch" },
  btnLabel: { fontSize: 14, fontWeight: "800" },

  infoRow: { paddingHorizontal: 16, paddingVertical: 13 },
  infoRowInner: { flexDirection: "row", alignItems: "center", gap: 14 },
  infoIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  infoValue: { fontSize: 14, fontWeight: "600", marginTop: 2 },

  otherCard: { flexDirection: "row", gap: 14, padding: 16, alignItems: "flex-start" },
  otherText: { flex: 1, fontSize: 14, lineHeight: 20 },

  noticeBox: { flexDirection: "row", gap: 10, borderRadius: 16, padding: 14, marginTop: 18, alignItems: "flex-start" },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 17, fontWeight: "600" },

  noticeCard: { padding: 16, marginTop: 18 },
  emptyCard: { padding: 24, marginTop: 18, alignItems: "center", borderRadius: 24 },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "900" },
  emptyText: { fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 6 },

  snack: { borderRadius: 16, marginBottom: 16 },
});
