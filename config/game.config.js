/* =========================================================================
   Gem 2048 — game configuration
   -------------------------------------------------------------------------
   The rules are locked 1:1 to the classic 2048 loop (4x4 grid, two start
   tiles, 90/10 spawn of 2/4, merge-into-one scoring, win at 2048 with a
   keep-playing option). This file only carries presentation, audio, share
   and platform settings — nothing here can change gameplay.
   ========================================================================= */

export const GAME_CONFIG = {
  id: "gem-2048",
  name: "Gem 2048",
  subtitle: "Jewel Merge",
  brand: "Pipy Games",
  brandUrl: "https://pipygames.com",
  gameUrl: "https://pipygames.com/games/gem-2048/",
  version: "1.0.0",
  saveKey: "gem-2048.save.v1",

  locale: {
    default: "en",
    supported: ["en", "zh"],
    queryParam: "lang",
    /* Language is chosen at deploy time — there is no in-game switch. */
    allowSwitch: false,
  },

  /* Gameplay constants — locked to the original, do not tune. */
  rules: {
    size: 4,
    startTiles: 2,
    probabilityOf4: 0.1,
    winValue: 2048,
  },

  audio: {
    music: 0.4,
    sfx: 0.85,
    fadeSeconds: 1,
    bgm: {
      main: "assets/audio/bgm-main.mp3",
    },
    sfxBase: "assets/audio/sfx/",
  },

  /* Pure presentation timing (mirrors the original CSS animation rhythm). */
  visuals: {
    moveMs: 100,
    popMs: 200,
    appearMs: 200,
    dprCap: 2,
  },

  tutorial: {
    enabled: true,
    stepDelayMs: 6400,
    demoDelayMs: 700,
  },

  share: {
    channels: [
      "facebook", "x", "reddit", "whatsapp", "telegram",
      "linkedin", "youtube", "tiktok", "instagram",
    ],
    cardWidth: 1080,
    cardHeight: 1350,
    hashtags: "#Gem2048 #2048 #PipyGames",
  },

  analytics: {
    enabled: true,
    debug: false,
    endpoint: "",
    flushMs: 15000,
  },
};
