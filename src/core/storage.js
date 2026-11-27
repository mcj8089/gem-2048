/* =========================================================================
   Save store
   -------------------------------------------------------------------------
   Two layers of persistence:
   - `state`   → the exact classic-2048 gameState record (grid cells,
                 score, over, won, keepPlaying) so a reload resumes the
                 same board, byte-for-byte in spirit with the original.
   - `data`    → profile info: best score, settings, nickname, whether the
                 tutorial was seen. Defensive against private browsing.
   ========================================================================= */

import { GAME_CONFIG } from "../../config/game.config.js";

const DEFAULT_SAVE = {
  version: 1,
  bestScore: 0,
  settings: { music: true, sfx: true, reducedMotion: false },
  nickname: "",
  tutorialDone: false,
  played: 0,
  wins: 0,
  shares: 0,
  milestones: {},
  createdAt: 0,
  updatedAt: 0,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export class SaveStore {
  constructor() {
    this.key = GAME_CONFIG.saveKey;
    this.available = true;
    this.data = clone(DEFAULT_SAVE);
    this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.key);
      if (!raw) {
        this.data.createdAt = Date.now();
        return;
      }
      const parsed = JSON.parse(raw);
      this.data = Object.assign(clone(DEFAULT_SAVE), parsed);
      this.data.settings = Object.assign(clone(DEFAULT_SAVE.settings), parsed.settings || {});
      this.data.bestScore = Math.max(0, Number(this.data.bestScore) || 0);
    } catch (err) {
      this.available = false;
    }
  }

  save() {
    this.data.updatedAt = Date.now();
    try {
      window.localStorage.setItem(this.key, JSON.stringify(this.data));
      this.available = true;
    } catch (err) {
      this.available = false;
    }
    return this.available;
  }

  patch(patch) {
    Object.assign(this.data, patch || {});
    return this.save();
  }

  patchSettings(patch) {
    this.data.settings = Object.assign({}, this.data.settings, patch || {});
    return this.save();
  }

  get settings() {
    return this.data.settings;
  }

  get bestScore() {
    return this.data.bestScore || 0;
  }

  recordScore(score) {
    if (score > this.data.bestScore) {
      this.data.bestScore = score;
      return this.save();
    }
    return false;
  }

  noteMilestone(value) {
    const key = String(value);
    const first = !this.data.milestones[key];
    if (first) {
      this.data.milestones[key] = Date.now();
      this.save();
    }
    return first;
  }

  registerPlay() {
    this.data.played += 1;
    this.save();
  }

  registerWin() {
    this.data.wins += 1;
    this.save();
  }

  registerShare() {
    this.data.shares += 1;
    this.save();
  }

  setTutorialDone() {
    this.data.tutorialDone = true;
    return this.save();
  }

  /* ---- classic gameState (same semantics as the original game) --------- */

  getState() {
    try {
      const raw = window.localStorage.getItem(this.key + ".state");
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  setState(state) {
    try {
      window.localStorage.setItem(this.key + ".state", JSON.stringify(state));
    } catch (err) { /* storage is optional */ }
  }

  clearState() {
    try {
      window.localStorage.removeItem(this.key + ".state");
    } catch (err) { /* ignore */ }
  }

  resetProfile() {
    const settings = this.data.settings;
    const nickname = this.data.nickname;
    this.data = clone(DEFAULT_SAVE);
    this.data.settings = settings;
    this.data.nickname = nickname;
    this.data.createdAt = Date.now();
    this.clearState();
    return this.save();
  }
}
