import "@okuldovusleri/ui/style.css";
import { GameEngine } from "@okuldovusleri/core";

/**
 * Web Application Entry Point
 */
window.addEventListener("load", () => {
  const game = new GameEngine();
  game.init();
});
