// src/ads/AdBanner.jsx
// Banner adaptativo dentro de um card, seguindo o Design Manual:
// card radius 20, borda #E4E6F0, rótulo "PUBLICIDADE" 10px/800 em Muted.
// Não renderiza nada para igrejas com plano sem anúncios ou se o anúncio falhar.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";
import { useAds } from "./AdsContext";
import { AD_UNITS } from "./adsConfig";

const SURFACE = "#FFFFFF";
const BORDER = "#E4E6F0";
const MUTED = "#9198B5";

export default function AdBanner({ style }) {
  const { showAds } = useAds();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!showAds || failed) return null;

  return (
    <View style={[s.card, !loaded && s.hidden, style]}>
      {loaded && <Text style={s.label}>PUBLICIDADE</Text>}
      <View style={s.adWrap}>
        <BannerAd
          unitId={AD_UNITS.banner}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 18,
    paddingTop: 10,
    paddingBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    overflow: "hidden",
  },
  hidden: {
    // Mantém o banner montado para carregar, sem ocupar espaço visível.
    height: 0,
    marginTop: 0,
    paddingTop: 0,
    paddingBottom: 0,
    borderWidth: 0,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: MUTED,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  adWrap: {
    alignItems: "center",
  },
});
