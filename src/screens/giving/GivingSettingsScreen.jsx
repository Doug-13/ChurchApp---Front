// src/screens/giving/GivingSettingsScreen.jsx
// Configuração das informações de contribuição (somente OWNER/ADMIN).
// PUT /churches/:id/giving substitui toda a configuração.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Button,
  Divider,
  Icon,
  Surface,
  Switch,
  Text,
  TextInput,
  TouchableRipple,
  useTheme,
} from "react-native-paper";

import { useAuth } from "../../context/AuthContext";
import { PIX_KEY_TYPE_LABELS } from "./GivingScreen";

// ─── Design tokens — Design Manual ChurchApp ─────────────────────────────────
const NAVY        = "#1A2366";
const BRAND       = "#4158D0";
const BRAND_LIGHT = "#EEF0FA";
const SUCCESS     = "#2DBF8A";
const SUCCESS_BG  = "#E8F9F3";
const DANGER      = "#E84D4D";

const PIX_TYPES = ["CNPJ", "CPF", "EMAIL", "PHONE", "RANDOM"];
const PIX_PLACEHOLDERS = {
  CNPJ: "00.000.000/0000-00",
  CPF: "000.000.000-00",
  EMAIL: "contato@suaigreja.com.br",
  PHONE: "(51) 99999-9999",
  RANDOM: "Cole aqui a chave aleatória",
};
const ACCOUNT_TYPES = [
  { key: "CORRENTE", label: "Corrente" },
  { key: "POUPANCA", label: "Poupança" },
];

const EMPTY_FORM = {
  enabled: false,
  message: "",
  verse: "",
  pixKey: "",
  pixKeyType: "CNPJ",
  pixReceiverName: "",
  pixCity: "",
  bankName: "",
  bankCode: "",
  agency: "",
  account: "",
  accountType: "CORRENTE",
  holderName: "",
  holderDocument: "",
  otherInfo: "",
};

function fromApi(d) {
  if (!d || typeof d !== "object") return EMPTY_FORM;
  return {
    enabled: !!d.enabled,
    message: d.message || "",
    verse: d.verse || "",
    pixKey: d.pix?.key || "",
    pixKeyType: d.pix?.keyType || "CNPJ",
    pixReceiverName: d.pix?.receiverName || "",
    pixCity: d.pix?.city || "",
    bankName: d.bank?.bankName || "",
    bankCode: d.bank?.bankCode || "",
    agency: d.bank?.agency || "",
    account: d.bank?.account || "",
    accountType: d.bank?.accountType || "CORRENTE",
    holderName: d.bank?.holderName || "",
    holderDocument: d.bank?.holderDocument || "",
    otherInfo: d.otherInfo || "",
  };
}

function toApi(f) {
  const t = (v) => String(v || "").trim();
  const hasBank = !!(t(f.bankName) || t(f.agency) || t(f.account));
  return {
    enabled: !!f.enabled,
    message: t(f.message),
    verse: t(f.verse),
    pix: t(f.pixKey)
      ? {
          key: t(f.pixKey),
          keyType: f.pixKeyType,
          receiverName: t(f.pixReceiverName),
          city: t(f.pixCity),
        }
      : null,
    bank: hasBank
      ? {
          bankName: t(f.bankName),
          bankCode: t(f.bankCode),
          agency: t(f.agency),
          account: t(f.account),
          accountType: f.accountType,
          holderName: t(f.holderName),
          holderDocument: t(f.holderDocument),
        }
      : null,
    otherInfo: t(f.otherInfo),
  };
}

function cleanError(msg) {
  return String(msg || "").replace(/^HTTP \d+ - /, "");
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function SectionLabel({ title, color }) {
  return <Text style={[s.sectionLabel, { color }]}>{title}</Text>;
}

function Chip({ label, active, onPress, tc }) {
  return (
    <TouchableRipple
      borderless
      onPress={onPress}
      style={[
        s.chip,
        { backgroundColor: tc.bg, borderColor: tc.outline },
        active && { backgroundColor: BRAND_LIGHT, borderColor: BRAND },
      ]}
    >
      <Text style={[s.chipText, { color: tc.muted }, active && { color: BRAND }]}>{label}</Text>
    </TouchableRipple>
  );
}

function Field({ tc, style, ...props }) {
  return (
    <TextInput
      mode="outlined"
      outlineColor={tc.outline}
      activeOutlineColor={BRAND}
      outlineStyle={{ borderRadius: 14 }}
      style={[{ backgroundColor: tc.surface }, style]}
      {...props}
    />
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function GivingSettingsScreen({ navigation }) {
  const theme = useTheme();
  const { activeChurchId, apiFetchAuth } = useAuth();
  // apiFetchAuth muda de identidade a cada render do AuthProvider: guardar em ref
  // evita recarregar a tela em loop.
  const apiRef = useRef(apiFetchAuth);
  apiRef.current = apiFetchAuth;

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

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!activeChurchId) {
      setLoading(false);
      return;
    }
    let alive = true;
    apiRef.current(`/churches/${activeChurchId}/giving`, { method: "GET" })
      .then((d) => alive && setForm(fromApi(d)))
      .catch((e) => console.warn("[GivingSettingsScreen] load error:", e?.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [activeChurchId]);

  const handleSave = useCallback(async () => {
    if (!activeChurchId) return;
    const payload = toApi(form);
    if (payload.enabled && !payload.pix && !payload.bank && !payload.otherInfo) {
      Alert.alert("Faltam informações", "Informe a chave PIX, os dados bancários ou outra forma de contribuição.");
      return;
    }

    setSaving(true);
    try {
      const saved = await apiRef.current(`/churches/${activeChurchId}/giving`, {
        method: "PUT",
        body: payload,
      });
      setForm(fromApi(saved));
      Alert.alert("Salvo!", "As informações de contribuição foram atualizadas.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert("Erro ao salvar", cleanError(e?.message) || "Tente novamente.");
    } finally {
      setSaving(false);
    }
  }, [activeChurchId, form, navigation]);

  if (loading) {
    return (
      <View style={[s.root, s.center, { backgroundColor: tc.bg }]}>
        <ActivityIndicator color={BRAND} size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: tc.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* ── Banner ────────────────────────────────────────────────────── */}
        <View style={[s.infoBanner, { backgroundColor: BRAND_LIGHT, borderColor: tc.outline }]}>
          <View style={[s.infoBannerIcon, { backgroundColor: "#FFFFFF" }]}>
            <Icon source="hand-heart-outline" size={22} color={BRAND} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.infoBannerTitle}>Contribuição</Text>
            <Text style={s.infoBannerDesc}>
              Os membros veem estas informações para contribuir pelo app do próprio banco. O app não processa pagamentos.
            </Text>
          </View>
        </View>

        {/* ── Ativar ────────────────────────────────────────────────────── */}
        <Surface elevation={0} style={[s.card, { backgroundColor: tc.surface, borderColor: tc.outline, marginTop: 18 }]}>
          <View style={s.switchRow}>
            <View style={[s.rowIcon, { backgroundColor: form.enabled ? SUCCESS_BG : tc.bg }]}>
              <Icon source="eye-outline" size={20} color={form.enabled ? SUCCESS : tc.muted} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.rowTitle, { color: tc.text }]}>Exibir para os membros</Text>
              <Text style={[s.rowDesc, { color: tc.muted }]}>
                {form.enabled ? "Visível na tela Contribuir" : "Oculto: membros veem “Em breve”"}
              </Text>
            </View>
            <Switch value={form.enabled} onValueChange={set("enabled")} color={SUCCESS} />
          </View>
        </Surface>

        {/* ── Mensagem ──────────────────────────────────────────────────── */}
        <SectionLabel title="MENSAGEM" color={tc.muted} />
        <Surface elevation={0} style={[s.card, s.cardPad, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
          <Field
            tc={tc}
            label="Mensagem para os membros (opcional)"
            value={form.message}
            onChangeText={set("message")}
            multiline
            maxLength={600}
            placeholder="Ex.: Sua contribuição sustenta a obra e os projetos sociais."
          />
          <Field
            tc={tc}
            label="Versículo (opcional)"
            value={form.verse}
            onChangeText={set("verse")}
            multiline
            maxLength={300}
            placeholder="Ex.: Deus ama quem dá com alegria. 2 Coríntios 9:7"
          />
        </Surface>

        {/* ── PIX ───────────────────────────────────────────────────────── */}
        <SectionLabel title="PIX" color={tc.muted} />
        <Surface elevation={0} style={[s.card, s.cardPad, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
          <Text style={[s.fieldHint, { color: tc.muted }]}>Tipo de chave</Text>
          <View style={s.chipRow}>
            {PIX_TYPES.map((k) => (
              <Chip key={k} label={PIX_KEY_TYPE_LABELS[k]} active={form.pixKeyType === k} onPress={() => set("pixKeyType")(k)} tc={tc} />
            ))}
          </View>
          <Field
            tc={tc}
            label="Chave PIX"
            value={form.pixKey}
            onChangeText={set("pixKey")}
            placeholder={PIX_PLACEHOLDERS[form.pixKeyType]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={
              form.pixKeyType === "EMAIL"
                ? "email-address"
                : form.pixKeyType === "RANDOM"
                ? "default"
                : "phone-pad"
            }
            maxLength={77}
          />
          <Field
            tc={tc}
            label="Nome do recebedor"
            value={form.pixReceiverName}
            onChangeText={set("pixReceiverName")}
            placeholder="Como aparece no banco. Padrão: nome da igreja"
            maxLength={120}
          />
          <Field
            tc={tc}
            label="Cidade do recebedor"
            value={form.pixCity}
            onChangeText={set("pixCity")}
            placeholder="Padrão: cidade da igreja"
            maxLength={60}
          />
          <Text style={[s.fieldHint, { color: tc.muted, marginTop: 4 }]}>
            O QR code e o código copia e cola são gerados a partir destes dados.
          </Text>
        </Surface>

        {/* ── Dados bancários ───────────────────────────────────────────── */}
        <SectionLabel title="DADOS BANCÁRIOS" color={tc.muted} />
        <Surface elevation={0} style={[s.card, s.cardPad, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
          <View style={s.inlineRow}>
            <Field tc={tc} style={{ flex: 3 }} label="Banco" value={form.bankName} onChangeText={set("bankName")} placeholder="Ex.: Banco do Brasil" maxLength={80} />
            <Field tc={tc} style={{ flex: 1.4 }} label="Código" value={form.bankCode} onChangeText={set("bankCode")} placeholder="001" keyboardType="number-pad" maxLength={10} />
          </View>
          <View style={s.inlineRow}>
            <Field tc={tc} style={{ flex: 1 }} label="Agência" value={form.agency} onChangeText={set("agency")} keyboardType="numbers-and-punctuation" maxLength={20} />
            <Field tc={tc} style={{ flex: 1.4 }} label="Conta" value={form.account} onChangeText={set("account")} keyboardType="numbers-and-punctuation" maxLength={30} />
          </View>
          <View style={s.chipRow}>
            {ACCOUNT_TYPES.map((a) => (
              <Chip key={a.key} label={a.label} active={form.accountType === a.key} onPress={() => set("accountType")(a.key)} tc={tc} />
            ))}
          </View>
          <Field tc={tc} label="Titular" value={form.holderName} onChangeText={set("holderName")} maxLength={120} />
          <Field tc={tc} label="CPF/CNPJ do titular" value={form.holderDocument} onChangeText={set("holderDocument")} keyboardType="numbers-and-punctuation" maxLength={30} />
        </Surface>

        {/* ── Outras formas ─────────────────────────────────────────────── */}
        <SectionLabel title="OUTRAS FORMAS (OPCIONAL)" color={tc.muted} />
        <Surface elevation={0} style={[s.card, s.cardPad, { backgroundColor: tc.surface, borderColor: tc.outline }]}>
          <Field
            tc={tc}
            label="Outras informações"
            value={form.otherInfo}
            onChangeText={set("otherInfo")}
            multiline
            maxLength={1000}
            placeholder="Ex.: Envelopes disponíveis na recepção durante os cultos."
          />
        </Surface>

        <Button
          mode="contained"
          buttonColor={BRAND}
          style={s.saveBtn}
          contentStyle={{ height: 52 }}
          labelStyle={s.saveLabel}
          loading={saving}
          disabled={saving}
          onPress={handleSave}
        >
          {saving ? "Salvando…" : "Salvar"}
        </Button>

        {(!!form.pixKey || !!form.account) && (
          <>
            <Divider style={{ backgroundColor: tc.outline, marginTop: 18 }} />
            <Button
              mode="text"
              textColor={DANGER}
              icon="trash-can-outline"
              style={{ marginTop: 8 }}
              onPress={() =>
                Alert.alert("Limpar dados?", "Os campos serão esvaziados. Toque em Salvar para confirmar.", [
                  { text: "Cancelar", style: "cancel" },
                  { text: "Limpar", style: "destructive", onPress: () => setForm(EMPTY_FORM) },
                ])
              }
            >
              Limpar todos os campos
            </Button>
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  container: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },

  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 4,
  },

  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    ...Platform.select({
      ios: { shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 2 },
    }),
  },
  cardPad: { padding: 16, gap: 12 },

  infoBanner: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 16, borderWidth: 1, padding: 16 },
  infoBannerIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  infoBannerTitle: { fontSize: 13, fontWeight: "900", color: NAVY, marginBottom: 3 },
  infoBannerDesc: { fontSize: 12, color: "#5B6386", lineHeight: 17 },

  switchRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontSize: 14, fontWeight: "900", letterSpacing: -0.2 },
  rowDesc: { fontSize: 12, marginTop: 2 },

  fieldHint: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: "800" },
  inlineRow: { flexDirection: "row", gap: 10 },

  saveBtn: { borderRadius: 16, marginTop: 22 },
  saveLabel: { fontSize: 15, fontWeight: "800" },
});
