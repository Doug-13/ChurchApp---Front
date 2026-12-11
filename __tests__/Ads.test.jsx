/* eslint-env jest */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { PaperProvider } from 'react-native-paper';
import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

let mockMe = null;
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ me: mockMe }),
}));

import { AdsProvider, useAds } from '../src/ads/AdsContext';
import AdBanner from '../src/ads/AdBanner';

async function render(me) {
  mockMe = me;
  let tree;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <PaperProvider>
        <AdsProvider>
          <AdBanner />
        </AdsProvider>
      </PaperProvider>,
    );
  });
  return tree;
}

const banners = (tree) => tree.root.findAll((n) => n.type === 'BannerAd');

describe('Anúncios', () => {
  beforeEach(() => jest.clearAllMocks());

  it('igreja sem plano: pede consentimento, inicia o SDK e mostra o banner', async () => {
    const tree = await render({ ads: { showAds: true } });
    expect(AdsConsent.gatherConsent).toHaveBeenCalled();
    expect(mobileAds().setRequestConfiguration).toHaveBeenCalledWith(
      expect.objectContaining({ maxAdContentRating: 'G' }),
    );
    expect(mobileAds().initialize).toHaveBeenCalled();
    expect(banners(tree)).toHaveLength(1);
    expect(banners(tree)[0].props.unitId).toBe('test-adaptive-banner');
  });

  it('igreja com plano sem anúncios: não inicia o SDK nem mostra banner', async () => {
    const tree = await render({ ads: { showAds: false, adFree: true } });
    expect(AdsConsent.gatherConsent).not.toHaveBeenCalled();
    expect(mobileAds().initialize).not.toHaveBeenCalled();
    expect(banners(tree)).toHaveLength(0);
  });

  it('perfil ainda carregando: não mostra banner', async () => {
    const tree = await render(null);
    expect(AdsConsent.gatherConsent).not.toHaveBeenCalled();
    expect(banners(tree)).toHaveLength(0);
  });

  it('sem consentimento: não inicia o SDK', async () => {
    AdsConsent.gatherConsent.mockResolvedValueOnce({
      canRequestAds: false,
      privacyOptionsRequirementStatus: 'REQUIRED',
    });
    let ctx;
    function Probe() {
      ctx = useAds();
      return null;
    }
    mockMe = { ads: { showAds: true } };
    await ReactTestRenderer.act(async () => {
      ReactTestRenderer.create(
        <AdsProvider>
          <Probe />
        </AdsProvider>,
      );
    });
    expect(mobileAds().initialize).not.toHaveBeenCalled();
    expect(ctx.showAds).toBe(false);
    expect(ctx.privacyOptionsRequired).toBe(true);
  });

  it('banner some se o anúncio falhar', async () => {
    const tree = await render({ ads: { showAds: true } });
    await ReactTestRenderer.act(async () => {
      banners(tree)[0].props.onAdFailedToLoad(new Error('no fill'));
    });
    expect(banners(tree)).toHaveLength(0);
  });
});
