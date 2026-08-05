/**
 * School Bell Events & Match Timers Feature Module
 */
export class EventManager {
  static updateSchoolBell(game) {
    if (game.recessActiveTimer > 0) {
      game.recessActiveTimer--;
      if (game.recessActiveTimer === 0) {
        game.setStatusMsg("Teneffüs Sona Erdi! Derse Dönüldü.");
      }
      return;
    }

    game.bellTimer--;
    if (game.bellTimer <= 0) {
      game.bellTimer = 1620;
      game.recessActiveTimer = 270;
      game.setStatusMsg("🔔 OKUL ZİLİ ÇALDI! (3x Boyama & Hız!)");
      game.sounds.play("message");
    }
  }

  static updateCrateDrop(game) {
    if (game.activeCrate) return;
    game.crateDropTimer--;
    if (game.crateDropTimer <= 0) {
      game.crateDropTimer = 450;
      let rx = Math.floor(Math.random() * 16);
      let ry = Math.floor(Math.random() * 16);
      if (game.isValidBoardTile(rx, ry)) {
        game.activeCrate = {
          bx: rx,
          by: ry,
          x: rx * 48 - ry * 48,
          y: ry * 24 + rx * 24
        };
        game.setStatusMsg("📦 HARİTAYA ENERJİ KUTUSU DÜŞTÜ!");
        game.sounds.play("message");
      }
    }
  }
}
