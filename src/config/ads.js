// src/config/ads.js
//
// Configuração do AdMob.
// O App ID fica em app.json ("react-native-google-mobile-ads").
//
// Enquanto os blocos de anúncio reais não forem criados no AdMob,
// deixe os IDs abaixo como null: o app usa os IDs de teste do Google.
// Em builds de desenvolvimento (__DEV__) os IDs de teste são sempre usados,
// para evitar cliques inválidos na conta.

import { Platform } from "react-native";
import { TestIds } from "react-native-google-mobile-ads";

const PRODUCTION_AD_UNITS = {
  banner: {
    android: null, // ex.: "ca-app-pub-2953229202202425/XXXXXXXXXX"
    ios: null,
  },
};

export const ADS_ENABLED = true;

export function getBannerAdUnitId() {
  const realId = PRODUCTION_AD_UNITS.banner[Platform.OS];
  if (__DEV__ || !realId) return TestIds.ADAPTIVE_BANNER;
  return realId;
}
