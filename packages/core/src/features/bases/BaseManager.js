import { TEAM_NAMES } from "../game-engine/constants.js";

/**
 * Base Towers & Territory Control Feature Module
 */
export class BaseManager {
  static updateArcherTowers(game) {
    if (!game || !game.player) return;
    for (let col = 0; col < (game.teamCount || 4); col++) {
      if (game.player[col] && game.player[col].exist) {
        let ownedCount = 0;
        for (let i = 0; i < game.areaMax; i++) {
          if (game.area[i].col === col) ownedCount++;
        }

        if (ownedCount >= 3) {
          let bx = game.player[col].basex;
          let by = game.player[col].basey;
          let baseCx = bx * 4 + 2;
          let baseCy = by * 4 + 2;

          for (let i = 0; i < game.people.length; i++) {
            let p = game.people[i];
            if (p.stat > 1 && p.col !== col) {
              let dist = Math.abs(p.cx - baseCx) + Math.abs(p.cy - baseCy);
              if (dist <= 6 && Math.random() * 10 < 3) {
                p.hp -= 2;
                game.addDamageText(p.x, p.y, "🏹 OK-2!", "#fbbf24");
                if (p.hp <= 0) {
                  game.startDead(i);
                  game.teamKills[col]++;
                }
              }
            }
          }
        }
      }
    }
  }
}
