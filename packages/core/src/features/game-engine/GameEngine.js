import { SoundManager } from "../audio/SoundManager.js";
import { AssetManager } from "./AssetManager.js";
import { UnitManager } from "../units/UnitManager.js";
import { BaseManager } from "../bases/BaseManager.js";
import { EventManager } from "../events/EventManager.js";
import {
  BSIZE, SSIZE, PMAX, PS_DEAD, PS_WALK, PS_STAND, PS_SIT, PS_WAIT, PS_FIGHT,
  ADD_X, ADD_Y, MOVE_X, MOVE_Y, SPEC_APPEAR_BASE, SPEC_HP, SPEC_PUNCH,
  TEAM_NAMES, TEAM_COLORS, TEAM_EMOJIS, ROLE_EMOJIS
} from "./constants.js";

function createPRNG(seedString) {
  let str = String(seedString || "default_seed");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = h >>> 0;
  return function() {
    s = (s ^ (s << 13)) >>> 0;
    s = (s ^ (s >>> 17)) >>> 0;
    s = (s ^ (s << 5)) >>> 0;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * OKUL DÖVÜŞLERİ - High-Performance RTS Engine
 */
export class GameEngine {
  constructor(canvasElement = null) {
    this.canvas = canvasElement || (typeof document !== "undefined" ? document.getElementById("gameCanvas") : null);
    this.ctx = this.canvas && this.canvas.getContext ? this.canvas.getContext("2d") : null;
    this.sounds = new SoundManager();
    this.assets = new AssetManager();

    this.userCol = 0;
    this.state = "TITLE";
    this.stageX = 0;
    this.stageY = 0;
    this.cameraZoom = 1.65;

    this.dpr = typeof window !== "undefined" ? (window.devicePixelRatio || 1) : 1;
    this.setupCanvasDPI();

    this.spawnRateSec = 5;
    this.maxPopPerTeam = 13;
    this.gameSpeedMult = 1.0;
    this.theme = "dark";

    this.captainConfig = {
      hat: "🥋",
      acc: "🕶️",
      perk: "speed",
      name: "Kaptan Ali"
    };

    this.isOnlineMatch = false;
    this.multiplayerManager = null;

    this.boxSelectMode = false;
    this.isDraggingCamera = false;
    this.dragStartCamX = 0;
    this.dragStartCamY = 0;
    this.dragStartMouseX = 0;
    this.dragStartMouseY = 0;

    this.pointerDownX = 0;
    this.pointerDownY = 0;
    this.isPointerMoved = false;
    this.pointerDownIsMouse = false;

    this.operationStatus = 0;
    this.rect = { startX: 0, startY: 0, endX: 0, endY: 0, x1: 0, y1: 0, x2: 0, y2: 0, visible: false };
    this.cursorTimerMax = 26;
    this.cursor = { bx: 0, by: 0, x: 0, y: 0, visible: false, timer: 0 };
    this.arrow = { x: 0, y: 0, visible: false };

    this.pnCom = 0;
    this.top = -1;

    this.damageTexts = [];
    this.hitEffects = [];
    this.activeCrate = null;
    this.crateDropTimer = 450;

    this.bellTimer = 1620;
    this.recessActiveTimer = 0;
    this.teamKills = [0, 0, 0, 0];

    this.abilityCooldowns = { frenzy: 0, shield: 0, rally: 0, heal: 0 };
    this.activeBuffs = { frenzyTimer: 0, shieldTimer: 0 };

    this.renderList = [];

    this.tickInterval = 1000 / (18 * this.gameSpeedMult);
    this.lastTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    this.accumulator = 0;

    this.setupEvents();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", () => this.setupCanvasDPI());
    }
  }

  setupCanvasDPI() {
    if (!this.canvas) {
      this.logicalW = typeof window !== "undefined" ? window.innerWidth : 800;
      this.logicalH = typeof window !== "undefined" ? window.innerHeight : 600;
      return;
    }
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: typeof window !== "undefined" ? window.innerWidth : 800, height: typeof window !== "undefined" ? window.innerHeight : 600 };
    this.logicalW = rect.width || 800;
    this.logicalH = rect.height || 600;
    this.canvas.width = this.logicalW * this.dpr;
    this.canvas.height = this.logicalH * this.dpr;
  }

  setTheme(theme) {
    this.theme = theme;
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
      const btnTheme = document.getElementById("btn-theme-toggle");
      if (btnTheme) {
        btnTheme.textContent = theme === "light" ? "☀️ LIGHT" : "🌙 DARK";
      }
      document.querySelectorAll(".opt-theme").forEach(b => {
        b.classList.toggle("active", b.getAttribute("data-theme") === theme);
      });
    }
  }

  async init() {
    this.setTheme(this.theme || "dark");
    this.setupEvents();
    await this.assets.loadAll();
    this.startDemoSimulation();
    if (typeof requestAnimationFrame !== "undefined") {
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  isValidBoardTile(bx, by) {
    if (bx < 0 || bx >= BSIZE || by < 0 || by >= BSIZE) return false;
    return this.bmap[by][bx].pat !== 0;
  }

  startDemoSimulation() {
    this.userCol = -1;
    this.state = "TITLE_DEMO";
    this.cameraZoom = 1.15;
    this.demoAngle = 0;

    this.operationStatus = 0;
    this.boxSelectMode = false;
    if (typeof document !== "undefined") {
      const btnMulti = document.getElementById("btn-multiselect");
      if (btnMulti) btnMulti.classList.remove("active");
      const btnCancel = document.getElementById("btn-cancel");
      if (btnCancel) btnCancel.classList.add("hidden");
    }

    this.rect = { startX: 0, startY: 0, endX: 0, endY: 0, x1: 0, y1: 0, x2: 0, y2: 0, visible: false };
    this.cursor.visible = false;
    this.arrow.visible = false;

    this.damageTexts = [];
    this.activeCrate = null;
    this.crateDropTimer = 300;
    this.bellTimer = 1200;
    this.recessActiveTimer = 0;
    this.teamKills = [0, 0, 0, 0, 0, 0];

    this.abilityCooldowns = { frenzy: 0, shield: 0, rally: 0, heal: 0 };
    this.activeBuffs = { frenzyTimer: 0, shieldTimer: 0 };

    this.tickInterval = 1000 / (18 * this.gameSpeedMult);

    this.mapPat = [
      { areatype: 0, col: -1 },
      { areatype: 1, col: 0 },
      { areatype: 1, col: 1 },
      { areatype: 1, col: 2 },
      { areatype: 1, col: 3 },
      { areatype: 1, col: 4 },
      { areatype: 1, col: 5 },
      { areatype: 2, col: -1 },
      { areatype: 3, col: -1 }
    ];

    this.bmap = Array.from({ length: BSIZE }, () => Array.from({ length: BSIZE }, () => ({ pat: 0, n: -1 })));

    let jun = [1, 2, 3, 4];
    for (let i = 0; i < 4; i++) {
      let r = Math.floor(this.getRandom() * 4);
      let tmp = jun[r];
      jun[r] = jun[i];
      jun[i] = tmp;
    }

    let c = 0;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        let s = BSIZE - 1;
        this.bmap[i * s][j * s].pat = jun[c];
        c++;
      }
    }

    this.bmap[7][7].pat = 8;
    this.bmap[7][8].pat = 8;
    this.bmap[8][7].pat = 8;
    this.bmap[8][8].pat = 8;

    const baseCoords = [
      { bx: 2, by: 2 },
      { bx: 13, by: 13 },
      { bx: 13, by: 2 },
      { bx: 2, by: 13 }
    ];

    let maxTerr = 35;
    let createdTerr = 4;
    let attempts = 0;
    while (createdTerr < maxTerr && attempts < 400) {
      attempts++;
      let rx = Math.floor(this.getRandom() * BSIZE);
      let ry = Math.floor(this.getRandom() * BSIZE);

      let tooCloseToBase = baseCoords.some(b => {
        let dist = Math.max(Math.abs(b.bx - rx), Math.abs(b.by - ry));
        return dist < 2;
      });

      if (!tooCloseToBase && this.bmap[ry][rx].pat === 0) {
        this.bmap[ry][rx].pat = 7;
        createdTerr++;
      }
    }

    this.area = [];
    c = 0;
    for (let i = 0; i < BSIZE; i++) {
      for (let j = 0; j < BSIZE; j++) {
        let p = this.bmap[i][j].pat;
        if (p !== 0) {
          this.area[c] = {
            bx: j,
            by: i,
            areatype: this.mapPat[p].areatype,
            col: this.mapPat[p].col,
            val: [0, 0, 0, 0, 0, 0]
          };
          this.bmap[i][j].n = c;
          c++;
        }
      }
    }
    this.areaMax = c;

    this.smap = Array.from({ length: SSIZE }, (_, i) => 
      Array.from({ length: SSIZE }, (_, j) => ({ pn: -1, prio: (i + j) * SSIZE + j }))
    );

    let targetCount = this.teamCount || 4;
    let activeTeamIndices = [];
    for (let col = 0; col < targetCount; col++) {
      activeTeamIndices.push(col);
    }

    this.player = Array.from({ length: 4 }, (_, col) => ({
      exist: activeTeamIndices.includes(col) ? 1 : 0,
      ownerCol: col,
      basex: baseCoords[col].bx,
      basey: baseCoords[col].by,
      hp: 150,
      mhp: 150,
      people_cnt: 0,
      appear_cnt: 0
    }));

    for (let c of activeTeamIndices) {
      let bx = baseCoords[c].bx;
      let by = baseCoords[c].by;
      this.bmap[by][bx].pat = c + 1;
    }

    this.people = UnitManager.createInitialPeople();

    this.stageX = this.logicalW / 2;
    this.stageY = this.logicalH / 2 - 140;

    for (let i of activeTeamIndices) {
      if (this.player[i].exist) {
        for (let j = 0; j < 5; j++) {
          this.addPeople(i, false);
        }
      }
    }

    if (typeof document !== "undefined") {
      const selectScreen = document.getElementById("select-screen");
      const customizerScreen = document.getElementById("customizer-screen");
      const settingsScreen = document.getElementById("settings-screen");
      const gameUiOverlay = document.getElementById("game-ui-overlay");
      const modalScreen = document.getElementById("modal-screen");

      if (selectScreen) selectScreen.classList.remove("hidden");
      if (customizerScreen) customizerScreen.classList.add("hidden");
      if (settingsScreen) settingsScreen.classList.add("hidden");
      if (gameUiOverlay) gameUiOverlay.classList.add("hidden");
      if (modalScreen) modalScreen.classList.add("hidden");
    }
  }

  isTeamHuman(col) {
    if (this.isOnlineMatch && this.multiplayerManager && this.multiplayerManager.roomData && this.multiplayerManager.roomData.players) {
      const players = Object.values(this.multiplayerManager.roomData.players);
      return players.some(pl => pl.team === col);
    }
    return col === this.userCol;
  }

  getRandom() {
    return this.rng ? this.rng() : Math.random();
  }

  startNewGame(userCol = 0, mapSeed = null) {
    this.userCol = userCol;
    if (this.userCol >= (this.teamCount || 4)) {
      this.teamCount = this.userCol + 1;
    }
    if (this.isOnlineMatch && mapSeed) {
      this.rng = createPRNG(mapSeed);
    } else {
      this.rng = Math.random;
    }
    this.state = "PLAYING";
    let isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    this.cameraZoom = isMobile ? 1.75 : 1.65;
    
    this.operationStatus = 0;
    this.boxSelectMode = false;
    if (typeof document !== "undefined") {
      const btnMulti = document.getElementById("btn-multiselect");
      if (btnMulti) btnMulti.classList.remove("active");
    }

    this.rect = { startX: 0, startY: 0, endX: 0, endY: 0, x1: 0, y1: 0, x2: 0, y2: 0, visible: false };
    this.cursor.visible = false;
    this.arrow.visible = false;

    if (typeof document !== "undefined") {
      const btnCancel = document.getElementById("btn-cancel");
      if (btnCancel) btnCancel.classList.add("hidden");
    }

    this.damageTexts = [];
    this.activeCrate = null;
    this.crateDropTimer = 450;
    this.bellTimer = 1620;
    this.recessActiveTimer = 0;
    this.teamKills = [0, 0, 0, 0];

    this.abilityCooldowns = { frenzy: 0, shield: 0, rally: 0, heal: 0 };
    this.activeBuffs = { frenzyTimer: 0, shieldTimer: 0 };
    this.updateAbilityButtonsUI();

    this.tickInterval = 1000 / (18 * this.gameSpeedMult);

    this.mapPat = [
      { areatype: 0, col: -1 },
      { areatype: 1, col: 0 },
      { areatype: 1, col: 1 },
      { areatype: 1, col: 2 },
      { areatype: 1, col: 3 },
      { areatype: 1, col: 4 },
      { areatype: 1, col: 5 },
      { areatype: 2, col: -1 },
      { areatype: 3, col: -1 }
    ];

    this.bmap = Array.from({ length: BSIZE }, () => Array.from({ length: BSIZE }, () => ({ pat: 0, n: -1 })));

    let jun = [1, 2, 3, 4];
    for (let i = 0; i < 4; i++) {
      let r = Math.floor(this.getRandom() * 4);
      let tmp = jun[r];
      jun[r] = jun[i];
      jun[i] = tmp;
    }

    let c = 0;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        let s = BSIZE - 1;
        this.bmap[i * s][j * s].pat = jun[c];
        c++;
      }
    }

    if (typeof document !== "undefined") {
      const selectScreen = document.getElementById("select-screen");
      const gameUiOverlay = document.getElementById("game-ui-overlay");
      const modalScreen = document.getElementById("modal-screen");
      if (selectScreen) selectScreen.classList.add("hidden");
      if (gameUiOverlay) gameUiOverlay.classList.remove("hidden");
      if (modalScreen) modalScreen.classList.add("hidden");
    }

    this.bmap[7][7].pat = 8;
    this.bmap[7][8].pat = 8;
    this.bmap[8][7].pat = 8;
    this.bmap[8][8].pat = 8;

    const baseCoords = [
      { bx: 2, by: 2 },
      { bx: 13, by: 13 },
      { bx: 13, by: 2 },
      { bx: 2, by: 13 }
    ];

    let maxTerr = 35;
    let createdTerr = 4;
    let attempts = 0;
    while (createdTerr < maxTerr && attempts < 400) {
      attempts++;
      let rx = Math.floor(this.getRandom() * BSIZE);
      let ry = Math.floor(this.getRandom() * BSIZE);

      let tooCloseToBase = baseCoords.some(b => {
        let dist = Math.max(Math.abs(b.bx - rx), Math.abs(b.by - ry));
        return dist < 2;
      });

      if (!tooCloseToBase && this.bmap[ry][rx].pat === 0) {
        this.bmap[ry][rx].pat = 7;
        createdTerr++;
      }
    }

    this.area = [];
    c = 0;
    for (let i = 0; i < BSIZE; i++) {
      for (let j = 0; j < BSIZE; j++) {
        let p = this.bmap[i][j].pat;
        if (p !== 0) {
          this.area[c] = {
            bx: j,
            by: i,
            areatype: this.mapPat[p].areatype,
            col: this.mapPat[p].col,
            val: [0, 0, 0, 0, 0, 0]
          };
          this.bmap[i][j].n = c;
          c++;
        }
      }
    }
    this.areaMax = c;

    this.smap = Array.from({ length: SSIZE }, (_, i) => 
      Array.from({ length: SSIZE }, (_, j) => ({ pn: -1, prio: (i + j) * SSIZE + j }))
    );

    let targetCount = this.teamCount || 4;
    if (this.isOnlineMatch && this.multiplayerManager?.roomData?.maxPlayers) {
      targetCount = this.multiplayerManager.roomData.maxPlayers;
    }
    
    let activeTeamIndices = [];
    for (let t = 0; t < targetCount; t++) {
      activeTeamIndices.push(t);
    }

    this.player = Array.from({ length: 4 }, (_, col) => ({
      exist: activeTeamIndices.includes(col) ? 1 : 0,
      ownerCol: col,
      basex: baseCoords[col].bx,
      basey: baseCoords[col].by,
      hp: 150,
      mhp: 150,
      people_cnt: 0,
      appear_cnt: 0
    }));

    for (let c of activeTeamIndices) {
      let bx = baseCoords[c].bx;
      let by = baseCoords[c].by;
      this.bmap[by][bx].pat = c + 1;
    }

    this.people = UnitManager.createInitialPeople();

    let bx = this.player[this.userCol]?.basex || 2;
    let by = this.player[this.userCol]?.basey || 2;
    let xx = bx * 48 - by * 48;
    let yy = by * 24 + bx * 24;
    this.stageX = this.logicalW / 2 - xx;
    this.stageY = this.logicalH / 2 - yy;
    this.clampCameraBounds();

    for (let i of activeTeamIndices) {
      if (this.player[i].exist) {
        for (let j = 0; j < 3; j++) {
          this.addPeople(i, j === 0);
        }
      }
    }

    if (typeof document !== "undefined") {
      const selectScreen = document.getElementById("select-screen");
      const customizerScreen = document.getElementById("customizer-screen");
      const settingsScreen = document.getElementById("settings-screen");
      const gameUiOverlay = document.getElementById("game-ui-overlay");
      const modalScreen = document.getElementById("modal-screen");

      if (selectScreen) selectScreen.classList.add("hidden");
      if (customizerScreen) customizerScreen.classList.add("hidden");
      if (settingsScreen) settingsScreen.classList.add("hidden");
      if (gameUiOverlay) gameUiOverlay.classList.remove("hidden");
      if (modalScreen) modalScreen.classList.add("hidden");
    }
    this.setStatusMsg(`${TEAM_NAMES[this.userCol]} Takımı Kaptanı ${this.captainConfig.name} Sahada!`);
    
    this.sounds.unlockAudioHardware();
  }

  clampCameraBounds() {
    let minCamX = this.logicalW / 2 - 1400;
    let maxCamX = this.logicalW / 2 + 1400;
    let minCamY = this.logicalH / 2 - 1200;
    let maxCamY = this.logicalH / 2 + 1400;

    this.stageX = Math.max(minCamX, Math.min(maxCamX, this.stageX));
    this.stageY = Math.max(minCamY, Math.min(maxCamY, this.stageY));
  }

  setStatusMsg(msg) {
    if (typeof document !== "undefined") {
      const statusMsg = document.getElementById("game-status-msg");
      if (statusMsg) statusMsg.textContent = msg;
    }
  }

  useAbility(type) {
    if (this.state !== "PLAYING") return;
    if (this.abilityCooldowns[type] > 0) return;

    if (this.isOnlineMatch && this.multiplayerManager) {
      this.multiplayerManager.sendAbilityOrder(type);
    }

    if (type === "frenzy") {
      this.abilityCooldowns.frenzy = 540;
    } else if (type === "shield") {
      this.abilityCooldowns.shield = 540;
    } else if (type === "rally") {
      this.abilityCooldowns.rally = 450;
    } else if (type === "heal") {
      this.abilityCooldowns.heal = 630;
    }

    this.triggerAbilityForTeam(this.userCol, type);
    this.updateAbilityButtonsUI();
  }

  updateAbilityButtonsUI() {
    if (typeof document === "undefined") return;
    for (let key in this.abilityCooldowns) {
      let btn = document.getElementById(`ability-${key}`);
      let cdOverlay = btn ? btn.querySelector(".ability-cd") : null;
      let cdTicks = this.abilityCooldowns[key];
      if (btn && cdOverlay) {
        if (cdTicks > 0) {
          btn.disabled = true;
          cdOverlay.classList.remove("hidden");
          cdOverlay.textContent = `${Math.ceil(cdTicks / 18)}s`;
        } else {
          btn.disabled = false;
          cdOverlay.classList.add("hidden");
        }
      }
    }
  }

  triggerEmojiReaction(emoji) {
    let triggered = false;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD && this.people[i].col === this.userCol) {
        this.people[i].activeEmoji = emoji;
        this.people[i].emojiTimer = 45;
        triggered = true;
      }
    }
    if (triggered) {
      this.sounds.play("message");
      if (this.isOnlineMatch && this.multiplayerManager) {
        this.multiplayerManager.sendEmojiOrder(emoji);
      }
    }
  }

  setMultiplayerManager(manager) {
    this.multiplayerManager = manager;
    this.isOnlineMatch = !!manager;
    if (manager) {
      manager.onCommandCallback = (cmd) => this.handleNetworkCommand(cmd);
    }
  }

  handleNetworkCommand(cmd) {
    if (!cmd || !cmd.type) return;
    const { type, payload, team } = cmd;

    if (type === "WALK") {
      const { pn, bx, by, targetPn } = payload;
      if (pn >= 0 && pn < PMAX && this.people[pn]) {
        this.startWalk(pn, bx, by, targetPn, true);
      }
    } else if (type === "ABILITY") {
      const { abilityType } = payload;
      this.triggerAbilityForTeam(team, abilityType);
    } else if (type === "EMOJI") {
      const { emoji } = payload;
      this.triggerEmojiForTeam(team, emoji);
    }
  }

  triggerAbilityForTeam(team, type) {
    if (type === "frenzy") {
      this.setStatusMsg(`🔥 ${TEAM_NAMES[team]} Takımı ÇILGINLIK Kullanıyor!`);
      this.triggerEmojiForTeam(team, "🔥");
      if (team === this.userCol) this.activeBuffs.frenzyTimer = 144;
      this.sounds.play("message");
    } else if (type === "shield") {
      this.setStatusMsg(`🛡️ ${TEAM_NAMES[team]} Takımı KALKAN Kullanıyor!`);
      this.triggerEmojiForTeam(team, "🛡️");
      if (team === this.userCol) this.activeBuffs.shieldTimer = 108;
      this.sounds.play("message");
    } else if (type === "rally") {
      let bx = this.player[team]?.basex || 2;
      let by = this.player[team]?.basey || 2;
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].col === team) {
          this.startWalk(i, bx, by, -1, true);
        }
      }
      this.triggerEmojiForTeam(team, "⚡");
      this.setStatusMsg(`⚡ ${TEAM_NAMES[team]} Takımı Hücuma Geçti!`);
      this.sounds.play("tomove");
    } else if (type === "heal") {
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].col === team) {
          this.people[i].hp = this.people[i].mhp;
          this.people[i].levelupFrame = 1;
        }
      }
      this.triggerEmojiForTeam(team, "🏥");
      this.setStatusMsg(`🏥 ${TEAM_NAMES[team]} Takımı Can Yeniledi!`);
      this.sounds.play("select");
    }
  }

  triggerEmojiForTeam(team, emoji) {
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD && this.people[i].col === team) {
        this.people[i].activeEmoji = emoji;
        this.people[i].emojiTimer = 45;
      }
    }
  }

  updateOnlineTimerUI() {
    if (typeof document === "undefined") return;
    const timerEl = document.getElementById("hud-online-timer");
    if (!timerEl) return;

    if (this.isOnlineMatch && this.multiplayerManager?.roomData?.startedAt) {
      timerEl.style.display = "inline-flex";
      const startedAt = this.multiplayerManager.roomData.startedAt;
      const elapsedMs = Date.now() - startedAt;
      const totalMatchMs = 15 * 60 * 1000; // 15 minutes limit
      const remainingMs = Math.max(0, totalMatchMs - elapsedMs);

      const mins = Math.floor(remainingMs / 60000);
      const secs = Math.floor((remainingMs % 60000) / 1000);
      const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      
      timerEl.textContent = `⏱️ MAÇ SÜRESİ: ${formatted}`;

      const onlineStatusEl = document.getElementById("hud-online-status");
      if (onlineStatusEl) {
        onlineStatusEl.style.display = "inline-flex";
        onlineStatusEl.textContent = `🟢 CANLI`;
      }

      if (remainingMs <= 5 * 60 * 1000) {
        let minsLeft = remainingMs / 60000;
        this.lateGameBuffMult = 1 + ((5 - minsLeft) / 5); 
        this.tickInterval = 1000 / (18 * this.gameSpeedMult * this.lateGameBuffMult);
        if (!this.lateGameNotified) {
          this.lateGameNotified = true;
          this.setStatusMsg("⚠️ SON 5 DAKİKA! OYUNCULAR HIZLANIP GÜÇLENİYOR!");
          this.sounds.play("message");
        }
      } else {
        this.lateGameBuffMult = 1.0;
        this.lateGameNotified = false;
        this.tickInterval = 1000 / (18 * this.gameSpeedMult);
      }
    } else {
      timerEl.style.display = "none";
      const onlineStatusEl = document.getElementById("hud-online-status");
      if (onlineStatusEl) onlineStatusEl.style.display = "none";
      
      this.lateGameBuffMult = 1.0;
    }
  }

  async leaveOnlineMatch() {
    if (this.multiplayerManager) {
      await this.multiplayerManager.leaveRoom();
    }
    this.isOnlineMatch = false;
    this.multiplayerManager = null;
    this.setStatusMsg("🤖 Çevrimiçi maçtan ayrıldınız. Birlikleriniz BOT olarak devam ediyor.");
    this.startDemoSimulation();
  }

  addDamageText(x, y, text, color) {
    this.damageTexts.push({
      x: x + (this.getRandom() * 12 - 6),
      y: y - 20,
      text: text,
      color: color,
      timer: 22
    });
  }

  addHitEffect(x, y, isCrit = false) {
    const particleCount = isCrit ? 12 : 8;
    const particles = [];
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 / particleCount) * i + (this.getRandom() * 0.4 - 0.2);
      const speed = (isCrit ? 4.5 : 2.8) + this.getRandom() * 2;
      particles.push({
        x: 0,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        color: isCrit ? (i % 2 === 0 ? "#fbbf24" : "#f59e0b") : (i % 2 === 0 ? "#ef4444" : "#38bdf8"),
        size: isCrit ? (3.5 + this.getRandom() * 2) : (2 + this.getRandom() * 1.5)
      });
    }

    this.hitEffects.push({
      x,
      y,
      isCrit,
      timer: 16,
      maxTimer: 16,
      slashAngle: (this.getRandom() * 0.6 - 0.3) - Math.PI / 4,
      particles
    });
  }

  appearPeople(pn, cx, cy, col, isCaptain = false) {
    let bx = this.player[col].basex;
    let by = this.player[col].basey;
    let doorSx = bx * 4 + 2;
    let doorSy = by * 4 + 2;

    if (this.smap[doorSy][doorSx].pn < 0) {
      cx = doorSx;
      cy = doorSy;
    }

    this.smap[cy][cx].pn = pn;
    const p = this.people[pn];
    p.stat = PS_STAND;
    p.cx = cx;
    p.cy = cy;
    p.cnt = 10 + this.getRandom() * 20;
    p.dir = Math.floor(this.getRandom() * 4);
    p.pickup = 0;
    p.role = Math.floor(this.getRandom() * 3);
    p.isUserOrdered = false;

    p.isCaptain = isCaptain;
    p.captainName = isCaptain ? this.captainConfig.name : "";
    p.captainAcc = isCaptain ? this.captainConfig.acc : "";

    let baseHp = SPEC_HP[col];
    let basePunch = SPEC_PUNCH[col];

    if (isCaptain) {
      if (this.captainConfig.perk === "hp") baseHp += 15;
      if (this.captainConfig.perk === "power") basePunch += 3;
    }

    if (p.role === 1) {
      baseHp += 10;
      basePunch += 2;
    }

    p.hp = p.mhp = baseHp;
    p.punch = basePunch;
    p.lev = 0;
    p.kills = 0;
    p.rank = isCaptain ? 1 : 0;
    p.col = col;
    p.x = cx * 12 - cy * 12;
    p.y = cy * 6 + cx * 6;
    p.pat = 10;
    p.levelupFrame = 1;
    p.activeEmoji = null;
    p.emojiTimer = 0;

    this.player[col].people_cnt++;
    if (this.isInside(p.x, p.y)) this.sounds.play("message");
  }

  addPeople(col, isCaptain = false) {
    if (this.player[col].exist === 0) return;
    if (this.player[col].people_cnt >= this.maxPopPerTeam) return;

    let freePn = -1;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat === 0) {
        freePn = i;
        break;
      }
    }
    if (freePn < 0) return;

    let validSpots = [];

    // Collect spawn spots ONLY around castles owned by team col
    for (let c = 0; c < 4; c++) {
      let isOwnedByCol = (this.player[c] && this.player[c].exist && (this.player[c].ownerCol === col || (this.player[c].ownerCol === undefined && c === col)));
      if (isOwnedByCol) {
        let bx = this.player[c].basex;
        let by = this.player[c].basey;
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            let sx = bx * 4 + j;
            let sy = by * 4 + i;
            if (sx >= 0 && sx < SSIZE && sy >= 0 && sy < SSIZE && this.smap[sy][sx].pn < 0) {
              validSpots.push({ cx: sx, cy: sy });
            }
          }
        }
      }
    }

    if (validSpots.length === 0) return;
    let r = Math.floor(this.getRandom() * validSpots.length);
    this.appearPeople(freePn, validSpots[r].cx, validSpots[r].cy, col, isCaptain);
  }

  checkAddPeople() {
    let spawnMult = (5 / this.spawnRateSec);

    // Each owned castle grants spawn counter progress to its controlling team
    for (let c = 0; c < 4; c++) {
      if (this.player[c] && this.player[c].exist) {
        let ownerCol = this.player[c].ownerCol !== undefined ? this.player[c].ownerCol : c;
        if (ownerCol >= 0 && ownerCol < 4 && this.player[ownerCol] && this.player[ownerCol].exist) {
          let castleBonus = 3.0;
          this.player[ownerCol].appear_cnt += castleBonus * spawnMult;
        }
      }
    }

    for (let i = 0; i < (this.teamCount || 4); i++) {
      if (this.player[i].exist !== 0) {
        if (this.player[i].appear_cnt > (SPEC_APPEAR_BASE[i] || 250)) {
          this.player[i].appear_cnt -= (SPEC_APPEAR_BASE[i] || 250);
          this.addPeople(i);
        }
      }
    }
  }

  update() {
    if (this.state !== "PLAYING" && this.state !== "TITLE_DEMO") return;

    if (this.state === "TITLE_DEMO") {
      this.demoAngle = (this.demoAngle || 0) + 0.0025;
      this.stageX = (this.logicalW / 2) + Math.cos(this.demoAngle) * 90;
      this.stageY = (this.logicalH / 2 - 140) + Math.sin(this.demoAngle * 0.7) * 45;
    }

    for (let key in this.abilityCooldowns) {
      if (this.abilityCooldowns[key] > 0) this.abilityCooldowns[key]--;
    }
    if (this.activeBuffs.frenzyTimer > 0) this.activeBuffs.frenzyTimer--;
    if (this.activeBuffs.shieldTimer > 0) this.activeBuffs.shieldTimer--;
    if (this.cursor.visible) {
      this.cursor.timer--;
      if (this.cursor.timer <= 0) this.cursor.visible = false;
    }
    this.updateAbilityButtonsUI();

    EventManager.updateSchoolBell(this);
    EventManager.updateCrateDrop(this);
    BaseManager.updateArcherTowers(this);
    this.peopleAction();
    this.comOrders();
    this.checkAddPeople();
    this.updateTerritoryBarUI();
    this.updateOnlineTimerUI();

    if (this.isOnlineMatch && this.multiplayerManager && this.multiplayerManager.isHost) {
      if (!this.syncTicker) this.syncTicker = 0;
      this.syncTicker++;
      if (this.syncTicker > 120) { // Sync every ~6-7 seconds
        this.syncTicker = 0;
        this.broadcastStateSync();
      }
    }
  }

  broadcastStateSync() {
    let syncData = [];
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD) {
        let sd = {
          i: i,
          s: this.people[i].stat,
          x: Math.floor(this.people[i].x),
          y: Math.floor(this.people[i].y),
          hp: Math.floor(this.people[i].hp),
          mhp: this.people[i].mhp,
          c: this.people[i].col,
          r: this.people[i].role,
          rnk: this.people[i].rank,
          t: this.people[i].target_pn
        };
        if (this.people[i].isCaptain) {
          sd.ic = 1;
          sd.cn = this.people[i].captainName;
          sd.ca = this.people[i].captainAcc;
        }
        syncData.push(sd);
      }
    }
    this.multiplayerManager.sendStateSync(syncData);
  }

  applyStateSync(syncData) {
    if (!this.isOnlineMatch || this.multiplayerManager?.isHost || !syncData) return;
    let aliveIds = new Set();
    syncData.forEach(data => {
      aliveIds.add(data.i);
      const p = this.people[data.i];
      if (p.stat <= PS_DEAD && data.s > PS_DEAD) {
        p.cx = Math.floor(data.x / 12);
        p.cy = Math.floor(data.y / 6);
      }
      p.stat = data.s;
      p.x = data.x;
      p.y = data.y;
      p.hp = data.hp;
      if (data.mhp) p.mhp = data.mhp;
      p.col = data.c;
      if (data.t !== undefined) p.target_pn = data.t;
      if (data.r !== undefined) p.role = data.r;
      if (data.rnk !== undefined) p.rank = data.rnk;
      if (data.ic) {
        p.isCaptain = true;
        p.captainName = data.cn || p.captainName;
        p.captainAcc = data.ca || p.captainAcc;
      }
    });
    
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD && !aliveIds.has(i)) {
        this.people[i].stat = PS_DEAD;
      }
    }
  }

  updateTerritoryBarUI() {
    if (typeof document === "undefined") return;
    this.uiThrottleTick = (this.uiThrottleTick || 0) + 1;
    if (this.uiThrottleTick % 6 !== 0) return;

    let counts = [0, 0, 0, 0];
    let totalArea = 0;

    for (let i = 0; i < this.areaMax; i++) {
      let col = this.area[i].col;
      if (col >= 0 && col < 4) counts[col]++;
      totalArea++;
    }
    if (totalArea === 0) totalArea = 1;

    const teamKeys = ["black", "green", "yellow", "purple"];
    teamKeys.forEach((key, idx) => {
      let seg = document.getElementById(`bar-${key}`);
      if (seg) {
        let isTeamActive = idx < (this.teamCount || 4);
        seg.style.display = isTeamActive ? "block" : "none";
        seg.style.width = isTeamActive ? `${(counts[idx] / totalArea) * 100}%` : "0%";
      }
    });

    // Update Top-Left Live Team Population Counters (Adam Sayısı)
    let popCounts = [0, 0, 0, 0];
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i] && this.people[i].stat > PS_DEAD) {
        let col = this.people[i].col;
        if (col >= 0 && col < 4) popCounts[col]++;
      }
    }

    const onlinePlayersMap = {};
    if (this.isOnlineMatch && this.multiplayerManager?.roomData?.players) {
      Object.values(this.multiplayerManager.roomData.players).forEach(p => {
        onlinePlayersMap[p.team] = p;
      });
    }

    teamKeys.forEach((key, idx) => {
      let popVal = document.getElementById(`pop-count-${key}`);
      let popBadge = document.getElementById(`pop-badge-${key}`);
      let popName = document.getElementById(`pop-name-${key}`);

      if (popVal) {
        popVal.textContent = `${popCounts[idx]} 👤`;
      }
      if (popName) {
        if (this.isOnlineMatch) {
          const onlinePlayer = onlinePlayersMap[idx];
          if (onlinePlayer) {
            const isMe = this.multiplayerManager?.user?.uid === onlinePlayer.uid;
            popName.textContent = `${onlinePlayer.isHost ? '👑' : '👤'} ${onlinePlayer.name}${isMe ? ' (Siz)' : ''}`;
          } else {
            popName.textContent = `🤖 BOT (${TEAM_NAMES[idx]})`;
          }
        } else {
          popName.textContent = idx === this.userCol ? `${TEAM_NAMES[idx]} (Siz)` : TEAM_NAMES[idx];
        }
      }
      if (popBadge) {
        let isTeamActive = idx < (this.teamCount || 4);
        popBadge.style.display = isTeamActive ? "inline-flex" : "none";
      }
    });
  }

  peopleAction() {
    for (let i = 0; i < PMAX; i++) {
      const p = this.people[i];
      switch (p.stat) {
        case PS_STAND:
          p.cnt--;
          if (p.cnt < 0) this.startSit(i);
          break;
        case PS_SIT:
          this.sitting(i);
          break;
        case PS_WALK:
          this.walking(i);
          break;
        case PS_WAIT:
          p.cnt--;
          if (p.cnt < 0) this.startTurn(i);
          break;
        case PS_FIGHT:
          this.fighting(i);
          break;
        case PS_DEAD:
          this.dying(i);
          break;
      }

      if (p.stat > PS_DEAD && p.role === 2) {
        for (let j = 0; j < PMAX; j++) {
          if (j !== i && this.people[j].stat > PS_DEAD && this.people[j].col === p.col) {
            let dist = Math.abs(this.people[j].cx - p.cx) + Math.abs(this.people[j].cy - p.cy);
            if (dist <= 3 && this.people[j].hp < this.people[j].mhp) {
              this.people[j].hp = Math.min(this.people[j].mhp, this.people[j].hp + 0.1);
            }
          }
        }
      }

      if (this.activeCrate && p.stat > PS_DEAD) {
        if (p.bx === this.activeCrate.bx && p.by === this.activeCrate.by) {
          p.hp = Math.min(p.mhp + 5, p.hp + 10);
          p.levelupFrame = 1;
          this.addDamageText(p.x, p.y, "📦 +10 HP & ŞİFA!", "#10b981");
          this.sounds.play("message");
          this.activeCrate = null;
        }
      }

      if (p.stat > PS_DEAD && p.stat !== PS_FIGHT) {
        for (let c = 0; c < 4; c++) {
          if (c !== p.col && this.player[c] && this.player[c].exist) {
            let cbx = this.player[c].basex * 4 + 2;
            let cby = this.player[c].basey * 4 + 2;
            let dist = Math.abs(p.cx - cbx) + Math.abs(p.cy - cby);
            if (dist <= 3) {
              if (!p.castleAttackTimer || p.castleAttackTimer <= 0) {
                p.castleAttackTimer = 25;
                let dmg = Math.max(2, Math.floor(p.punch * 1.2));
                if (p.col === this.userCol && this.activeBuffs.frenzyTimer > 0) dmg += 2;
                this.damageCastle(c, p.col, dmg);
              } else {
                p.castleAttackTimer--;
              }
              break;
            }
          }
        }
      }
    }
  }

  startStand(pn) {
    const p = this.people[pn];
    p.stat = PS_STAND;
    p.cnt = 20 + this.getRandom() * 30;
    p.hc = 0;
    p.pat = 10;
    p.x = p.cx * 12 - p.cy * 12;
    p.y = p.cy * 6 + p.cx * 6;
    p.donothing = 0;
  }

  findNearbyTeammateInCombat(pn, maxDistTiles = 5) {
    const p = this.people[pn];
    let pbx = Math.floor(p.cx / 4);
    let pby = Math.floor(p.cy / 4);

    let bestEnemyPn = -1;
    let minDistance = 999;

    for (let j = 0; j < PMAX; j++) {
      if (j !== pn && this.people[j].stat > PS_DEAD && this.people[j].col === p.col) {
        let fbx = Math.floor(this.people[j].cx / 4);
        let fby = Math.floor(this.people[j].cy / 4);
        let tileDist = Math.max(Math.abs(fbx - pbx), Math.abs(fby - pby));

        if (tileDist <= maxDistTiles) {
          let targetPn = this.people[j].target_pn;
          if (this.people[j].stat === PS_FIGHT && targetPn >= 0 && this.people[targetPn] && this.people[targetPn].stat > PS_DEAD && this.people[targetPn].col !== p.col) {
            if (tileDist < minDistance) {
              minDistance = tileDist;
              bestEnemyPn = targetPn;
            }
          }
        }
      }
    }
    return bestEnemyPn;
  }

  findNearbyPaintableArea(pn, maxDist = 1) {
    const p = this.people[pn];
    let pbx = Math.floor(p.cx / 4);
    let pby = Math.floor(p.cy / 4);

    // AI bots actively search up to 10 tiles for territories to paint!
    if (!this.isTeamHuman(p.col) && maxDist <= 1) {
      maxDist = 10;
    }

    let nearestArea = null;
    let minDistance = 999;

    for (let i = 0; i < this.areaMax; i++) {
      const a = this.area[i];
      if (a.areatype >= 2 && a.col !== p.col) {
        let dx = Math.abs(a.bx - pbx);
        let dy = Math.abs(a.by - pby);
        let dist = Math.max(dx, dy); // Tile distance
        if (dist <= maxDist && dist < minDistance) {
          minDistance = dist;
          nearestArea = a;
        }
      }
    }
    return nearestArea;
  }

  startSit(pn) {
    const p = this.people[pn];
    p.isUserOrdered = false;

    let pbx = Math.floor(p.cx / 4);
    let pby = Math.floor(p.cy / 4);
    let currentAreaNum = this.bmap[pby] && this.bmap[pby][pbx] ? this.bmap[pby][pbx].n : -1;

    // 1. HELP TEAMMATE IN COMBAT: If a teammate within 5 tiles is fighting an enemy, rush to assist!
    let assistEnemyPn = this.findNearbyTeammateInCombat(pn, 5);
    if (assistEnemyPn >= 0) {
      this.startWalk(pn, 0, 0, assistEnemyPn, false);
      return;
    }

    // 2. If unit is ALREADY standing on an unpainted/enemy territory, SIT DOWN and paint it!
    if (currentAreaNum >= 0 && this.area[currentAreaNum] && this.area[currentAreaNum].areatype >= 2 && this.area[currentAreaNum].col !== p.col) {
      p.stat = PS_SIT;
      p.cnt = 35 + Math.floor(this.getRandom() * 15);
      p.pat = 13 + Math.floor(this.getRandom() * 3);
      p.bx = pbx;
      p.by = pby;
      p.area_num = currentAreaNum;
      return;
    }

    // 3. Only walk to a nearby paintable territory
    let searchDist = this.isTeamHuman(p.col) ? 1 : 10;
    let nearbyArea = this.findNearbyPaintableArea(pn, searchDist);
    if (nearbyArea && (nearbyArea.bx !== pbx || nearbyArea.by !== pby)) {
      this.startWalk(pn, nearbyArea.bx, nearbyArea.by, -1, false);
      return;
    }

    if (!this.isTeamHuman(p.col)) {
      let bestTarget = -1;
      let bestDist = 999;
      for (let i = 0; i < PMAX; i++) {
        if (i !== pn && this.people[i].stat > PS_DEAD && this.people[i].col !== p.col) {
          let dist = Math.abs(this.people[i].cx - p.cx) + Math.abs(this.people[i].cy - p.cy);
          if (dist <= 10) {
            if (!(!this.isTeamHuman(p.col) && this.top >= 0 && p.col !== this.top && this.people[i].col !== this.top)) {
              if (dist < bestDist) {
                bestDist = dist;
                bestTarget = i;
              }
            }
          }
        }
      }

      if (bestTarget >= 0) {
        this.startWalk(pn, 0, 0, bestTarget, false);
        return;
      }
    }

    p.stat = PS_SIT;
    p.cnt = 30 + this.getRandom() * 20;
    p.pat = 13 + Math.floor(this.getRandom() * 3);
    p.bx = pbx;
    p.by = pby;
    p.area_num = currentAreaNum;
  }

  sitting(pn) {
    const p = this.people[pn];
    let n = p.area_num;

    // 1. Interrupt sitting if a teammate within 5 tiles is fighting an enemy!
    let assistEnemyPn = this.findNearbyTeammateInCombat(pn, 5);
    if (assistEnemyPn >= 0) {
      this.startWalk(pn, 0, 0, assistEnemyPn, false);
      return;
    }

    // 2. Interrupt sitting if an enemy unit is nearby!
    for (let i = 0; i < PMAX; i++) {
      if (i !== pn && this.people[i].stat > PS_DEAD && this.people[i].col !== p.col) {
        let dist = Math.abs(this.people[i].cx - p.cx) + Math.abs(this.people[i].cy - p.cy);
        if (dist <= 6) {
          this.startWalk(pn, 0, 0, i, false);
          return;
        }
      }
    }



    if (n >= 0 && this.area[n]) {
      if (this.area[n].areatype >= 2) {
        let col = p.col;
        if (this.area[n].col !== col) {
          let paintRate = 0.8;
          if (p.role === 0) paintRate += 0.533;
          if (this.recessActiveTimer > 0) paintRate *= 1.8;

          this.area[n].val[col] += paintRate;
          
          if (this.area[n].val[col] >= 90) {
            this.area[n].col = col;
            for (let i = 0; i < 6; i++) {
              if (i !== col) this.area[n].val[i] = 0;
            }
            this.checkTop();
            this.checkGameOverCondition();

            p.levelupFrame = 1;
            this.addDamageText(p.x, p.y, "🎨 BÖLGE BOYANDI!", TEAM_COLORS[col]);

            if (!this.isTeamHuman(col) && Math.random() < 0.35) {
              const paintEmojis = ["🎨", "🚩", "💪", "😎", "🏆", "👑", "🔥"];
              p.activeEmoji = paintEmojis[Math.floor(Math.random() * paintEmojis.length)];
              p.emojiTimer = 45;
            }

            if (this.isInside(p.x, p.y)) {
              this.sounds.play("message");
              this.setStatusMsg(`${TEAM_NAMES[col]} Takımı Bölgeyi Ele Geçirdi!`);
            }
          }
        }
      }

      if ((this.area[n].areatype === 1 || this.area[n].areatype === 3) && this.area[n].col === p.col) {
        if (p.hp < p.mhp) {
          p.hp += 0.15;
          if (p.hp > p.mhp) p.hp = p.mhp;
        }
      }
    }

    p.cnt--;
    if (p.cnt < 0) this.startSit(pn);
    p.donothing++;
  }

  comOrders() {
    // Process 12 bot units per tick for responsive and active Bot AI
    for (let attempt = 0; attempt < 12; attempt++) {
      this.pnCom = (this.pnCom + 1) % PMAX;
      let pn = this.pnCom;
      const p = this.people[pn];

      if (p.stat <= PS_DEAD || p.isUserOrdered || this.isTeamHuman(p.col)) continue;

      // Random mood emoji expression for AI bots
      if (this.getRandom() < 0.05) {
        const botEmojis = ["😎", "🫡", "😜", "💪", "🏃", "🎯", "👻", "👑", "🥊"];
        p.activeEmoji = botEmojis[Math.floor(this.getRandom() * botEmojis.length)];
        p.emojiTimer = 45;
      }

      if (p.stat !== PS_SIT && p.stat !== PS_STAND) continue;
      if (p.donothing < 5) continue;

      let col = p.col;

      // 1. Supply Crate Race
      if (this.activeCrate && this.getRandom() < 0.5) {
        this.startWalk(pn, this.activeCrate.bx, this.activeCrate.by, -1, false);
        p.donothing = 0;
        continue;
      }

      // 2. Castle Siege Raids: Target enemy castles!
      let nearestEnemyCastle = -1;
      let minCastleDist = 999;
      for (let c = 0; c < 4; c++) {
        let castleOwner = (this.player[c] && this.player[c].ownerCol !== undefined) ? this.player[c].ownerCol : c;
        if (castleOwner !== col && this.player[c]) {
          let dist = Math.abs(this.player[c].basex - p.bx) + Math.abs(this.player[c].basey - p.by);
          if (dist < minCastleDist) {
            minCastleDist = dist;
            nearestEnemyCastle = c;
          }
        }
      }

      // 35% chance for AI bots to launch Castle Siege Raids!
      if (nearestEnemyCastle >= 0 && this.getRandom() < 0.35) {
        let cbx = this.player[nearestEnemyCastle].basex;
        let cby = this.player[nearestEnemyCastle].basey;
        this.startWalk(pn, cbx, cby, -1, false);
        p.donothing = 0;
        continue;
      }

      // 3. Combat Support: Target nearby enemy units
      let nearestTargetPn = -1;
      let bestDist = 999;
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].col !== col) {
          let dist = Math.abs(this.people[i].cx - p.cx) + Math.abs(this.people[i].cy - p.cy);
          if (dist <= 10 && dist < bestDist) {
            bestDist = dist;
            nearestTargetPn = i;
          }
        }
      }

      if (nearestTargetPn >= 0) {
        this.startWalk(pn, 0, 0, nearestTargetPn, false);
        p.donothing = 0;
        continue;
      }

      // 4. Active Territory Painting: March to unpainted territories across the map
      let paintableArea = this.findNearbyPaintableArea(pn, 10);
      if (paintableArea) {
        this.startWalk(pn, paintableArea.bx, paintableArea.by, -1, false);
        p.donothing = 0;
        continue;
      }

      p.donothing = 0;
    }
  }

  startWalk(pn, bx, by, t, isUserOrdered = false) {
    const p = this.people[pn];
    p.target_pn = t;
    p.donothing = 0;
    p.isUserOrdered = isUserOrdered;

    if (isUserOrdered && this.isOnlineMatch && this.multiplayerManager && p.col === this.userCol) {
      this.multiplayerManager.sendMoveOrder(pn, bx, by, t);
    }

    if (t < 0) {
      bx = Math.max(0, Math.min(BSIZE - 1, bx));
      by = Math.max(0, Math.min(BSIZE - 1, by));

      if (!this.isValidBoardTile(bx, by)) {
        let bestBx = bx, bestBy = by, minDist = 999;
        for (let i = 0; i < this.areaMax; i++) {
          let dist = Math.abs(this.area[i].bx - bx) + Math.abs(this.area[i].by - by);
          if (dist < minDist) {
            minDist = dist;
            bestBx = this.area[i].bx;
            bestBy = this.area[i].by;
          }
        }
        bx = bestBx;
        by = bestBy;
      }

      p.dest_sx = bx * 4 + Math.floor(this.getRandom() * 4);
      p.dest_sy = by * 4 + Math.floor(this.getRandom() * 4);
    } else {
      let target = this.people[t];
      if (Math.abs(target.cx - p.cx) + Math.abs(target.cy - p.cy) <= 1) {
        this.startFight(pn, t);
        if (target.stat === PS_FIGHT) return;
        target.target_pn = pn;
        if (target.stat <= PS_WALK) return;
        this.startFight(t, pn);
        return;
      }
      p.dest_sx = target.cx;
      p.dest_sy = target.cy;
    }

    p.hc = 0;
    p.pat = Math.floor(this.getRandom() * 10);
    this.startTurn(pn);
  }

  startTurn(pn) {
    const p = this.people[pn];
    let cx = p.cx;
    let cy = p.cy;

    if (p.target_pn >= 0) {
      let t = this.people[p.target_pn];
      p.dest_sx = t.cx;
      p.dest_sy = t.cy;
    }

    this.setDir(pn);

    let dir = p.dir;
    let nx = cx + ADD_X[dir];
    let ny = cy + ADD_Y[dir];
    nx = Math.max(0, Math.min(SSIZE - 1, nx));
    ny = Math.max(0, Math.min(SSIZE - 1, ny));

    p.walkStartX = p.x;
    p.walkStartY = p.y;
    p.walkEndX = nx * 12 - ny * 12;
    p.walkEndY = ny * 6 + nx * 6;

    let speedFactor = 1.0;
    if (p.role === 0) speedFactor *= 1.25;
    if (p.isCaptain && this.captainConfig && this.captainConfig.perk === "speed") speedFactor *= 1.25;
    if (p.col === this.userCol && this.activeBuffs.frenzyTimer > 0) speedFactor *= 1.5;
    if (this.recessActiveTimer > 0) speedFactor *= 1.25;
    p.walkFrames = Math.max(3, Math.round(9 / speedFactor));

    p.stat = PS_WALK;
    p.cnt = 0;

    if (this.smap[cy][cx].pn === pn) this.smap[cy][cx].pn = -1;
    this.smap[ny][nx].pn = pn;
    p.cx = nx;
    p.cy = ny;
    p.hc++;
    p.hx[p.hc] = cx;
    p.hy[p.hc] = cy;
  }

  walking(pn) {
    const p = this.people[pn];

    p.cnt++;
    p.pat++;
    if (p.pat >= 10) p.pat = 0;

    let t = Math.min(1.0, p.cnt / p.walkFrames);
    p.x = p.walkStartX + (p.walkEndX - p.walkStartX) * t;
    p.y = p.walkStartY + (p.walkEndY - p.walkStartY) * t;

    if (p.cnt < p.walkFrames) return;

    p.x = p.walkEndX;
    p.y = p.walkEndY;

    let cx = p.cx;
    let cy = p.cy;

    if (p.target_pn >= 0) {
      let target = this.people[p.target_pn];
      if (target.stat <= PS_DEAD) {
        this.startStand(pn);
        return;
      }
      if (Math.abs(target.cx - cx) + Math.abs(target.cy - cy) <= 1) {
        this.startFight(pn, p.target_pn);
        if (target.stat === PS_FIGHT) return;
        target.target_pn = pn;
        if (target.stat <= PS_WALK) return;
        this.startFight(p.target_pn, pn);
        return;
      }
    } else {
      if (Math.abs(cx - p.dest_sx) <= 1 && Math.abs(cy - p.dest_sy) <= 1) {
        this.startSit(pn);
        return;
      }
    }

    this.startTurn(pn);
  }

  setDir(pn) {
    const p = this.people[pn];
    let dsx = p.dest_sx;
    let dsy = p.dest_sy;
    let cx = p.cx;
    let cy = p.cy;

    let bestDir = -1;
    let minDist = 9999;

    for (let i = 0; i < 4; i++) {
      let nx = cx + ADD_X[i];
      let ny = cy + ADD_Y[i];

      if (nx >= 0 && nx < SSIZE && ny >= 0 && ny < SSIZE) {
        let dist = Math.abs(dsx - nx) + Math.abs(dsy - ny);
        if (this.smap[ny][nx].pn >= 0 && this.smap[ny][nx].pn !== pn) {
          dist += 4;
        }
        if (dist < minDist) {
          minDist = dist;
          bestDir = i;
        }
      }
    }

    if (bestDir >= 0) {
      p.dir = bestDir;
    }
  }

  startWait(pn) {
    const p = this.people[pn];
    p.stat = PS_WAIT;
    p.cnt = 10 + this.getRandom() * 20;
    p.hc = 0;
    p.pat = 10;
  }

  startFight(pn, t) {
    const p = this.people[pn];
    if (p.stat === PS_FIGHT) return;
    p.stat = PS_FIGHT;
    p.fs = 0;
    p.pat = 16;
    p.target_pn = t;
    this.fightDir(pn);

    if (!this.isTeamHuman(p.col) && Math.random() < 0.25) {
      const combatEmojis = ["😡", "🥊", "🔥", "⚔️", "💥", "😈", "⚡"];
      p.activeEmoji = combatEmojis[Math.floor(Math.random() * combatEmojis.length)];
      p.emojiTimer = 45;
    }
  }

  fighting(pn) {
    const p = this.people[pn];
    let t = p.target_pn;
    let target = this.people[t];

    switch (p.fs) {
      case 0:
        if (target.stat !== PS_WALK) {
          p.pat = 17;
          p.cnt = 1;
          p.fs = 1;
        }
        break;
      case 1:
        p.cnt--;
        if (p.cnt < 0) {
          p.pat = 18;
          p.cnt = 1;
          p.fs = 2;
        }
        break;
      case 2:
        p.cnt--;
        if (p.cnt < 0) {
          p.pat = 19;
          p.fs = 3;
          p.cnt = 10;

          if (!this.targetExist(pn, t)) return;
          if (this.getRandom() * 10 < 4) return;

          target.pat = 20;
          target.fs = 3;
          target.cnt = 5;

          let dmg = p.punch;
          if (this.lateGameBuffMult && this.lateGameBuffMult > 1) {
            dmg = Math.floor(dmg * this.lateGameBuffMult);
          }
          if (p.rank > 0) dmg += 2;
          if (p.col === this.userCol && this.activeBuffs.frenzyTimer > 0) dmg += 2;
          if (target.col === this.userCol && this.activeBuffs.shieldTimer > 0) dmg = Math.max(1, Math.floor(dmg * 0.5));

          target.hp -= dmg;

          let isCrit = dmg >= 6;
          this.addHitEffect(target.x, target.y - 14, isCrit);
          this.addDamageText(target.x, target.y, isCrit ? `CRITICAL -${dmg}!` : `-${dmg}`, isCrit ? "#fbbf24" : "#ef4444");

          if (target.hp <= 0) {
            p.kills++;
            this.teamKills[p.col]++;

            if (p.kills >= 2 && p.rank === 0) {
              p.rank = 1;
              p.mhp += 5;
              p.hp = Math.min(p.mhp, p.hp + 5);
              p.levelupFrame = 1;
              this.addDamageText(p.x, p.y, "⭐ KABADAYI EVRİMİ!", "#fbbf24");
              this.sounds.play("message");
            }

            this.startDead(t);
            this.startLevelUp(pn);
            if (this.isInside(target.x, target.y)) this.sounds.play("dead");
            return;
          }

          if (this.isInside(target.x, target.y)) {
            this.sounds.play(isCrit ? "crit" : "punch");
          }

          target.target_pn = pn;
          this.fightDir(t);
          if (target.stat === PS_FIGHT) return;
          this.startFight(p.target_pn, pn);
        }
        break;
      case 3:
        p.cnt--;
        if (p.cnt < 0) {
          if (!this.targetExist(pn, t)) {
            this.startStand(pn);
            return;
          }
          p.pat = 17;
          p.fs = 1;
          p.cnt = 1;
        }
        break;
    }
  }

  fightDir(pn) {
    const p = this.people[pn];
    const target = this.people[p.target_pn];
    let dx = target.cx - p.cx;
    let dy = target.cy - p.cy;
    let dir = 0;
    if (dy > 0) dir = 1;
    if (dx < 0) dir = 2;
    if (dy < 0) dir = 3;
    p.dir = dir;
  }

  targetExist(pn, t) {
    const target = this.people[t];
    if (target.stat <= PS_WALK) return 0;
    const p = this.people[pn];
    let dir = p.dir;
    let tx = p.cx + ADD_X[dir];
    let ty = p.cy + ADD_Y[dir];
    return target.cx === tx && target.cy === ty ? 1 : 0;
  }

  startLevelUp(pn) {
    const p = this.people[pn];
    p.mhp += 1;
    p.hp = Math.min(p.mhp, p.hp + 1);
    p.levelupFrame = 1;
    if (this.isInside(p.x, p.y)) this.sounds.play("message");
  }

  startDead(pn) {
    const p = this.people[pn];
    p.stat = PS_DEAD;
    p.cnt = 10;
    p.fs = 0;
    p.pat = 20;
  }

  dying(pn) {
    const p = this.people[pn];
    switch (p.fs) {
      case 0:
        if (p.cnt <= 0) {
          p.cnt = 3;
          p.pat++;
          if (p.pat >= 23) {
            p.cnt = 12;
            p.fs = 1;
          }
        }
        break;
      case 1:
        p.pat = !(p.cnt % 2) ? 24 : 23;
        if (p.cnt <= 0) {
          p.stat = 0;
          if (this.smap[p.cy][p.cx].pn === pn) this.smap[p.cy][p.cx].pn = -1;
          let col = p.col;
          this.player[col].people_cnt--;
          if (this.player[col].people_cnt <= 0) {
            this.player[col].exist = 0;
            this.onAnnihilated(col);
          }
          this.checkTop();
        }
        break;
    }
    p.cnt--;
  }

  onAnnihilated(col) {
    if (this.state === "TITLE_DEMO") {
      let aliveCnt = 0;
      for (let i = 0; i < (this.teamCount || 4); i++) {
        if (this.player[i].exist) aliveCnt++;
      }
      if (aliveCnt <= 1) {
        this.startDemoSimulation();
      }
      return;
    }

    let aliveCnt = 0;
    for (let i = 0; i < 4; i++) {
      if (this.player[i].exist) aliveCnt++;
    }

    let msg = `${TEAM_NAMES[col]} Takımı Elendi.`;
    if (col === this.userCol) {
      msg = "Kaybettiniz...";
      this.state = "GAMEOVER";
      this.showMatchSummaryModal("KAYBETTİNİZ!", "Tüm öğrencilerin elendi.");
    } else if (aliveCnt === 1 && this.player[this.userCol].exist) {
      msg = "Tebrikler! Oyunu Kazandınız !!";
      this.state = "GAMEOVER";
      this.showMatchSummaryModal("ZAFER!", "Tüm okulu kontrolün altına aldın!");
    }
    this.setStatusMsg(msg);
    this.sounds.play("message");
  }

  showMatchSummaryModal(title, desc) {
    if (this.state === "TITLE_DEMO") return;
    if (typeof document === "undefined") return;
    const titleEl = document.getElementById("modal-title");
    const descEl = document.getElementById("modal-desc");
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;

    let mvpPn = -1;
    let maxKills = -1;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].kills > maxKills) {
        maxKills = this.people[i].kills;
        mvpPn = i;
      }
    }

    let mvpDetails = document.getElementById("mvp-details");
    if (mvpDetails && mvpPn >= 0 && maxKills > 0) {
      let mvpCol = this.people[mvpPn].col;
      let nameStr = this.people[mvpPn].isCaptain ? `👑 ${this.people[mvpPn].captainName}` : `Öğrenci #${mvpPn + 1}`;
      mvpDetails.textContent = `${TEAM_EMOJIS[mvpCol]} ${TEAM_NAMES[mvpCol]} Takımı ${nameStr} (${maxKills} Nakavt ⭐)`;
    } else if (mvpDetails) {
      mvpDetails.textContent = "🏆 Tüm Öğrenciler Kahramanca Mücadele Etti!";
    }

    const bK = document.getElementById("stat-black-kills");
    const gK = document.getElementById("stat-green-kills");
    const yK = document.getElementById("stat-yellow-kills");
    const pK = document.getElementById("stat-purple-kills");

    if (bK) bK.textContent = `${this.teamKills[0]} Nakavt`;
    if (gK) gK.textContent = `${this.teamKills[1]} Nakavt`;
    if (yK) yK.textContent = `${this.teamKills[2]} Nakavt`;
    if (pK) pK.textContent = `${this.teamKills[3]} Nakavt`;

    const modalScreen = document.getElementById("modal-screen");
    if (modalScreen) modalScreen.classList.remove("hidden");
  }

  checkTop() {
    let v = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) v[i] = this.player[i].people_cnt;

    for (let i = 0; i < this.areaMax; i++) {
      if (this.area[i].areatype === 2) {
        let col = this.area[i].col;
        if (col >= 0 && this.player[col].exist) v[col]++;
      }
    }
    v[1] /= 2;

    let total = v[0] + v[1] + v[2] + v[3];
    let topCol = -1;
    for (let i = 0; i < 4; i++) {
      if (v[i] > total * 0.4) topCol = i;
    }
    this.top = topCol;
  }

  comOrders() {
    for (let attempt = 0; attempt < 4; attempt++) {
      this.pnCom = (this.pnCom + 1) % PMAX;
      let pn = this.pnCom;
      const p = this.people[pn];

      if (p.stat <= PS_DEAD || p.isUserOrdered || this.isTeamHuman(p.col)) continue;
      if (p.stat !== PS_SIT && p.stat !== PS_STAND) continue;

      if (p.donothing < 20) continue;

      let col = p.col;

      if (this.activeCrate && this.getRandom() < 0.4) {
        this.startWalk(pn, this.activeCrate.bx, this.activeCrate.by, -1, false);
        p.donothing = 0;
        continue;
      }

      let nearestTargetPn = -1;
      let bestDist = 999;
      let bestHp = 999;
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].col !== col) {
          let dist = Math.abs(this.people[i].cx - p.cx) + Math.abs(this.people[i].cy - p.cy);
          if (dist <= 6 && (dist < bestDist || (dist === bestDist && this.people[i].hp < bestHp))) {
            bestDist = dist;
            bestHp = this.people[i].hp;
            nearestTargetPn = i;
          }
        }
      }

      if (nearestTargetPn >= 0) {
        this.startWalk(pn, 0, 0, nearestTargetPn, false);
        p.donothing = 0;
        continue;
      }

      let destX = 0, destY = 0;
      let minDistance = 999;

      for (let i = 0; i < this.areaMax; i++) {
        let acol = this.area[i].col;
        if (acol !== col) {
          let dist = Math.abs(this.area[i].bx - p.bx) + Math.abs(this.area[i].by - p.by);
          if (dist < minDistance) {
            minDistance = dist;
            destX = this.area[i].bx;
            destY = this.area[i].by;
          }
        }
      }

      if (minDistance < 999) {
        this.startWalk(pn, destX, destY, -1, false);
        p.donothing = 0;
      }
    }
  }

  isInside(px, py) {
    let sx = px * this.cameraZoom + this.stageX;
    let sy = py * this.cameraZoom + this.stageY;
    return sx >= 0 && sx < this.logicalW && sy >= 0 && sy < this.logicalH;
  }

  getPointedPn(msx, msy, flg) {
    let isMobile = (typeof window !== "undefined" && window.innerWidth < 768) || (this.logicalW < 768);
    let radiusX = isMobile ? 28 : 22;
    let minYOffset = isMobile ? 48 : 40;
    let maxYOffset = isMobile ? 22 : 16;

    let pn = -1;
    let maxPy = -999;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD) {
        if (flg === 0 && this.people[i].col === this.userCol) continue;
        if (flg === 1 && this.people[i].col !== this.userCol) continue;
        let px = this.people[i].x;
        let py = this.people[i].y;
        if (py >= maxPy) {
          if (msx >= px - radiusX && msx <= px + radiusX && msy >= py - minYOffset && msy <= py + maxYOffset) {
            pn = i;
            maxPy = py;
          }
        }
      }
    }
    return pn;
  }

  cancelPickup() {
    for (let i = 0; i < PMAX; i++) {
      this.people[i].pickup = 0;
    }
    this.operationStatus = 0;
    this.cursor.visible = false;
    this.arrow.visible = false;
    if (typeof document !== "undefined") {
      const btnCancel = document.getElementById("btn-cancel");
      if (btnCancel) btnCancel.classList.add("hidden");
    }
    this.sounds.play("cancel");
  }

  getPointedCastle(msx, msy) {
    for (let col = 0; col < 4; col++) {
      if (this.player[col]) {
        let ownerCol = (this.player[col].ownerCol !== undefined) ? this.player[col].ownerCol : col;
        if (ownerCol !== this.userCol) {
          let bx = this.player[col].basex;
          let by = this.player[col].basey;
          let px = bx * 48 - by * 48;
          let py = by * 24 + bx * 24;
          // Enlarged castle click hitbox for easy selection/attack ordering
          if (msx >= px - 70 && msx <= px + 70 && msy >= py - 95 && msy <= py + 35) {
            return col;
          }
        }
      }
    }
    return -1;
  }

  damageCastle(enemyCol, attackerCol, damage) {
    if (!this.player[enemyCol]) return;
    let ownerCol = (this.player[enemyCol].ownerCol !== undefined) ? this.player[enemyCol].ownerCol : enemyCol;
    if (ownerCol === attackerCol) return; // Cannot damage friendly/captured castle!

    this.player[enemyCol].hp -= damage;
    let bx = this.player[enemyCol].basex;
    let by = this.player[enemyCol].basey;
    let px = bx * 48 - by * 48;
    let py = by * 24 + bx * 24;

    this.addHitEffect(px, py - 20, true);
    this.addDamageText(px, py - 40, `🏰 -${damage}`, "#ef4444");

    if (this.player[enemyCol].hp <= 0) {
      let previousOwnerCol = ownerCol;

      // Transfer castle ownership to attackerCol
      this.player[enemyCol].ownerCol = attackerCol;
      this.player[enemyCol].hp = 150; // Reset castle HP for new owner
      this.player[enemyCol].mhp = 150;
      this.player[enemyCol].exist = 1; // Castle stays ALIVE permanently under new owner!

      // Repaint ground tile pattern under castle to attackerCol pattern
      this.bmap[by][bx].pat = attackerCol + 1;

      // CONQUEST & TEAM TRANSFER MECHANIC!
      let convertedCount = 0;
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && (this.people[i].col === enemyCol || this.people[i].col === previousOwnerCol)) {
          this.people[i].col = attackerCol; // Convert unit to attacker team!
          this.people[i].pickup = 0;
          this.player[attackerCol].people_cnt++;
          convertedCount++;
        }
      }
      this.player[enemyCol].people_cnt = 0;

      // Transfer controlled territories of defeated team to conqueror team
      for (let a = 0; a < this.areaMax; a++) {
        if (this.area[a].col === enemyCol || this.area[a].col === previousOwnerCol) {
          this.area[a].col = attackerCol;
        }
      }

      this.sounds.play("message");
      let msg = `🏰 ${TEAM_NAMES[previousOwnerCol]} Takımının Kalesi Ele Geçirildi! ${TEAM_NAMES[attackerCol]} Rengine Boyandı! (+${convertedCount} Öğrenci Katıldı)`;
      this.setStatusMsg(msg);

      this.checkTop();
      this.checkGameOverCondition();
    }
  }

  renderCastle(col, bx, by) {
    if (!this.ctx) return;
    let px = bx * 48 - by * 48;
    let py = by * 24 + bx * 24;

    let ownerCol = (this.player[col] && this.player[col].ownerCol !== undefined) ? this.player[col].ownerCol : col;
    let teamCol = TEAM_COLORS[ownerCol];
    let teamEmoji = TEAM_EMOJIS[ownerCol];

    this.ctx.save();

    // 1. Isometric Base Shadow & Team Colored Glowing Ground Ring
    this.ctx.fillStyle = "rgba(0,0,0,0.45)";
    this.ctx.beginPath();
    this.ctx.ellipse(px, py + 10, 38, 19, 0, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.strokeStyle = teamCol;
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.ellipse(px, py + 10, 42, 21, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    let w = 48, h = 42;

    // 2. Castle Stone Wall Body with Team Color Accent Line
    this.ctx.fillStyle = "#1e293b";
    this.ctx.fillRect(px - w/2, py - h, w, h);

    this.ctx.strokeStyle = teamCol;
    this.ctx.lineWidth = 2.5;
    this.ctx.strokeRect(px - w/2, py - h, w, h);

    // 3. Castle Roof Battlements in Conqueror Team Color
    this.ctx.fillStyle = teamCol;
    for (let i = 0; i < 4; i++) {
      this.ctx.fillRect(px - w/2 + i * 12 + 1, py - h - 8, 9, 8);
    }

    // 4. Castle Gate Arch
    this.ctx.fillStyle = "#0f172a";
    this.ctx.beginPath();
    this.ctx.arc(px, py - 4, 10, Math.PI, 0, false);
    this.ctx.rect(px - 10, py - 4, 20, 14);
    this.ctx.fill();
    this.ctx.strokeStyle = teamCol;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // 5. Flag Pole & Flag Banner in Conqueror Team Color
    this.ctx.strokeStyle = "#94a3b8";
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(px, py - h - 8);
    this.ctx.lineTo(px, py - h - 28);
    this.ctx.stroke();

    this.ctx.fillStyle = teamCol;
    this.ctx.beginPath();
    this.ctx.moveTo(px, py - h - 28);
    this.ctx.lineTo(px + 18, py - h - 22);
    this.ctx.lineTo(px, py - h - 16);
    this.ctx.closePath();
    this.ctx.fill();

    let ownedCount = 0;
    for (let i = 0; i < this.areaMax; i++) {
      if (this.area[i].col === ownerCol) ownedCount++;
    }
    if (ownedCount >= 3) {
      this.ctx.font = "14px sans-serif";
      this.ctx.fillText("🏹", px + 20, py - h - 14);
    }

    this.ctx.fillStyle = "#fff";
    this.ctx.font = "bold 12px sans-serif";
    this.ctx.textAlign = "center";
    this.ctx.fillText(teamEmoji, px, py - h + 14);

    // 6. Castle HP Bar Rendering in Conqueror Team Color
    if (this.player[col]) {
      let hp = Math.max(0, this.player[col].hp || 150);
      let mhp = this.player[col].mhp || 150;
      let barW = 56;
      let barH = 6;
      let barX = px - barW / 2;
      let barY = py - h - 38;

      this.ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      this.ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);

      let fillW = Math.floor((hp / mhp) * barW);
      let hpRatio = hp / mhp;
      this.ctx.fillStyle = hpRatio > 0.5 ? "#10b981" : (hpRatio > 0.25 ? "#fbbf24" : "#ef4444");
      this.ctx.fillRect(barX, barY, fillW, barH);

      this.ctx.font = "bold 9px sans-serif";
      this.ctx.fillStyle = "#ffffff";
      this.ctx.textAlign = "center";
      this.ctx.fillText(`🏰 ${Math.ceil(hp)}/${mhp}`, px, barY - 3);
    }

    this.ctx.restore();
  }



  render() {
    if (!this.ctx) return;
    this.ctx.save();
    this.ctx.scale(this.dpr, this.dpr);

    this.ctx.fillStyle = this.theme === "light" ? "#f1f5f9" : "#0a0e17";
    this.ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    if ((this.state !== "PLAYING" && this.state !== "TITLE_DEMO" && this.state !== "GAMEOVER") || !this.assets.loaded) {
      this.ctx.restore();
      return;
    }

    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";

    this.ctx.save();
    this.ctx.translate(Math.floor(this.stageX), Math.floor(this.stageY));
    this.ctx.scale(this.cameraZoom, this.cameraZoom);

    for (let i = 0; i < BSIZE; i++) {
      for (let j = 0; j < BSIZE; j++) {
        let p = this.bmap[i][j].pat;
        let px = j * 48 - i * 48;
        let py = i * 24 + j * 24;

        let tileFrame = 1;
        let areaInfo = null;

        if (p !== 0) {
          let n = this.bmap[i][j].n;
          if (n >= 0 && this.area[n]) {
            areaInfo = this.area[n];
            let areatype = areaInfo.areatype;
            let col = areaInfo.col;

            if (areatype === 1) {
              tileFrame = 7 + col;
            } else if (areatype >= 2) {
              tileFrame = col >= 0 ? 7 + col : 6;
            }
          }
        }

        let img = this.assets.tiles[tileFrame];
        if (img) this.ctx.drawImage(img, px - 48, py - 24);

        if (areaInfo && areaInfo.col >= 0 && areaInfo.areatype >= 2) {
          this.ctx.save();
          this.ctx.fillStyle = TEAM_COLORS[areaInfo.col];
          this.ctx.globalAlpha = 0.38;
          this.ctx.beginPath();
          this.ctx.moveTo(px, py - 24);
          this.ctx.lineTo(px + 48, py);
          this.ctx.lineTo(px, py + 24);
          this.ctx.lineTo(px - 48, py);
          this.ctx.closePath();
          this.ctx.fill();
          this.ctx.strokeStyle = TEAM_COLORS[areaInfo.col];
          this.ctx.globalAlpha = 0.65;
          this.ctx.lineWidth = 1.5;
          this.ctx.stroke();
          this.ctx.restore();
        }

        if (areaInfo && areaInfo.areatype >= 2) {
          for (let col = 0; col < 6; col++) {
            let progress = areaInfo.val[col];
            if (progress > 0 && areaInfo.col !== col) {
              let percent = Math.floor((progress / 90) * 100);
              
              this.ctx.save();
              this.ctx.beginPath();
              this.ctx.arc(px, py, 16, -Math.PI / 2, (-Math.PI / 2) + (percent / 100) * Math.PI * 2);
              this.ctx.strokeStyle = TEAM_COLORS[col];
              this.ctx.lineWidth = 4;
              this.ctx.stroke();

              this.ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
              this.ctx.beginPath();
              this.ctx.arc(px, py, 11, 0, Math.PI * 2);
              this.ctx.fill();

              this.ctx.font = "bold 9px sans-serif";
              this.ctx.fillStyle = "#fbbf24";
              this.ctx.textAlign = "center";
              this.ctx.textBaseline = "middle";
              this.ctx.fillText(`%${percent}`, px, py + 1);
              this.ctx.restore();
            }
          }
        }
      }
    }

    if (this.activeCrate) {
      let cx = this.activeCrate.x;
      let cy = this.activeCrate.y;
      this.ctx.font = "24px sans-serif";
      this.ctx.textAlign = "center";
      this.ctx.fillText("📦", cx, cy - 8);
    }



    for (let col = 0; col < 4; col++) {
      if (this.player[col]) {
        let bx = this.player[col].basex;
        let by = this.player[col].basey;
        this.renderCastle(col, bx, by);
      }
    }

    this.renderList.length = 0;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > 0) {
        let prio = (this.people[i].cy + this.people[i].cx) * SSIZE + this.people[i].cx;
        this.renderList.push({ pn: i, prio: prio });
      }
    }
    this.renderList.sort((a, b) => a.prio - b.prio);

    for (let idx = 0; idx < this.renderList.length; idx++) {
      let pn = this.renderList[idx].pn;
      const p = this.people[pn];

      let charCol = p.col % 4;
      let frameIdx = 1 + charCol * 100 + p.pat + p.dir * 25;
      let img = this.assets.chars[frameIdx];

      if (img) {
        let px = Math.floor(p.x);
        let py = Math.floor(p.y);
        this.ctx.save();

        if (p.rank > 0 || p.isCaptain) {
          this.ctx.translate(px, py);
          this.ctx.scale(1.25, 1.25);
          this.ctx.drawImage(img, -img.width / 2, -img.height + 6);
        } else {
          this.ctx.drawImage(img, px - img.width / 2, py - img.height + 6);
        }
        this.ctx.restore();
      }

      this.ctx.font = "10px sans-serif";
      this.ctx.textAlign = "center";
      this.ctx.fillText(ROLE_EMOJIS[p.role], Math.floor(p.x) + 12, Math.floor(p.y) - 26);

      if (p.isCaptain) {
        this.ctx.font = "12px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.fillText(`👑 ${p.captainAcc}`, Math.floor(p.x), Math.floor(p.y) - 36);

        this.ctx.font = "bold 9px sans-serif";
        this.ctx.fillStyle = "#fbbf24";
        this.ctx.fillText(p.captainName, Math.floor(p.x), Math.floor(p.y) - 48);
      } else if (p.rank > 0) {
        this.ctx.font = "12px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.fillText("⭐", Math.floor(p.x), Math.floor(p.y) - 34);
      } else if (this.isOnlineMatch && this.multiplayerManager?.roomData?.players) {
        const pData = Object.values(this.multiplayerManager.roomData.players).find(pl => pl.team === p.col);
        if (pData) {
          this.ctx.font = "bold 9px sans-serif";
          this.ctx.fillStyle = p.col === this.userCol ? "#a3e635" : "#f87171";
          this.ctx.textAlign = "center";
          this.ctx.fillText(pData.name, Math.floor(p.x), Math.floor(p.y) - 34);
        }
      }

      if (p.pickup) {
        let isScaled = (p.isCaptain || p.rank > 0);
        let rx = isScaled ? 18 : 14;
        let ry = isScaled ? 9 : 7;
        let px = Math.floor(p.x);
        let py = Math.floor(p.y);
        let pulse = (Math.sin(Date.now() / 150) + 1) * 0.5;

        // Ground selection ellipse with glowing ring
        this.ctx.save();
        this.ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
        this.ctx.strokeStyle = "#fbbf24";
        this.ctx.lineWidth = 2.0 + pulse * 1.0;
        this.ctx.beginPath();
        this.ctx.ellipse(px, py + 2, rx + pulse * 2, ry + pulse * 1, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
      }

      if (p.activeEmoji && p.emojiTimer > 0) {
        let floatOffset = (45 - p.emojiTimer) * 0.4;
        let emojiX = Math.floor(p.x);
        let emojiY = Math.floor(p.y) - 52 - floatOffset;

        this.ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        this.ctx.strokeStyle = "#fbbf24";
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(emojiX, emojiY, 13, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.font = "14px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(p.activeEmoji, emojiX, emojiY + 1);

        p.emojiTimer--;
        if (p.emojiTimer <= 0) p.activeEmoji = null;
      }

      if (p.levelupFrame > 0 && p.levelupFrame <= 17) {
        let lvImg = this.assets.levelup[p.levelupFrame];
        if (lvImg) {
          this.ctx.drawImage(lvImg, Math.floor(p.x) - lvImg.width / 2, Math.floor(p.y) - 45);
        }
        p.levelupFrame++;
      }

      if (p.stat > PS_DEAD) {
        let barW = Math.floor(p.hp);
        let bgW = Math.floor(p.mhp);
        let barX = Math.floor(p.x) - Math.floor(bgW / 2);
        let barY = Math.floor(p.y) + 4;

        this.ctx.fillStyle = "rgba(0,0,0,0.85)";
        this.ctx.fillRect(barX - 1, barY - 1, bgW + 2, 4);

        this.ctx.fillStyle = p.col === this.userCol ? "#10b981" : "#ef4444";
        this.ctx.fillRect(barX, barY, Math.max(0, barW), 2);
      }
    }

    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      let dt = this.damageTexts[i];
      dt.y -= 0.6;
      this.ctx.font = "800 12px 'Press Start 2P', monospace";
      this.ctx.fillStyle = dt.color;
      this.ctx.textAlign = "center";
      this.ctx.fillText(dt.text, dt.x, dt.y);

      dt.timer--;
      if (dt.timer <= 0) this.damageTexts.splice(i, 1);
    }

    this.renderHitEffects();

    if (this.rect.visible) {
      this.ctx.strokeStyle = "#3b82f6";
      this.ctx.fillStyle = "rgba(59, 130, 246, 0.25)";
      this.ctx.lineWidth = 1.5;
      this.ctx.fillRect(this.rect.x1, this.rect.y1, this.rect.x2 - this.rect.x1, this.rect.y2 - this.rect.y1);
      this.ctx.strokeRect(this.rect.x1, this.rect.y1, this.rect.x2 - this.rect.x1, this.rect.y2 - this.rect.y1);
    }

    this.ctx.restore();

    this.renderMinimap();

    this.ctx.restore();
  }

  getMinimapRect() {
    let isMobile = this.logicalW < 768;
    let mmW = isMobile ? 105 : 140;
    let mmH = isMobile ? 70 : 90;
    let margin = isMobile ? 8 : 12;
    let mmX = this.logicalW - mmW - margin;
    let mmY = this.logicalH - mmH - margin;
    return { mmX, mmY, mmW, mmH, isMobile };
  }

  renderMinimap() {
    if (!this.ctx) return;
    const { mmX, mmY, mmW, mmH, isMobile } = this.getMinimapRect();
    const scaleFactor = isMobile ? 0.75 : 1.0;

    this.ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    this.ctx.strokeStyle = this.isMinimapDragging ? "#fbbf24" : "rgba(255, 255, 255, 0.25)";
    this.ctx.lineWidth = 2;
    this.ctx.fillRect(mmX, mmY, mmW, mmH);
    this.ctx.strokeRect(mmX, mmY, mmW, mmH);

    this.ctx.fillStyle = "#9ca3af";
    this.ctx.font = `bold ${isMobile ? 8 : 9}px sans-serif`;
    this.ctx.fillText(isMobile ? "HARİTA" : "HARİTA (SÜRÜKLE)", mmX + 6, mmY + (isMobile ? 10 : 12));

    for (let i = 0; i < BSIZE; i++) {
      for (let j = 0; j < BSIZE; j++) {
        let p = this.bmap[i][j].pat;
        if (p !== 0) {
          let mx = mmX + mmW / 2 + (j * 3.5 - i * 3.5) * scaleFactor;
          let my = mmY + (isMobile ? 16 : 22) + (i * 1.75 + j * 1.75) * scaleFactor;
          let col = this.mapPat[p].col;

          this.ctx.fillStyle = col >= 0 ? TEAM_COLORS[col] : "#475569";
          this.ctx.fillRect(mx, my, isMobile ? 3 : 4, isMobile ? 2 : 3);
        }
      }
    }

    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD) {
        let cx = this.people[i].cx;
        let cy = this.people[i].cy;
        let mx = mmX + mmW / 2 + Math.floor((cx - cy) * 0.9);
        let my = mmY + 22 + Math.floor((cy + cx) * 0.45);

        let dotImg = this.assets.dots[this.people[i].col + 1];
        if (dotImg) {
          this.ctx.drawImage(dotImg, mx - 2, my - 2);
        } else {
          this.ctx.fillStyle = TEAM_COLORS[this.people[i].col];
          this.ctx.fillRect(mx - 1, my - 1, 4, 4);
        }
      }
    }

    let camX = (- (this.stageX - this.logicalW / 2)) / 12;
    let camY = (- (this.stageY - this.logicalH / 2)) / 12;
    let vx = mmX + mmW / 2 + camX;
    let vy = mmY + 22 + camY;

    this.ctx.strokeStyle = "#fbbf24";
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(vx - 16, vy - 10, 32, 20);
  }



  checkGameOverCondition() {
    if (this.state === "GAMEOVER") return;

    if (this.state === "TITLE_DEMO") {
      let aliveTeams = [];
      for (let c = 0; c < (this.teamCount || 4); c++) {
        let units = 0;
        for (let i = 0; i < PMAX; i++) {
          if (this.people[i].stat > PS_DEAD && this.people[i].col === c) units++;
        }
        if (units > 0) aliveTeams.push(c);
      }
      if (aliveTeams.length <= 1) {
        this.startDemoSimulation();
      }
      return;
    }

    let tCounts = [0, 0, 0, 0, 0, 0];
    let totalPainted = 0;
    for (let i = 0; i < this.areaMax; i++) {
      let acol = this.area[i].col;
      if (acol >= 0 && acol < 6) {
        tCounts[acol]++;
        totalPainted++;
      }
    }

    const winThreshold = Math.max(16, Math.floor(this.areaMax * 0.80));
    for (let col = 0; col < (this.teamCount || 4); col++) {
      if (tCounts[col] >= winThreshold) {
        this.state = "GAMEOVER";
        if (col === this.userCol) {
          this.setStatusMsg(`🏆 ZAFER! ${TEAM_NAMES[col]} Okulun %${Math.floor((tCounts[col] / this.areaMax) * 100)} Bölgesini Ele Geçirdi!`);
          this.showMatchSummaryModal("ZAFER!", "Harika strateji! Tüm okulu haritada hâkimiyetin altına aldın!");
        } else {
          this.setStatusMsg(`💀 KAYBETTİNİZ! ${TEAM_NAMES[col]} Takımı Okulu Ele Geçirdi.`);
          this.showMatchSummaryModal("KAYBETTİNİZ!", `${TEAM_NAMES[col]} takımı okul haritasının %${Math.floor((tCounts[col] / this.areaMax) * 100)} kısmını kontrol altına aldı.`);
        }
        this.sounds.play("message");
        return;
      }
    }

    let aliveTeams = [];
    for (let c = 0; c < (this.teamCount || 4); c++) {
      let units = 0;
      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].col === c) units++;
      }
      if (units > 0) aliveTeams.push(c);
    }

    if (aliveTeams.length === 1) {
      let winnerCol = aliveTeams[0];
      this.state = "GAMEOVER";
      if (winnerCol === this.userCol) {
        this.setStatusMsg("🏆 ZAFER! Tüm Rakip Takımlar Elendi!");
        this.showMatchSummaryModal("ZAFER!", "Tüm okuldaki rakip öğrencileri saf dışı bıraktın!");
      } else {
        this.setStatusMsg("💀 KAYBETTİNİZ! Takımın Elendi.");
        this.showMatchSummaryModal("KAYBETTİNİZ!", "Tüm öğrencilerin elendi.");
      }
      this.sounds.play("message");
    }
  }

  renderHitEffects() {
    if (!this.ctx || this.hitEffects.length === 0) return;
    for (let i = this.hitEffects.length - 1; i >= 0; i--) {
      const ef = this.hitEffects[i];
      const progress = 1 - (ef.timer / ef.maxTimer);
      const alpha = Math.max(0, 1 - progress);

      this.ctx.save();
      this.ctx.translate(Math.floor(ef.x), Math.floor(ef.y));

      // 1. Expanding Shockwave Ring
      const ringRadius = (ef.isCrit ? 28 : 18) * progress;
      this.ctx.strokeStyle = ef.isCrit ? `rgba(251, 191, 36, ${alpha * 0.95})` : `rgba(56, 189, 248, ${alpha * 0.85})`;
      this.ctx.lineWidth = ef.isCrit ? 3 : 2;
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, Math.max(1, ringRadius), Math.max(1, ringRadius * 0.5), 0, 0, Math.PI * 2);
      this.ctx.stroke();

      // 2. Metin2 Sword Slash Arc Beam
      const slashLen = (ef.isCrit ? 36 : 24) * (1 - Math.abs(progress - 0.3) * 1.5);
      if (slashLen > 0) {
        this.ctx.save();
        this.ctx.rotate(ef.slashAngle);
        const grad = this.ctx.createLinearGradient(-slashLen, 0, slashLen, 0);
        grad.addColorStop(0, "rgba(255, 255, 255, 0)");
        grad.addColorStop(0.5, ef.isCrit ? `rgba(255, 240, 150, ${alpha})` : `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");

        this.ctx.strokeStyle = grad;
        this.ctx.lineWidth = ef.isCrit ? 4.5 : 3;
        this.ctx.lineCap = "round";
        this.ctx.beginPath();
        this.ctx.moveTo(-slashLen, -slashLen * 0.3);
        this.ctx.quadraticCurveTo(0, 0, slashLen, slashLen * 0.3);
        this.ctx.stroke();
        this.ctx.restore();
      }

      // 3. Impact Spark Particles
      ef.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15;

        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = alpha;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, Math.max(0.5, p.size * (1 - progress * 0.6)), 0, Math.PI * 2);
        this.ctx.fill();
      });

      this.ctx.restore();

      ef.timer--;
      if (ef.timer <= 0) {
        this.hitEffects.splice(i, 1);
      }
    }
  }

  updateCameraFromMinimap(mouseX, mouseY) {
    const { mmX, mmY, mmW, mmH, isMobile } = this.getMinimapRect();

    let relX = mouseX - (mmX + mmW / 2);
    let relY = mouseY - (mmY + (isMobile ? 16 : 22));

    this.stageX = this.logicalW / 2 - relX * (isMobile ? 16 : 12);
    this.stageY = this.logicalH / 2 - relY * (isMobile ? 16 : 12);
    this.clampCameraBounds();
  }

  setupEvents() {
    if (typeof document === "undefined" || !this.canvas) return;

    const soundBtn = document.getElementById("btn-sound");
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        let muted = this.sounds.toggleMute();
        soundBtn.textContent = muted ? "🔇" : "🔊";
        this.sounds.play("select");
      });
    }

    const openSettings = () => {
      const sScreen = document.getElementById("settings-screen");
      if (sScreen) sScreen.classList.remove("hidden");
      this.sounds.play("select");
    };

    const btnOpenSettings = document.getElementById("btn-open-settings");
    const btnSettingsHud = document.getElementById("btn-settings-hud");
    const btnCloseSettings = document.getElementById("btn-close-settings");

    if (btnOpenSettings) btnOpenSettings.addEventListener("click", openSettings);
    if (btnSettingsHud) btnSettingsHud.addEventListener("click", openSettings);
    if (btnCloseSettings) btnCloseSettings.addEventListener("click", () => {
      const sScreen = document.getElementById("settings-screen");
      if (sScreen) sScreen.classList.add("hidden");
      this.sounds.play("select");
    });

    const btnOpenCustomizer = document.getElementById("btn-open-customizer");
    if (btnOpenCustomizer) {
      btnOpenCustomizer.addEventListener("click", () => {
        const cScreen = document.getElementById("customizer-screen");
        if (cScreen) cScreen.classList.remove("hidden");
        this.sounds.play("select");
      });
    }

    const btnSaveCustomizer = document.getElementById("btn-save-customizer");
    if (btnSaveCustomizer) {
      btnSaveCustomizer.addEventListener("click", () => {
        let inputName = document.getElementById("captain-name-input").value.trim();
        if (inputName) this.captainConfig.name = inputName;
        const cScreen = document.getElementById("customizer-screen");
        if (cScreen) cScreen.classList.add("hidden");
        this.sounds.play("message");
      });
    }

    document.querySelectorAll(".opt-hat").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-hat").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        let hat = btn.getAttribute("data-hat");
        this.captainConfig.hat = hat;
        const preview = document.getElementById("avatar-preview-emoji");
        if (preview) preview.textContent = hat;
        this.sounds.play("select");
      });
    });

    document.querySelectorAll(".opt-acc").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-acc").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        let acc = btn.getAttribute("data-acc");
        this.captainConfig.acc = acc;
        const badge = document.getElementById("avatar-accessory-badge");
        if (badge) badge.textContent = acc;
        this.sounds.play("select");
      });
    });

    document.querySelectorAll(".opt-perk").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-perk").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.captainConfig.perk = btn.getAttribute("data-perk");
        this.sounds.play("select");
      });
    });

    document.querySelectorAll(".opt-spawn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-spawn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.spawnRateSec = parseInt(btn.getAttribute("data-spawn"));
      });
    });

    document.querySelectorAll(".opt-pop").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-pop").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.maxPopPerTeam = parseInt(btn.getAttribute("data-pop"));
      });
    });

    document.querySelectorAll(".opt-speed").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-speed").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.gameSpeedMult = parseFloat(btn.getAttribute("data-speed"));
        this.tickInterval = 1000 / (18 * this.gameSpeedMult);
      });
    });

    document.querySelectorAll(".opt-teams").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".opt-teams").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.teamCount = parseInt(btn.getAttribute("data-teams")) || 4;
        this.updateFactionCardsVisibility();
        this.sounds.play("select");
        if (this.state === "TITLE_DEMO") {
          this.startDemoSimulation();
        }
      });
    });

    const btnMulti = document.getElementById("btn-multiselect");
    if (btnMulti) {
      btnMulti.addEventListener("click", () => {
        this.boxSelectMode = !this.boxSelectMode;
        btnMulti.classList.toggle("active", this.boxSelectMode);
        this.sounds.play("select");
        if (this.boxSelectMode) {
          this.setStatusMsg("📦 Çoklu Seçim Modu Açık! Sürükleyerek birlikleri seçin.");
        }
      });
    }

    const btnSelectAll = document.getElementById("btn-select-all");
    if (btnSelectAll) {
      btnSelectAll.addEventListener("click", () => {
        this.selectAllUserUnits();
      });
    }

    document.querySelectorAll(".btn-ability").forEach(btn => {
      btn.addEventListener("click", () => {
        let ability = btn.getAttribute("data-ability");
        this.useAbility(ability);
      });
    });

    document.querySelectorAll(".btn-emoji").forEach(btn => {
      btn.addEventListener("click", () => {
        let emoji = btn.getAttribute("data-emoji");
        this.triggerEmojiReaction(emoji);
      });
    });

    document.querySelectorAll(".faction-card").forEach(card => {
      card.addEventListener("click", () => {
        let col = parseInt(card.getAttribute("data-col"));
        if (isNaN(col)) col = 0;
        this.sounds.play("select");
        this.startNewGame(col);
      });
    });

    document.querySelectorAll(".btn-select").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        let card = btn.closest(".faction-card");
        let col = card ? parseInt(card.getAttribute("data-col")) : 0;
        if (isNaN(col)) col = 0;
        this.sounds.play("select");
        this.startNewGame(col);
      });
    });

    this.updateFactionCardsVisibility();

    const btnCancel = document.getElementById("btn-cancel");
    if (btnCancel) {
      btnCancel.addEventListener("click", () => {
        this.cancelPickup();
      });
    }

    const btnQuit = document.getElementById("btn-quit");
    if (btnQuit) {
      btnQuit.addEventListener("click", () => {
        if (this.isOnlineMatch) {
          const confirmLeave = confirm("🚪 Çevrimiçi maçtan ayrılmak istiyor musunuz? Takımınızı BOT devralacak.");
          if (confirmLeave) {
            this.leaveOnlineMatch();
          }
        } else {
          this.startDemoSimulation();
        }
      });
    }

    const btnRestart = document.getElementById("btn-restart");
    if (btnRestart) {
      btnRestart.addEventListener("click", () => {
        this.startDemoSimulation();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") this.isSpaceDown = true;
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") this.isSpaceDown = false;
    });

    this.canvas.addEventListener("mousedown", (e) => this.onPointerDown(e.clientX, e.clientY, true));
    this.canvas.addEventListener("mousemove", (e) => this.onPointerMove(e.clientX, e.clientY));
    this.canvas.addEventListener("mouseup", (e) => this.onPointerUp(e.clientX, e.clientY));
    this.canvas.addEventListener("mouseleave", (e) => this.onPointerUp(e.clientX, e.clientY));

    this.canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      this.sounds.unlockAudioHardware();
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        this.onPointerDown(touch.clientX, touch.clientY, false);
      }
    }, { passive: false });

    this.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        this.onPointerMove(touch.clientX, touch.clientY);
      }
    }, { passive: false });

    this.canvas.addEventListener("touchend", (e) => {
      e.preventDefault();
      const touch = e.changedTouches[0];
      this.onPointerUp(touch.clientX, touch.clientY);
    }, { passive: false });
  }

  updateFactionCardsVisibility() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".faction-card").forEach(card => {
      card.style.display = "flex";
    });
  }

  getCanvasPos(clientX, clientY) {
    if (!this.canvas) return { x: clientX, y: clientY };
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.logicalW / rect.width;
    const scaleY = this.logicalH / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  getStagePos(clientX, clientY) {
    const pos = this.getCanvasPos(clientX, clientY);
    return {
      x: (pos.x - this.stageX) / this.cameraZoom,
      y: (pos.y - this.stageY) / this.cameraZoom
    };
  }

  selectAllUserUnits() {
    let count = 0;
    for (let i = 0; i < PMAX; i++) {
      if (this.people[i].stat > PS_DEAD && this.people[i].col === this.userCol) {
        this.people[i].pickup = 1;
        count++;
      }
    }
    if (count > 0) {
      this.operationStatus = 2;
      if (typeof document !== "undefined") {
        const btnCancel = document.getElementById("btn-cancel");
        if (btnCancel) btnCancel.classList.remove("hidden");
      }
      this.sounds.play("select");
      this.setStatusMsg(`✨ ${count} Birlik Seçildi! Haritaya dokunarak emredin.`);
    } else {
      this.setStatusMsg("⚠️ Sahada seçilecek birliğin yok!");
    }
  }

  onPointerDown(clientX, clientY, isMouse) {
    if (this.state !== "PLAYING") return;
    this.sounds.unlockAudioHardware();

    this.pointerDownX = clientX;
    this.pointerDownY = clientY;
    this.isPointerMoved = false;
    this.pointerDownIsMouse = isMouse;

    const pos = this.getCanvasPos(clientX, clientY);
    const { mmX, mmY, mmW, mmH } = this.getMinimapRect();

    if (pos.x >= mmX && pos.x <= mmX + mmW && pos.y >= mmY && pos.y <= mmY + mmH) {
      this.isMinimapDragging = true;
      this.updateCameraFromMinimap(pos.x, pos.y);
      return;
    }

    const stagePos = this.getStagePos(clientX, clientY);

    if (isMouse || this.boxSelectMode) {
      this.operationStatus = 1;
      this.rect.startX = stagePos.x;
      this.rect.startY = stagePos.y;
      this.rect.endX = stagePos.x;
      this.rect.endY = stagePos.y;
      this.rect.x1 = stagePos.x;
      this.rect.y1 = stagePos.y;
      this.rect.x2 = stagePos.x;
      this.rect.y2 = stagePos.y;
      this.isDraggingCamera = false;
    } else {
      this.isDraggingCamera = true;
      this.dragStartCamX = this.stageX;
      this.dragStartCamY = this.stageY;
      this.dragStartMouseX = clientX;
      this.dragStartMouseY = clientY;
    }
  }

  onPointerMove(clientX, clientY) {
    if (this.state !== "PLAYING") return;
    const pos = this.getCanvasPos(clientX, clientY);

    if (this.isMinimapDragging) {
      this.updateCameraFromMinimap(pos.x, pos.y);
      return;
    }

    let dist = Math.hypot(clientX - this.pointerDownX, clientY - this.pointerDownY);
    if (dist > (this.pointerDownIsMouse ? 6 : 10)) {
      this.isPointerMoved = true;
    }

    const stagePos = this.getStagePos(clientX, clientY);

    if (this.operationStatus === 1 && (this.boxSelectMode || this.isPointerMoved)) {
      this.rect.endX = stagePos.x;
      this.rect.endY = stagePos.y;
      this.rect.x1 = Math.min(this.rect.startX, this.rect.endX);
      this.rect.y1 = Math.min(this.rect.startY, this.rect.endY);
      this.rect.x2 = Math.max(this.rect.startX, this.rect.endX);
      this.rect.y2 = Math.max(this.rect.startY, this.rect.endY);
      this.rect.visible = true;
      return;
    }

    if (this.isDraggingCamera) {
      let dx = clientX - this.dragStartMouseX;
      let dy = clientY - this.dragStartMouseY;
      this.stageX = this.dragStartCamX + dx;
      this.stageY = this.dragStartCamY + dy;
      this.clampCameraBounds();
    }
  }

  onPointerUp(clientX, clientY) {
    if (this.isMinimapDragging) {
      this.isMinimapDragging = false;
      return;
    }

    if (this.operationStatus === 1 && this.rect.visible) {
      this.rect.visible = false;
      this.operationStatus = 0;

      let rectW = Math.abs(this.rect.x2 - this.rect.x1);
      let rectH = Math.abs(this.rect.y2 - this.rect.y1);

      if (rectW > 15 || rectH > 15) {
        for (let i = 0; i < PMAX; i++) this.people[i].pickup = 0;
        let foundSelected = false;

        let padding = (typeof window !== "undefined" && window.innerWidth < 768) ? 40 : 14;
        let x1 = this.rect.x1 - padding;
        let x2 = this.rect.x2 + padding;
        let y1 = this.rect.y1 - padding;
        let y2 = this.rect.y2 + padding;

        for (let i = 0; i < PMAX; i++) {
          if (this.people[i].stat > PS_DEAD && this.people[i].col === this.userCol) {
            let px = this.people[i].x;
            let py = this.people[i].y;
            if (px >= x1 && px <= x2 && py >= y1 && py <= y2) {
              this.people[i].pickup = 1;
              foundSelected = true;
            }
          }
        }

        if (foundSelected) {
          this.sounds.play("select");
          this.operationStatus = 2;
          const stagePos = this.getStagePos(clientX, clientY);
          this.appearCursor(stagePos.x, stagePos.y);
          if (typeof document !== "undefined") {
            const btnCancel = document.getElementById("btn-cancel");
            if (btnCancel) btnCancel.classList.remove("hidden");
          }
        }
        this.isDraggingCamera = false;
        return;
      }
    }

    let wasDragging = this.isPointerMoved;
    this.isDraggingCamera = false;

    if (wasDragging) {
      return; // Was a camera drag or box drag, do not trigger single click actions!
    }

    // Process single TAP / CLICK actions
    const stagePos = this.getStagePos(clientX, clientY);
    let friendlyPn = this.getPointedPn(stagePos.x, stagePos.y, 1);

    if (friendlyPn >= 0 && this.people[friendlyPn].col === this.userCol) {
      for (let i = 0; i < PMAX; i++) this.people[i].pickup = 0;
      this.people[friendlyPn].pickup = 1;
      this.operationStatus = 2;
      if (typeof document !== "undefined") {
        const btnCancel = document.getElementById("btn-cancel");
        if (btnCancel) btnCancel.classList.remove("hidden");
      }
      this.sounds.play("select");
      return;
    }

    let selectedUnits = this.people.filter(p => p.stat > PS_DEAD && p.pickup && p.col === this.userCol);
    if (selectedUnits.length > 0) {
      let enemyCastleCol = this.getPointedCastle(stagePos.x, stagePos.y);
      let targetPn = this.getPointedPn(stagePos.x, stagePos.y, 0);

      if (enemyCastleCol >= 0 && enemyCastleCol !== this.userCol) {
        let cbx = this.player[enemyCastleCol].basex;
        let cby = this.player[enemyCastleCol].basey;
        this.cursor.bx = cbx;
        this.cursor.by = cby;
        this.cursor.x = cbx * 48 - cby * 48;
        this.cursor.y = cby * 24 + cbx * 24;
        this.cursor.visible = true;
        this.cursor.timer = this.cursorTimerMax;
      } else {
        this.appearCursor(stagePos.x, stagePos.y);
      }

      for (let i = 0; i < PMAX; i++) {
        if (this.people[i].stat > PS_DEAD && this.people[i].pickup && this.people[i].col === this.userCol) {
          this.people[i].pickup = 0;
          this.startWalk(i, this.cursor.bx, this.cursor.by, targetPn, true);
        }
      }

      this.operationStatus = 0;
      if (typeof document !== "undefined") {
        const btnCancel = document.getElementById("btn-cancel");
        if (btnCancel) btnCancel.classList.add("hidden");
      }
      this.sounds.play("tomove");
      return;
    }

    this.isDraggingCamera = false;
  }

  appearCursor(msx, msy) {
    let tempY = msy + msx / 2;
    let tempX = msy - msx / 2;
    let bx = Math.floor(tempY / 48);
    let by = Math.floor(tempX / 48);

    this.cursor.bx = bx;
    this.cursor.by = by;
    this.cursor.x = bx * 48 - by * 48;
    this.cursor.y = by * 24 + bx * 24;
    this.cursor.visible = true;
    this.cursor.timer = this.cursorTimerMax;
  }

  appearArrow(pn) {
    const p = this.people[pn];
    this.arrow.x = p.x;
    this.arrow.y = p.y - 32;
    this.arrow.visible = true;
    this.cursor.visible = false;
  }

  loop(currentTime) {
    let deltaTime = currentTime - this.lastTime;
    deltaTime = Math.min(deltaTime, 100);
    this.lastTime = currentTime;
    this.accumulator += deltaTime;

    while (this.accumulator >= this.tickInterval) {
      this.update();
      this.accumulator -= this.tickInterval;
    }

    this.render();
    if (typeof requestAnimationFrame !== "undefined") {
      requestAnimationFrame((t) => this.loop(t));
    }
  }
}
