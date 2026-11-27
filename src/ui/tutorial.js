/* =========================================================================
   Tutorial — three-step animated guide
   -------------------------------------------------------------------------
   Runs once on the first fresh game. Each step pairs copy with a live
   CSS demo (sliding gems, a fusion pop, the forge chain up to 2048).
   Step 1 also advances on the player's real first move; the skip button
   dismisses immediately.
   ========================================================================= */

const STEP_MS = 6400;

export class Tutorial {
  constructor(options) {
    this.sdk = options.sdk;
    this.root = options.root;
    this.board = options.board;
    this.active = false;
    this.step = 0;
    this.timer = 0;
    this.steps = [
      { text: "tutorial.step1", demo: this.demoSlide() },
      { text: "tutorial.step2", demo: this.demoMerge() },
      { text: "tutorial.step3", demo: this.demoForge() },
    ];
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.step = 0;
    this.sdk.audio.playSfx("tutorial");
    this.sdk.track("tutorial_start");
    this.render();
  }

  notifyMove() {
    if (this.active && this.step === 0) {
      this.advance();
    }
  }

  advance() {
    clearTimeout(this.timer);
    this.step += 1;
    if (this.step >= this.steps.length) {
      this.finish();
      return;
    }
    this.render();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    clearTimeout(this.timer);
    this.root.classList.remove("is-open");
    this.sdk.save.setTutorialDone();
    this.sdk.track("tutorial_done");
    setTimeout(() => {
      this.root.hidden = true;
      this.root.innerHTML = "";
    }, 380);
  }

  skip = () => {
    // Immediate visual feedback: hide the button, then the panel.
    this.finish();
  };

  render() {
    const step = this.steps[this.step];
    const total = this.steps.length;
    const dots = [];
    for (let i = 0; i < total; i++) {
      dots.push('<i class="' + (i <= this.step ? "is-on" : "") + '"></i>');
    }
    this.root.hidden = false;
    this.root.innerHTML = [
      '<div class="tutorial-scrim" aria-hidden="true"></div>',
      '<div class="tutorial-card" role="dialog" aria-live="polite">',
      '  <div class="tutorial-demo" aria-hidden="true">' + step.demo + "</div>",
      '  <p class="tutorial-eyebrow">' + this.sdk.t("tutorial.title") + " · " + (this.step + 1) + "/" + total + "</p>",
      '  <p class="tutorial-text">' + this.sdk.t(step.text) + "</p>",
      '  <div class="tutorial-foot">',
      '    <span class="tutorial-dots" aria-hidden="true">' + dots.join("") + "</span>",
      '    <button type="button" class="btn btn--ghost btn--sm" id="tutorialSkip">' + this.sdk.t("tutorial.skip") + "</button>",
      "  </div>",
      "</div>",
    ].join("");

    this.root.querySelector("#tutorialSkip").addEventListener("click", () => {
      this.finish();
    });

    requestAnimationFrame(() => this.root.classList.add("is-open"));

    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.advance(), STEP_MS);
  }

  /* ---- demo fragments (pure presentation, gem-styled) ------------------- */

  demoSlide() {
    return [
      '<div class="demo-strip">',
      '  <div class="demo-row"><span class="demo-gem demo-gem--2">2</span><span class="demo-gap"></span><span class="demo-gem demo-gem--2">2</span><span class="demo-gap"></span><span class="demo-gem demo-gem--4">4</span></div>',
      '  <div class="demo-swipe" aria-hidden="true"><i></i><i></i><i></i></div>',
      "</div>",
    ].join("");
  }

  demoMerge() {
    return [
      '<div class="demo-strip">',
      '  <div class="demo-merge"><span class="demo-gem demo-gem--2 demo-fly demo-fly--a">2</span><span class="demo-gem demo-gem--2 demo-fly demo-fly--b">2</span><span class="demo-plus">+</span><span class="demo-gem demo-gem--4 demo-pop">4</span></div>',
      "</div>",
    ].join("");
  }

  demoForge() {
    return [
      '<div class="demo-strip demo-forge">',
      '  <span class="demo-gem demo-gem--2">2</span><span class="demo-arrow">→</span>',
      '  <span class="demo-gem demo-gem--8">8</span><span class="demo-arrow">→</span>',
      '  <span class="demo-gem demo-gem--64">64</span><span class="demo-arrow">→</span>',
      '  <span class="demo-gem demo-gem--2048 demo-shine">2048</span>',
      "</div>",
    ].join("");
  }
}
