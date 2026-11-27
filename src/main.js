/* =========================================================================
   Gem 2048 — entry point
   -------------------------------------------------------------------------
   Boots the SDK facade, then the UI which owns the loader, screens and
   the single long-lived GameManager instance.
   ========================================================================= */

import { UI } from "./ui/ui.js";

const ui = new UI();

window.Gem2048 = { ui };

ui.boot().catch((err) => {
  console.error("[Gem2048] boot failed", err);
  const loader = document.getElementById("loader");
  if (loader) {
    loader.classList.add("is-broken");
    const status = document.getElementById("loaderStatus");
    if (status) status.textContent = "The gem box jammed. Reload to try again.";
  }
});
