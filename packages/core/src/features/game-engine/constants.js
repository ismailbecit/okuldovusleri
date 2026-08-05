/**
 * Game Engine Constants for Okul Dövüşleri
 */
export const BSIZE = 16;       // 16x16 block grid
export const SSIZE = BSIZE * 4; // 64x64 sub-grid
export const PMAX = 80;        // Max total people capacity (20 per team)

export const PS_DEAD  = 1;
export const PS_WALK  = 2;
export const PS_STAND = 3;
export const PS_SIT   = 4;
export const PS_WAIT  = 5;
export const PS_FIGHT = 6;

export const ADD_X  = [1, 0, -1, 0];
export const ADD_Y  = [0, 1, 0, -1];
export const MOVE_X = [1, -1, -1, 1];
export const MOVE_Y = [1, 1, -1, -1];

export const SPEC_APPEAR_BASE = [1500, 500, 1500, 1500, 1200, 1200];
export const SPEC_HP          = [20, 10, 25, 15, 18, 22];
export const SPEC_PUNCH       = [4, 2, 3, 5, 4, 3];

export const TEAM_NAMES  = ["Siyah", "Yeşil", "Sarı", "Mor", "Kırmızı", "Turuncu"];
export const TEAM_COLORS = ["#334155", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#f97316"];
export const TEAM_EMOJIS = ["🥋", "🏃", "🛡️", "🥊", "🔥", "⚡"];
export const ROLE_EMOJIS = ["🏃", "🛡️", "💊"];
