import {
  PMAX, PS_DEAD, PS_WALK, PS_STAND, PS_SIT, PS_WAIT, PS_FIGHT,
  SPEC_HP, SPEC_PUNCH, TEAM_NAMES, TEAM_COLORS, TEAM_EMOJIS
} from "../game-engine/constants.js";

/**
 * Unit Management Feature - Student AI, Roles & Captain Avatar
 */
export class UnitManager {
  static createInitialPeople() {
    let people = [];
    for (let i = 0; i < PMAX; i++) {
      people[i] = {
        stat: 0,
        cx: 0, cy: 0, bx: 0, by: 0,
        x: 0, y: 0,
        col: 0, dir: 0, cnt: 0, pat: 0, pickup: 0,
        hp: 10, mhp: 10, punch: 2, lev: 0,
        kills: 0, rank: 0,
        role: 0,
        isCaptain: false,
        isUserOrdered: false,
        captainName: "",
        captainAcc: "",
        target_pn: -1, dest_sx: 0, dest_sy: 0,
        hx: [], hy: [], hc: 0, donothing: 0,
        levelupFrame: 0,
        activeEmoji: null,
        emojiTimer: 0,
        walkStartX: 0, walkStartY: 0, walkEndX: 0, walkEndY: 0, walkFrames: 6
      };
    }
    return people;
  }
}
