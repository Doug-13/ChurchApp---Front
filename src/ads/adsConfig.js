// src/ads/adsConfig.js
// IDs do AdMob. Em desenvolvimento usa sempre os IDs de teste do Google
// (clicar em anúncio real durante testes pode suspender a conta do AdMob).
import { Platform } from "react-native";
import { TestIds } from "react-native-google-mobile-ads";

// ⚠️ Troque pelos IDs reais criados no painel do AdMob antes de publicar.
// O App ID (ca-app-pub-...~...) fica em app.json → "react-native-google-mobile-ads".
const PROD_UNITS = {
  banner: Platform.select({
    android: "ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy",
    ios: "ca-app-pub-xxxxxxxxxxxxxxxx/zzzzzzzzzz",
  }),
};

const hasRealIds = !String(PROD_UNITS.banner || "").includes("xxxx");

export const AD_UNITS = {
  banner: __DEV__ || !hasRealIds ? TestIds.ADAPTIVE_BANNER : PROD_UNITS.banner,
};
