/* =========================================================================
   Storage manager — classic 2048 storage API backed by the SaveStore
   -------------------------------------------------------------------------
   Exposes exactly the three calls the original LocalStorageManager had
   (getBestScore / setBestScore / get+set+clear GameState) so the ported
   GameManager needs no changes, while the record lives inside the shared
   namespaced save.
   ========================================================================= */

export function StorageManager(save) {
  this.save = save;
}

StorageManager.prototype.getBestScore = function () {
  return this.save.bestScore;
};

StorageManager.prototype.setBestScore = function (score) {
  this.save.recordScore(score);
};

StorageManager.prototype.getGameState = function () {
  return this.save.getState();
};

StorageManager.prototype.setGameState = function (gameState) {
  this.save.setState(gameState);
};

StorageManager.prototype.clearGameState = function () {
  this.save.clearState();
};
