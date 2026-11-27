/* =========================================================================
   Gem milestones
   -------------------------------------------------------------------------
   Classic 2048 has no levels; these milestones only drive the in-game
   goal ring, the menu progress meter and share-card copy. They never
   alter the locked 4x4 rules above.
   ========================================================================= */

export const LEVELS = [
  { id: 1,  value: 8,    gem: "clay",      nameKey: "milestone.8" },
  { id: 2,  value: 32,   gem: "jade",      nameKey: "milestone.32" },
  { id: 3,  value: 128,  gem: "amethyst",  nameKey: "milestone.128" },
  { id: 4,  value: 512,  gem: "emerald",   nameKey: "milestone.512" },
  { id: 5,  value: 1024, gem: "gilded",    nameKey: "milestone.1024" },
  { id: 6,  value: 2048, gem: "diamond",   nameKey: "milestone.2048" },
];

export const MAX_MILESTONE = LEVELS.length;
