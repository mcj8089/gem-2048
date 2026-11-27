/* =========================================================================
   Asset resolver
   -------------------------------------------------------------------------
   In development files load from assets/…; the single-file build injects a
   path -> data-URI map on window.__ASSETS__ so the same code runs offline.
   ========================================================================= */

import { loadImage } from "./utils.js";

const IMAGE_CACHE = new Map();

export function assetUrl(path) {
  const map = window.__ASSETS__;
  return (map && map[path]) || path;
}

export const PLATES = {
  hero: "assets/images/hero.webp",
  table: "assets/images/table.webp",
  logo: "assets/images/logo.png",
  icon: "assets/images/icon-192.png",
};

export function getImage(path) {
  return IMAGE_CACHE.get(path) || null;
}

export function preloadImage(path) {
  if (IMAGE_CACHE.has(path)) return Promise.resolve(IMAGE_CACHE.get(path));
  return loadImage(assetUrl(path)).then((img) => {
    IMAGE_CACHE.set(path, img);
    return img;
  });
}

export function preloadImages(paths, onProgress) {
  let done = 0;
  const total = paths.length;
  return Promise.all(
    paths.map((path) =>
      preloadImage(path)
        .catch(() => null)
        .then((img) => {
          done += 1;
          if (onProgress) onProgress(done, total);
          return img;
        })
    )
  );
}

export function applyImage(el, path, fallback) {
  if (!el) return;
  const img = getImage(path);
  el.style.backgroundImage = "url(\"" + (img ? img.src : assetUrl(path)) + "\")";
  if (fallback) el.style.backgroundColor = fallback;
}
