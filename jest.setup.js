/* eslint-env jest */
// Mocks de módulos nativos para rodar os testes no Node.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-reanimated', () => {
  try {
    return require('react-native-reanimated/mock');
  } catch {
    return {};
  }
});

jest.mock('react-native-worklets', () => ({}), { virtual: true });

const mockAuthInstance = {
  currentUser: null,
  onAuthStateChanged: jest.fn(() => jest.fn()),
  signOut: jest.fn(),
};

jest.mock('@react-native-firebase/app', () => ({
  getApp: jest.fn(() => ({})),
  __esModule: true,
  default: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/auth', () => {
  const auth = jest.fn(() => mockAuthInstance);
  return {
    __esModule: true,
    default: auth,
    getAuth: jest.fn(() => mockAuthInstance),
    onAuthStateChanged: jest.fn((_a, cb) => {
      cb?.(null);
      return jest.fn();
    }),
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
    signOut: jest.fn(),
    getIdToken: jest.fn(async () => 'token'),
    updateProfile: jest.fn(),
  };
});

jest.mock('@react-native-firebase/messaging', () => {
  const m = {
    requestPermission: jest.fn(async () => 1),
    getToken: jest.fn(async () => 'push-token'),
    onMessage: jest.fn(() => jest.fn()),
    onTokenRefresh: jest.fn(() => jest.fn()),
    onNotificationOpenedApp: jest.fn(() => jest.fn()),
    getInitialNotification: jest.fn(async () => null),
    setBackgroundMessageHandler: jest.fn(),
    registerDeviceForRemoteMessages: jest.fn(),
  };
  return {
    __esModule: true,
    default: jest.fn(() => m),
    getMessaging: jest.fn(() => m),
    ...Object.fromEntries(Object.keys(m).map((k) => [k, jest.fn((_x, ...a) => m[k](...a))])),
    AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0 },
  };
});

jest.mock('@react-native-firebase/storage', () => ({
  __esModule: true,
  default: jest.fn(() => ({})),
}));

jest.mock('react-native-image-crop-picker', () => ({
  openPicker: jest.fn(),
  openCamera: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));

jest.mock('react-native-linear-gradient', () => 'LinearGradient');

jest.mock('react-native-google-mobile-ads', () => {
  const React = require('react');
  const instance = {
    initialize: jest.fn(async () => []),
    setRequestConfiguration: jest.fn(async () => {}),
  };
  const mobileAds = jest.fn(() => instance);
  return {
    __esModule: true,
    default: mobileAds,
    mobileAds,
    BannerAd: (props) => React.createElement('BannerAd', props),
    BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
    TestIds: { ADAPTIVE_BANNER: 'test-adaptive-banner' },
    MaxAdContentRating: { G: 'G', PG: 'PG', T: 'T', MA: 'MA' },
    AdsConsent: {
      gatherConsent: jest.fn(async () => ({
        canRequestAds: true,
        privacyOptionsRequirementStatus: 'NOT_REQUIRED',
      })),
      showPrivacyOptionsForm: jest.fn(async () => ({})),
    },
  };
});
