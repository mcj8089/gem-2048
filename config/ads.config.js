/* =========================================================================
   Advertising slots
   -------------------------------------------------------------------------
   The SDK is wired but switched off until an ad account is connected.
   Fill a placement `id`, set `enabled` and the provider, and the existing
   calls in the UI start monetising without touching game code.

   providers: "none" | "mock" | "site-bridge" | "custom"
   The site bridge posts to the pipygames.com parent page when the game
   runs inside a portal iframe; mock exists only for local QA (`?ads=1`).
   ========================================================================= */

export const ADS_CONFIG = {
  enabled: false,
  provider: "none",
  testMode: true,
  debug: false,
  session: {
    maxImpressions: 8,
    minGapMs: 45000,
    startDelayMs: 30000,
  },
  channels: {
    siteBridge: true,
    adsense: false,
    custom: false,
  },
  placements: {
    menuBanner: {
      id: "",
      format: "banner",
      enabled: false,
      everyNLevels: 1,
      cooldownMs: 0,
      weight: 10,
    },
    gameOver: {
      id: "",
      format: "interstitial",
      enabled: true,
      everyNGames: 3,
      cooldownMs: 60000,
      weight: 20,
    },
    newGame: {
      id: "",
      format: "interstitial",
      enabled: false,
      everyNGames: 2,
      cooldownMs: 45000,
      weight: 10,
    },
    continueBoost: {
      id: "",
      format: "rewarded",
      enabled: false,
      everyNGames: 1,
      cooldownMs: 0,
      weight: 30,
    },
  },
  providerConfig: {
    siteBridge: {
      requestEvent: "PIPY_AD_REQUEST",
      resultEvent: "PIPY_AD_RESULT",
      fillTimeoutMs: 9000,
    },
    custom: {
      scriptUrl: "",
      adapterGlobal: "Gem2048AdAdapter",
    },
  },
};
