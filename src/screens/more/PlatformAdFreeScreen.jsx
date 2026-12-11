// src/screens/more/PlatformAdFreeScreen.jsx
// Painel da plataforma (só PLATFORM_ADMIN_EMAILS no backend):
// libera ou remove o plano sem anúncios de uma igreja após pagamento manual (Pix/boleto).
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from "react-native";
import { Button, Icon, Surface, Text, TextInput } from "react-native-paper";
import { apiFetch } from "../../config/api";

// ─── Design tokens — Design Manual ChurchApp ──────────────────────────────────
const NAVY = "#1A2366";
const BRAND = "#4158D0";
const BRAND_LIGHT = "#EEF0FA";
const BG = "#F5F6FA";
const SURFACE = "#FFFFFF";
const BORDER = "#E4E6F0";
const MUTED = "#9198B5";
const SUCCESS = "#2DBF8A";
const SUCCESS_BG = "#E8F9F3";
const DANGER = "#E84D4D";

function addMonths(months) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

function formatDate(iso) {
  if (!iso) return "sem prazo";
  try {
    return new Date(iso).toLocaleDateString("pt-BR");
  } catch {
    return String(iso).slice(0, 10);
  }
}

function ChurchRow({ item, busy, onSet }) {
  const active = !!item.adFreeActive;
  return (
    <Surface elevation={0} style={s.card}>
      <View style={s.rowTop}>
        <View style={s.iconWrap}>
          <Icon source="church" size={20} color={BRAND} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={1}>{item.name}</Text>
          {!!(item.city || item.state) && (
            <Text style={s.meta}>{[item.city, item.state].filter(Boolean).join(" • ")}</Text>
          )}
        </View>
        <View style={[s.pill, active ? s.pillOn : s.pillOff]}>
          <Text style={[s.pillText, { color: active ? SUCCESS : MUTED }]}>
            {active ? "SEM ANÚNCIOS" : "COM ANÚNCIOS"}
          </Text>
        </View>
      </View>

      {active && (
        <Text style={s.meta}>
          Válido até: {formatDate(item.adFreeUntil)}
          {item.adFreeNote ? ` • ${item.adFreeNote}` : ""}
        </Text>
      )}

      <View style={s.actions}>
        <Button
          mode="contained"
          compact
          disabled={busy}
          buttonColor={BRAND}
          style={s.btn}
          labelStyle={s.btnLabel}
          onPress={() => onSet(item, { adFree: true, until: addMonths(12), note: "Pix/boleto — 12 meses" })}
        >
          12 meses
        </Button>
        <Button
          mode="outlined"
          compact
          disabled={busy}
          textColor={BRAND}
          style={s.btn}
          labelStyle={s.btnLabel}
          onPress={() => onSet(item, { adFree: true, until: null, note: "Sem prazo" })}
        >
          Sem prazo
        </Button>
        {active && (
          <Button
            mode="text"
            compact
            disabled={busy}
            textColor={DANGER}
            labelStyle={s.btnLabel}
            onPress={() => onSet(item, { adFree: false })}
          >
            Remover
          </Button>
        )}
      </View>
    </Surface>
  );
}

export default function PlatformAdFreeScreen() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (query) => {
    setLoading(true);
    try {
      const data = await apiFetch(
        `/platform/churches?q=${encodeURIComponent(query || "")}`,
        { authRequired: true },
      );
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert("Erro", String(e?.message || "Não foi possível carregar as igrejas."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 350);
    return () => clearTimeout(t);
  }, [q, load]);

  const onSet = useCallback(async (church, body) => {
    setBusyId(church.id);
    try {
      const updated = await apiFetch(`/platform/churches/${church.id}/ad-free`, {
        method: "PATCH",
        body,
        authRequired: true,
      });
      setItems((prev) => prev.map((c) => (c.id === church.id ? { ...c, ...updated } : c)));
    } catch (e) {
      Alert.alert("Erro", String(e?.message || "Não foi possível atualizar."));
    } finally {
      setBusyId(null);
    }
  }, []);

  return (
    <View style={s.root}>
      <FlatList
        data={items}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          <View>
            <Text style={s.screenTitle}>Plano sem anúncios</Text>
            <Text style={s.screenDesc}>
              Libere após confirmar o pagamento. Todos os membros da igreja deixam de ver anúncios.
            </Text>
            <TextInput
              mode="outlined"
              placeholder="Buscar igreja pelo nome"
              value={q}
              onChangeText={setQ}
              left={<TextInput.Icon icon="magnify" />}
              outlineStyle={{ borderRadius: 14, borderColor: BORDER }}
              style={s.input}
            />
            {loading && <ActivityIndicator color={BRAND} style={{ marginTop: 16 }} />}
          </View>
        }
        renderItem={({ item }) => (
          <ChurchRow item={item} busy={busyId === item.id} onSet={onSet} />
        )}
        ListEmptyComponent={
          !loading ? <Text style={[s.meta, { textAlign: "center", marginTop: 24 }]}>Nenhuma igreja encontrada.</Text> : null
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  screenTitle: { fontSize: 24, fontWeight: "900", color: NAVY, marginTop: 18, letterSpacing: -0.4 },
  screenDesc: { fontSize: 12, color: MUTED, marginTop: 4, marginBottom: 12, lineHeight: 17 },
  input: { backgroundColor: SURFACE, marginBottom: 4 },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    gap: 10,
  },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: BRAND_LIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 14, fontWeight: "900", color: NAVY },
  meta: { fontSize: 12, color: MUTED },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillOn: { backgroundColor: SUCCESS_BG },
  pillOff: { backgroundColor: "#F0F1F5" },
  pillText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  btn: { borderRadius: 999 },
  btnLabel: { fontSize: 12, fontWeight: "800" },
});
