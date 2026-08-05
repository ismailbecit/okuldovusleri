/**
 * HUD & Control Overlay UI Feature Module
 */
export class HUDManager {
  static updateTerritoryBar(counts, totalArea) {
    if (totalArea === 0) totalArea = 1;
    let bSeg = document.getElementById("bar-black");
    let gSeg = document.getElementById("bar-green");
    let ySeg = document.getElementById("bar-yellow");
    let pSeg = document.getElementById("bar-purple");

    if (bSeg && gSeg && ySeg && pSeg) {
      bSeg.style.width = `${(counts[0] / totalArea) * 100}%`;
      gSeg.style.width = `${(counts[1] / totalArea) * 100}%`;
      ySeg.style.width = `${(counts[2] / totalArea) * 100}%`;
      pSeg.style.width = `${(counts[3] / totalArea) * 100}%`;
    }
  }

  static setStatusMessage(msg) {
    const el = document.getElementById("game-status-msg");
    if (el) el.textContent = msg;
  }
}
