/* =========================================================================
   UI controller
   -------------------------------------------------------------------------
   Owns the long-lived screens (loader, menu, game), the HUD, the win/lose
   overlay, settings, toasts and wires the locked classic game loop to
   presentation hooks (sounds, gem bursts, milestone toasts).
   ========================================================================= */

import { SDK } from "../sdk/sdk.js";
import { PLATES, assetUrl, preloadImages } from "../core/assets.js";
import { GAME_CONFIG } from "../../config/game.config.js";
import { LEVELS } from "../../config/levels.js";
import { GameManager } from "../game/game-manager.js";
import { InputManager } from "../game/input.js";
import { StorageManager } from "../game/save-manager.js";
import { Renderer } from "../art/renderer.js";
import { EffectsLayer } from "../art/effects.js";
import { uiIcon } from "./icons.js";
import { SharePanel } from "./share.js";
import { Tutorial } from "./tutorial.js";

const $ = (sel, root) => (root || document).querySelector(sel);

export class UI {
  constructor() {
    this.sdk = SDK.init();
    this.renderer = new Renderer();
    this.storageManager = new StorageManager(this.sdk.save);
    this.fx = new EffectsLayer($("#fx"), $("#boardHost"));
    this.tutorial = new Tutorial({
      sdk: this.sdk,
      root: $("#tutorial"),
      board: $("#boardHost"),
    });
    this.share = new SharePanel({
      sdk: this.sdk,
      root: $("#sharePanel"),
      toast: (msg) => this.toast(msg),
    });
    this.game = null;
    this.loaderMinMs = 1400;
  }

  /* ------------------------------------------------------------------ boot */
  async boot() {
    const sdk = this.sdk;
    document.documentElement.classList.toggle("reduce-motion", !!sdk.save.settings.reducedMotion);

    this.buildMenu();
    this.bindShell();

    // Domain guard first — no point loading art for a redirecting page.
    if (!sdk.guard.allowed) {
      this.showDomainNotice();
      return;
    }

    await this.runLoader();

    this.applyStaticTexts();

    $("#shell").hidden = false;
    $("#loader").classList.add("is-done");
    setTimeout(() => $("#loader").remove(), 700);

    sdk.audio.playMusic("main");

    this.startGame({ fresh: false });
    sdk.track("screen_menu");
  }

  /* ---------------------------------------------------------------- loader */
  async runLoader() {
    const loader = $("#loader");
    const pct = $("#loaderPct");
    const bar = $("#loaderFill");
    const status = $("#loaderStatus");
    const t0 = performance.now();

    const paths = [PLATES.hero, PLATES.table, PLATES.logo, PLATES.icon];
    let done = 0;

    const progress = (p) => {
      const clamped = Math.max(0, Math.min(1, p));
      const text = Math.round(clamped * 100) + "%";
      if (pct) pct.textContent = text;
      if (bar) bar.style.transform = "scaleX(" + clamped + ")";
    };
    progress(0.04);

    const audioReady = this.sdk.audio.unlock().catch(() => {});
    const imagesReady = preloadImages(paths, (d, total) => {
      done = d;
      progress(0.05 + 0.85 * (d / Math.max(1, total)));
    });

    status.textContent = this.sdk.t("loader.line1");

    const skip = $("#loaderSkip");
    let skipped = false;
    const skipLoader = () => {
      skipped = true;
      if (skip) skip.hidden = true;
      loader.classList.add("is-fast");
    };
    if (skip) {
      skip.textContent = this.sdk.t("loader.skip");
      skip.addEventListener("click", skipLoader);
    }

    await Promise.all([audioReady, imagesReady]);
    progress(1);

    // Keep the gem polish animation on screen for a beat so it reads.
    const wait = Math.max(0, this.loaderMinMs - (performance.now() - t0));
    await new Promise((r) => setTimeout(r, skipped ? Math.min(250, wait) : wait));
  }

  showDomainNotice() {
    const screen = $("#domainScreen");
    screen.hidden = false;
    $("#domainTitle").textContent = this.sdk.t("domain.title");
    $("#domainBody").textContent = this.sdk.t("domain.body");
    $("#domainEnter").textContent = this.sdk.t("app.enter");
    $("#shell").hidden = true;
    const loader = $("#loader");
    if (loader) loader.remove();
    const count = $("#domainCount");
    this.sdk.guard.startRedirect((left, total) => {
      if (count) {
        count.textContent = left > 0
          ? this.sdk.t("domain.count", { s: left })
          : this.sdk.t("app.enter");
      }
    });
    this.sdk.track("domain_block", { host: location.hostname });
  }

  /* ------------------------------------------------------- static texts */
  applyStaticTexts() {
    const t = (k) => this.sdk.t(k);
    const set = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t(key);
    };
    set("hudScoreLabel", "hud.score");
    set("hudBestLabel", "hud.best");
    set("hudGoalLabel", "hud.goal");
    set("btnNew", "menu.newgame");
    set("gameFoot", "howto.p1");
    const tip = $("#loaderTip");
    if (tip) tip.textContent = t("loader.tip");
    const skip = $("#loaderSkip");
    if (skip) skip.textContent = t("loader.skip");

    const icons = [
      ["btnShareTop", "share"],
      ["btnSettings", "gear"],
      ["btnBack", "back"],
    ];
    icons.forEach(([id, icon]) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = uiIcon(icon);
    });
    const aria = [
      ["btnMusic", "aria.music"],
      ["btnSound", "aria.sound"],
      ["btnShareTop", "aria.share"],
      ["btnSettings", "aria.settings"],
      ["btnBack", "aria.back"],
    ];
    aria.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("aria-label", t(key));
    });
  }

  /* ------------------------------------------------------------------ menu */
  buildMenu() {
    const menu = $("#screenMenu");
    menu.innerHTML = [
      '<div class="screen-art" id="menuArt" aria-hidden="true"></div>',
      '<div class="screen-wash" aria-hidden="true"></div>',
      '<div class="menu">',
      '  <header class="menu-head">',
      '    <img class="menu-logo" id="menuLogo" alt="Gem 2048">',
      '    <p class="menu-sub"><span></span><b>' + this.sdk.t("app.subtitle") + "</b><span></span></p>",
      '    <h2 class="menu-tagline">' + this.sdk.t("app.tagline") + "</h2>",
      "  </header>",
      '  <div class="menu-stats">',
      '    <div class="menu-stat"><span>' + this.sdk.t("menu.best") + "</span><strong id=\"menuBest\">0</strong></div>",
      '    <div class="menu-stat"><span>' + this.sdk.t("menu.games") + "</span><strong id=\"menuPlayed\">0</strong></div>",
      "  </div>",
      '  <div class="menu-cta">',
      '    <button type="button" class="btn btn--hero" id="btnPlay"><span class="btn-icon">' + uiIcon("play") + "</span><span>" + this.sdk.t("menu.play") + "</span></button>",
      '    <div class="menu-subactions">',
      '      <button type="button" class="btn btn--ghost" id="btnHow"><span>' + this.sdk.t("menu.howto") + "</span></button>",
      '      <button type="button" class="btn btn--ghost" id="btnShareMenu"><span>' + uiIcon("share") + "</span><span>" + this.sdk.t("menu.share") + "</span></button>",
      "    </div>",
      "  </div>",
      '  <p class="menu-footnote">' + this.sdk.t("app.footer") + " pipygames.com · " + this.sdk.t("app.disclaimer") + "</p>",
      "</div>",
    ].join("");

    const logo = $("#menuLogo");
    if (logo) {
      logo.src = assetUrl(PLATES.logo);
      logo.addEventListener("load", () => logo.classList.add("is-in"), { once: true });
    }
    this.refreshMenuStats();
  }

  refreshMenuStats() {
    const best = $("#menuBest");
    const played = $("#menuPlayed");
    if (best) best.textContent = this.sdk.num(this.sdk.save.bestScore);
    if (played) played.textContent = this.sdk.num(this.sdk.save.data.played || 0);
  }

  /* ----------------------------------------------------------------- shell */
  bindShell() {
    const sdk = this.sdk;

    $("#btnHow").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.openHowto();
    });
    $("#btnShareMenu").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.share.open({ kind: "menu", score: sdk.save.bestScore });
    });
    $("#btnPlay").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.showScreen("game");
      this.startGame({ fresh: true });
      sdk.ads.noteLevel && sdk.ads.noteLevel(1);
      sdk.ads.show("newGame").catch(() => {});
    });

    // Topbar
    const musicBtn = $("#btnMusic");
    const soundBtn = $("#btnSound");
    const syncAudioButtons = () => {
      musicBtn.classList.toggle("is-off", !sdk.save.settings.music);
      soundBtn.classList.toggle("is-off", !sdk.save.settings.sfx);
      musicBtn.innerHTML = uiIcon(sdk.save.settings.music ? "music" : "mute");
      soundBtn.innerHTML = uiIcon(sdk.save.settings.sfx ? "sound" : "mute");
    };
    syncAudioButtons();
    musicBtn.addEventListener("click", () => {
      const on = sdk.setAudioSettings({ music: !sdk.save.settings.music }).music;
      sdk.audio.playSfx("click");
      syncAudioButtons();
      sdk.track("toggle_music", { on: on });
    });
    soundBtn.addEventListener("click", () => {
      const on = sdk.setAudioSettings({ sfx: !sdk.save.settings.sfx }).sfx;
      if (on) sdk.audio.playSfx("click");
      syncAudioButtons();
      sdk.track("toggle_sfx", { on: on });
    });
    $("#btnShareTop").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.share.open({ kind: "score", score: this.game ? this.game.score : sdk.save.bestScore });
    });
    $("#btnSettings").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.openSettings();
    });
    $("#btnBack").addEventListener("click", () => {
      sdk.audio.playSfx("click");
      this.showScreen("menu");
      this.refreshMenuStats();
    });

    // Pause music when the tab hides.
    document.addEventListener("visibilitychange", () => {
      sdk.audio.setHidden(document.hidden);
    });

    this.buildModals();
  }

  showScreen(name) {
    $("#screenMenu").hidden = name !== "menu";
    $("#screenGame").hidden = name !== "game";
    $("#btnBack").hidden = name !== "game";
    $("#topTitle").textContent = name === "game" ? "GEM 2048" : this.sdk.t("app.brand");
    if (name === "game") requestAnimationFrame(() => this.fx.resize());
  }

  /* ------------------------------------------------------------------ game */
  startGame(options) {
    const sdk = this.sdk;
    const fresh = options && options.fresh;

    if (!this.game) {
      /* The manager is created exactly once, like the original main.js.
         The factory constructors hand back the long-lived UI-owned
         renderer and storage so restarts never stack listeners. */
      const ui = this;
      function ActuatorFactory() { return ui.renderer; }
      function StorageFactory() { return ui.storageManager; }
      this.game = new GameManager(GAME_CONFIG.rules.size, InputManager, ActuatorFactory, StorageFactory);
      this.bindGameHooks();
    }

    if (fresh) {
      // Explicit new game wipes the saved board, matching the original.
      this.sdk.save.clearState();
      this.renderer.reset();
      this.game.restart();
      this.sdk.save.registerPlay();
      this.sdk.track("game_start", { fresh: true });
      this.maybeShowTutorial();
    } else {
      // setup() reloads the saved board (or deals a fresh one).
      this.game.setup();
    }

    this.hideGameMessage();
  }

  bindGameHooks() {
    const sdk = this.sdk;
    const g = this.game;

    g.onSpawn = (tile) => {
      sdk.audio.playSfx("spawn", { volume: 0.5, throttle: 180 });
    };

    g.onMove = (direction, moved) => {
      if (!moved) {
        sdk.audio.playSfx("blocked", { volume: 0.4, throttle: 220 });
        this.boardNudge(direction);
        return;
      }
      sdk.audio.playSfx("move", { volume: 0.65, throttle: 90 });
      this.tutorial.notifyMove();
    };

    g.onMerge = (merged, moved, other) => {
      const value = merged.value;
      sdk.audio.playSfx("merge", {
        volume: value >= 256 ? 1 : 0.75,
        rate: Math.max(0.7, Math.min(1.8, 0.85 + Math.log2(value) * 0.075)),
        throttle: 40,
      });
      // Burst after the pop animation starts.
      setTimeout(() => {
        const el = this.findTileEl(merged.x, merged.y, value);
        this.fx.burstAt(el, value);
      }, 60);

      const milestone = LEVELS.find((m) => m.value === value);
      if (milestone) {
        const first = sdk.save.noteMilestone(value);
        if (first) {
          setTimeout(() => {
            this.toast(this.sdk.t("game.milestoneUp", { value: value }));
            sdk.audio.playSfx("milestone");
            sdk.track("milestone", { value: value });
          }, 320);
        }
      }
    };

    g.onWin = () => {
      sdk.audio.playSfx("win");
      sdk.save.registerWin();
      sdk.track("game_win", { score: g.score });
      setTimeout(() => {
        this.showGameMessage(true);
      }, 350);
    };

    g.onLose = () => {
      sdk.audio.playSfx("lose");
      sdk.track("game_over", { score: g.score });
      setTimeout(() => {
        this.showGameMessage(false);
      }, 350);
    };

    this.renderer.onHighestChange = (value) => {
      this.updateGoal(value);
    };
    this.updateGoal(this.renderer.highest);
  }

  updateGoal(highest) {
    const el = $("#goalValue");
    if (!el) return;
    const nextMilestone = LEVELS.find((m) => m.value > highest);
    if (nextMilestone) {
      el.textContent = this.sdk.t(nextMilestone.nameKey) + " · " + nextMilestone.value;
    } else {
      el.textContent = this.sdk.t("hud.goalValue");
    }
  }

  findTileEl(x, y, value) {
    const container = this.renderer.tileContainer;
    if (!container) return null;
    const selector = ".tile-position-" + (x + 1) + "-" + (y + 1) + ".tile-" + value;
    return container.querySelector(selector);
  }

  boardNudge(direction) {
    const board = $("#boardHost");
    if (!board) return;
    const dx = [0, 6, 0, -6][direction];
    const dy = [-6, 0, 6, 0][direction];
    board.style.setProperty("--nudge-x", dx + "px");
    board.style.setProperty("--nudge-y", dy + "px");
    board.classList.remove("is-nudged");
    void board.offsetWidth;
    board.classList.add("is-nudged");
    setTimeout(() => board.classList.remove("is-nudged"), 180);
  }

  /* -------------------------------------------------------- win/lose modal */
  showGameMessage(won) {
    const host = $("#gameMessage");
    if (!host || !host.hidden) return;
    const score = this.sdk.num(this.game.score);
    host.innerHTML = [
      '<div class="game-message-scrim" aria-hidden="true"></div>',
      '<div class="game-message-card">',
      '  <span class="game-message-gem ' + (won ? "game-message-gem--diamond" : "game-message-gem--dull") + '" aria-hidden="true"></span>',
      "  <h2>" + this.sdk.t(won ? "game.wonTitle" : "game.overTitle") + "</h2>",
      "  <p>" + this.sdk.t(won ? "game.wonSub" : "game.overSub", { score: score }) + "</p>",
      '  <div class="game-message-actions' + (won ? "" : " game-message-actions--single") + '">',
      won
        ? '<button type="button" class="btn btn--hero keep-playing-button">' + this.sdk.t("game.keepGoing") + "</button>" +
          '<button type="button" class="btn btn--ghost restart-button">' + this.sdk.t("game.newGame") + "</button>"
        : '<button type="button" class="btn btn--hero retry-button">' + this.sdk.t("game.retry") + "</button>",
      "  </div>",
      "</div>",
    ].join("");
    host.hidden = false;
    requestAnimationFrame(() => host.classList.add("is-open"));

    // Buttons are bound by the InputManager (keep-playing-button etc.).
    const keepBtn = host.querySelector(".keep-playing-button");
    const restartBtn = host.querySelector(".restart-button");
    const retryBtn = host.querySelector(".retry-button");
    if (keepBtn) keepBtn.addEventListener("click", () => this.afterMessageDismiss(true));
    if (restartBtn) restartBtn.addEventListener("click", () => this.afterMessageDismiss(false, true));
    if (retryBtn) retryBtn.addEventListener("click", () => this.afterMessageDismiss(false, true));
  }

  afterMessageDismiss(keepPlaying, restart) {
    this.hideGameMessage();
    if (restart) {
      this.game.restart();
    } else if (keepPlaying) {
      this.game.keepPlaying();
    }
    this.sdk.track(keepPlaying ? "keep_playing" : "restart_after_message");
  }

  hideGameMessage() {
    const host = $("#gameMessage");
    if (!host) return;
    host.classList.remove("is-open");
    host.hidden = true;
    host.innerHTML = "";
  }

  /* -------------------------------------------------------------- tutorial */
  maybeShowTutorial() {
    if (!GAME_CONFIG.tutorial.enabled) return;
    if (this.sdk.save.data.tutorialDone) return;
    this.tutorial.start();
  }

  /* ---------------------------------------------------------------- modals */
  buildModals() {
    const host = $("#modalHost");
    host.addEventListener("click", (event) => {
      if (event.target.closest("[data-modal-close]") || event.target.id === "modalScrim") {
        this.closeModal();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !host.hidden) this.closeModal();
    });
  }

  openModal(html) {
    const host = $("#modalHost");
    const modal = $("#modal");
    modal.innerHTML = html;
    this.sdk.i18n.apply(modal);
    host.hidden = false;
    requestAnimationFrame(() => host.classList.add("is-open"));
    this.sdk.audio.playSfx("tutorial", { volume: 0.6 });
  }

  closeModal() {
    const host = $("#modalHost");
    if (host.hidden) return;
    host.classList.remove("is-open");
    setTimeout(() => {
      host.hidden = true;
      $("#modal").innerHTML = "";
    }, 280);
  }

  openHowto() {
    this.openModal([
      '<header class="modal-head"><h2>' + this.sdk.t("howto.title") + "</h2>" +
      '<button type="button" class="icon-btn" data-modal-close aria-label="' + this.sdk.t("aria.close") + '">' + uiIcon("close") + "</button></header>",
      '<div class="modal-body">',
      '  <div class="howto-row"><span class="howto-keys"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd><em>/</em><kbd>WASD</kbd></span><p>' + this.sdk.t("howto.p1") + "</p></div>",
      '  <div class="howto-row"><span class="howto-gem howto-gem--merge" aria-hidden="true"></span><p>' + this.sdk.t("howto.p2") + "</p></div>",
      '  <div class="howto-row"><span class="howto-gem howto-gem--diamond" aria-hidden="true"></span><p>' + this.sdk.t("howto.p3") + "</p></div>",
      "</div>",
    ].join(""));
  }

  openSettings() {
    const sdk = this.sdk;
    this.openModal([
      '<header class="modal-head"><h2>' + sdk.t("settings.title") + "</h2>" +
      '<button type="button" class="icon-btn" data-modal-close aria-label="' + sdk.t("aria.close") + '">' + uiIcon("close") + "</button></header>",
      '<div class="modal-body">',
      '  <label class="setting-row"><span>' + sdk.t("settings.music") + '</span><input type="checkbox" id="setMusic" ' + (sdk.save.settings.music ? "checked" : "") + "></label>",
      '  <label class="setting-row"><span>' + sdk.t("settings.sfx") + '</span><input type="checkbox" id="setSfx" ' + (sdk.save.settings.sfx ? "checked" : "") + "></label>",
      '  <label class="setting-row"><span>' + sdk.t("settings.motion") + '</span><input type="checkbox" id="setMotion" ' + (sdk.save.settings.reducedMotion ? "checked" : "") + "></label>",
      "</div>",
    ].join(""));

    $("#setMusic").addEventListener("change", (event) => {
      const on = sdk.setAudioSettings({ music: event.target.checked }).music;
      sdk.track("toggle_music", { on: on });
    });
    $("#setSfx").addEventListener("change", (event) => {
      const on = sdk.setAudioSettings({ sfx: event.target.checked }).sfx;
      if (on) sdk.audio.playSfx("click");
      sdk.track("toggle_sfx", { on: on });
    });
    $("#setMotion").addEventListener("change", (event) => {
      sdk.setReducedMotion(event.target.checked);
      this.fx.setReducedMotion(event.target.checked);
      sdk.track("toggle_motion", { on: event.target.checked });
    });
  }

  /* ---------------------------------------------------------------- toasts */
  toast(message) {
    const region = $("#toastRegion");
    if (!region || !message) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-in"));
    setTimeout(() => {
      el.classList.remove("is-in");
      setTimeout(() => el.remove(), 320);
    }, 2600);
  }
}
