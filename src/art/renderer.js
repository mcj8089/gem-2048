/* =========================================================================
   Board renderer (actuator)
   -------------------------------------------------------------------------
   DOM tiles with the exact animation rhythm of the classic game: tiles
   carry tile-position-x-y classes and slide via a 100ms CSS transition;
   new tiles pop in with the appear keyframes, merged tiles pop with the
   pop keyframes. The visual skin (gem tiers) lives entirely in CSS.
   ========================================================================= */

export function Renderer() {
  this.tileContainer    = document.querySelector(".tile-container");
  this.scoreContainer   = document.querySelector(".score-container");
  this.bestContainer    = document.querySelector(".best-container");
  this.goalContainer    = document.querySelector(".goal-container");

  this.score = 0;
  this.highest = 0;
  this.onHighestChange = null;
}

Renderer.prototype.actuate = function (grid, metadata) {
  var self = this;

  window.requestAnimationFrame(function () {
    self.clearContainer(self.tileContainer);

    grid.cells.forEach(function (column) {
      column.forEach(function (cell) {
        if (cell) {
          self.addTile(cell);
        }
      });
    });

    self.updateScore(metadata.score);
    self.updateBestScore(metadata.bestScore);
  });
};

// Continues the game (both restart and keep playing)
Renderer.prototype.continueGame = function () {
  // The win/lose overlay is owned by the UI layer.
};

Renderer.prototype.clearContainer = function (container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
};

Renderer.prototype.addTile = function (tile) {
  var self = this;

  var wrapper   = document.createElement("div");
  var inner     = document.createElement("div");
  var position  = tile.previousPosition || { x: tile.x, y: tile.y };
  var positionClass = this.positionClass(position);

  // We can't use classlist because it somehow glitches when replacing classes
  var classes = ["tile", "tile-" + tile.value, positionClass];
  if (tile.value > 2048) classes.push("tile-super");

  this.applyClasses(wrapper, classes);

  inner.classList.add("tile-inner");
  inner.textContent = tile.value;

  if (tile.previousPosition) {
    // Make sure that the tile gets rendered in the previous position first
    window.requestAnimationFrame(function () {
      classes[2] = self.positionClass({ x: tile.x, y: tile.y });
      self.applyClasses(wrapper, classes); // Update the position
    });
  } else if (tile.mergedFrom) {
    classes.push("tile-merged");
    this.applyClasses(wrapper, classes);

    // Render the tiles that merged
    tile.mergedFrom.forEach(function (merged) {
      self.addTile(merged);
    });
  } else {
    classes.push("tile-new");
    this.applyClasses(wrapper, classes);
  }

  // Add the inner part of the tile to the wrapper
  wrapper.appendChild(inner);

  // Put the tile on the board
  this.tileContainer.appendChild(wrapper);

  // Presentation hook: track the highest gem for the goal ring
  if (tile.value > this.highest) {
    this.highest = tile.value;
    if (this.onHighestChange) this.onHighestChange(tile.value);
  }
};

Renderer.prototype.applyClasses = function (element, classes) {
  element.setAttribute("class", classes.join(" "));
};

Renderer.prototype.normalizePosition = function (position) {
  return { x: position.x + 1, y: position.y + 1 };
};

Renderer.prototype.positionClass = function (position) {
  position = this.normalizePosition(position);
  return "tile-position-" + position.x + "-" + position.y;
};

Renderer.prototype.updateScore = function (score) {
  this.clearContainer(this.scoreContainer);

  var difference = score - this.score;
  this.score = score;

  this.scoreContainer.textContent = this.score;

  if (difference > 0) {
    var addition = document.createElement("div");
    addition.classList.add("score-addition");
    addition.textContent = "+" + difference;

    this.scoreContainer.appendChild(addition);
  }
};

Renderer.prototype.updateBestScore = function (bestScore) {
  this.bestContainer.textContent = bestScore;
};

Renderer.prototype.reset = function () {
  this.score = 0;
  this.highest = 0;
  if (this.goalContainer) this.goalContainer.textContent = "";
};
