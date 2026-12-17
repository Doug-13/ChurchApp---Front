// src/components/ads/AdBanner.jsx
//
// Banner adaptativo ancorado do AdMob, no padrão visual do manual:
// superfície branca, divisor de 1px no topo e respiro vertical de 4px.
// Se o anúncio não carregar, o espaço é recolhido para não deixar buraco na tela.

import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";

import { ADS_ENABLED, getBannerAdUnitId } from "../../config/ads";
import { TOKENS } from "../../../theme/tokens";

export default function AdBanner({ style }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  if (!ADS_ENABLED || failed) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
        },
        style,
      ]}
    >
      <BannerAd
        unitId={getBannerAdUnitId()}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={(error) => {
          if (__DEV__) console.warn("[AdBanner] falha ao carregar:", error);
          setFailed(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderTopWidth: TOKENS.border.width,
    paddingVertical: 4,
  },
});
