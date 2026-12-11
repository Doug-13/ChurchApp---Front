// src/ads/AdsContext.jsx
// Decide se o app pode mostrar anúncios:
//  1. a igreja ativa não tem o plano sem anúncios (vem do backend em me.ads);
//  2. o usuário passou pelo consentimento (UMP / LGPD / GDPR).
// Igrejas sem anúncios nem inicializam o SDK do AdMob.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import mobileAds, { AdsConsent, MaxAdContentRating } from "react-native-google-mobile-ads";
import { useAuth } from "../context/AuthContext";

const AdsContext = createContext({
  showAds: false,
  adFree: false,
  privacyOptionsRequired: false,
  openPrivacyOptions: async () => {},
});

export function AdsProvider({ children }) {
  const { me } = useAuth();
  const [sdkReady, setSdkReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);

  // Enquanto o perfil não carregou, não mostra nada.
  const adFree = me?.ads ? me.ads.showAds === false : true;

  useEffect(() => {
    if (adFree || sdkReady) return;
    let cancelled = false;

    (async () => {
      try {
        const info = await AdsConsent.gatherConsent();
        if (cancelled) return;
        setPrivacyOptionsRequired(info?.privacyOptionsRequirementStatus === "REQUIRED");
        if (!info?.canRequestAds) return;

        await mobileAds().setRequestConfiguration({
          // App de igreja: só anúncios com classificação livre.
          maxAdContentRating: MaxAdContentRating.G,
          tagForUnderAgeOfConsent: false,
        });
        await mobileAds().initialize();
        if (!cancelled) setSdkReady(true);
      } catch (e) {
        if (__DEV__) console.warn("[Ads] falha ao iniciar", e?.message);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [adFree, sdkReady]);

  const openPrivacyOptions = useCallback(async () => {
    try {
      await AdsConsent.showPrivacyOptionsForm();
    } catch (e) {
      if (__DEV__) console.warn("[Ads] privacy options", e?.message);
    }
  }, []);

  const value = useMemo(
    () => ({
      showAds: !adFree && sdkReady,
      adFree,
      privacyOptionsRequired,
      openPrivacyOptions,
    }),
    [adFree, sdkReady, privacyOptionsRequired, openPrivacyOptions],
  );

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}

export function useAds() {
  return useContext(AdsContext);
}
