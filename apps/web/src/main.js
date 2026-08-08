import "@okuldovusleri/ui/style.css";
import { GameEngine, FirebaseMultiplayerManager } from "@okuldovusleri/core";
import { MultiplayerModal } from "@okuldovusleri/ui";

/**
 * Web Application Entry Point with Online Firebase Multiplayer Integration
 */
window.addEventListener("load", async () => {
  const game = new GameEngine();
  await game.init();
  window.__game = game;

  const mpManager = new FirebaseMultiplayerManager();
  const mpModal = new MultiplayerModal(mpManager, game);
  mpModal.checkUrlRoomJoin();

  const btnOpenMp = document.getElementById("btn-open-multiplayer");
  if (btnOpenMp) {
    btnOpenMp.addEventListener("click", () => {
      mpModal.open();
    });
  }
});
