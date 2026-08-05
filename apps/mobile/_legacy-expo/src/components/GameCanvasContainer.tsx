import React, { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { View, StyleSheet, Text } from "react-native";

export interface GameCanvasContainerRef {
  useAbility: (ability: string) => void;
  sendEmoji: (emoji: string) => void;
  toggleMultiSelect: (active: boolean) => void;
  toggleSound: (isMuted: boolean) => void;
  updateSettings: (settings: { spawnRate: number; maxPop: number; gameSpeed: number }) => void;
  cancelSelection: () => void;
  quitToMenu: () => void;
}

interface GameCanvasContainerProps {
  selectedFaction: number | null;
  captainConfig?: { hat: string; acc: string; perk: string; name: string };
  settings?: { spawnRate: number; maxPop: number; gameSpeed: number };
  onMessage?: (event: any) => void;
}

export const GameCanvasContainer = forwardRef<GameCanvasContainerRef, GameCanvasContainerProps>(
  ({ selectedFaction, captainConfig, settings, onMessage }, ref) => {
    const webViewRef = useRef<any>(null);

    let WebViewComponent: any = null;
    try {
      WebViewComponent = require("react-native-webview").WebView;
    } catch (e) {
      WebViewComponent = null;
    }

    useImperativeHandle(ref, () => ({
      useAbility: (ability: string) => {
        postToWebView({ type: "USE_ABILITY", ability });
      },
      sendEmoji: (emoji: string) => {
        postToWebView({ type: "SEND_EMOJI", emoji });
      },
      toggleMultiSelect: (active: boolean) => {
        postToWebView({ type: "TOGGLE_MULTISELECT", active });
      },
      toggleSound: (isMuted: boolean) => {
        postToWebView({ type: "TOGGLE_SOUND", isMuted });
      },
      updateSettings: (newSettings) => {
        postToWebView({ type: "UPDATE_SETTINGS", settings: newSettings });
      },
      cancelSelection: () => {
        postToWebView({ type: "CANCEL_SELECTION" });
      },
      quitToMenu: () => {
        postToWebView({ type: "QUIT_TO_MENU" });
      },
    }));

    const postToWebView = (msg: any) => {
      if (webViewRef.current) {
        webViewRef.current.postMessage(JSON.stringify(msg));
      }
    };

    useEffect(() => {
      if (selectedFaction !== null) {
        postToWebView({
          type: "START_GAME",
          faction: selectedFaction,
          captainConfig: captainConfig || { hat: "🥋", acc: "🕶️", perk: "speed", name: "Kaptan Ali" },
          settings: settings || { spawnRate: 5, maxPop: 12, gameSpeed: 1.0 },
        });
      }
    }, [selectedFaction]);

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; touch-action: none; }
          html, body { width: 100%; height: 100%; background-color: #090d16; overflow: hidden; position: fixed; }
          #gameCanvas { width: 100vw; height: 100vh; display: block; touch-action: none; }
        </style>
      </head>
      <body>
        <canvas id="gameCanvas"></canvas>
        <script>
          const BSIZE = 16;
          const PMAX = 48;

          const TEAM_NAMES  = ["Siyah", "Yeşil", "Sarı", "Mor"];
          const TEAM_COLORS = ["#334155", "#10b981", "#f59e0b", "#8b5cf6"];
          const ROLE_EMOJIS = ["🏃", "🛡️", "💊"];

          class WebSoundEngine {
            constructor() {
              this.ctx = null;
              this.isMuted = false;
              try {
                if (typeof AudioContext !== "undefined") this.ctx = new AudioContext();
              } catch(e) {}
            }
            playSynth(freq, type = "sine", dur = 0.1) {
              if (this.isMuted || !this.ctx) return;
              try {
                if (this.ctx.state === "suspended") this.ctx.resume();
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, now);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.linearRampToValueAtTime(0.01, now + dur);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + dur);
              } catch(e) {}
            }
            play(name) {
              if (this.isMuted || !this.ctx) return;
              try {
                if (this.ctx.state === "suspended") this.ctx.resume();
                const now = this.ctx.currentTime;
                if (name === "select") this.playSynth(600, "sine", 0.08);
                if (name === "tomove") this.playSynth(440, "triangle", 0.1);
                if (name === "message") this.playSynth(800, "sine", 0.15);
                if (name === "punch" || name === "crit") {
                  const isCrit = name === "crit";
                  const bassOsc = this.ctx.createOscillator();
                  const bassGain = this.ctx.createGain();
                  bassOsc.type = "sine";
                  bassOsc.frequency.setValueAtTime(isCrit ? 240 : 180, now);
                  bassOsc.frequency.exponentialRampToValueAtTime(32, now + (isCrit ? 0.14 : 0.09));
                  bassGain.gain.setValueAtTime(isCrit ? 0.65 : 0.48, now);
                  bassGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.14 : 0.09));
                  bassOsc.connect(bassGain);
                  bassGain.connect(this.ctx.destination);
                  bassOsc.start(now);
                  bassOsc.stop(now + (isCrit ? 0.14 : 0.09));

                  const slashOsc = this.ctx.createOscillator();
                  const slashGain = this.ctx.createGain();
                  const slashFilter = this.ctx.createBiquadFilter();
                  slashOsc.type = "sawtooth";
                  slashOsc.frequency.setValueAtTime(isCrit ? 1500 : 980, now);
                  slashOsc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
                  slashFilter.type = "bandpass";
                  slashFilter.frequency.setValueAtTime(2400, now);
                  slashFilter.Q.setValueAtTime(3.2, now);
                  slashGain.gain.setValueAtTime(isCrit ? 0.55 : 0.38, now);
                  slashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                  slashOsc.connect(slashFilter);
                  slashFilter.connect(slashGain);
                  slashGain.connect(this.ctx.destination);
                  slashOsc.start(now);
                  slashOsc.stop(now + 0.08);

                  if (isCrit) {
                    const critOsc = this.ctx.createOscillator();
                    const critGain = this.ctx.createGain();
                    critOsc.type = "triangle";
                    critOsc.frequency.setValueAtTime(880, now);
                    critOsc.frequency.exponentialRampToValueAtTime(1760, now + 0.16);
                    critGain.gain.setValueAtTime(0.38, now);
                    critGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                    critOsc.connect(critGain);
                    critGain.connect(this.ctx.destination);
                    critOsc.start(now);
                    critOsc.stop(now + 0.16);
                  }
                }
                if (name === "dead") {
                  const osc1 = this.ctx.createOscillator();
                  const gain1 = this.ctx.createGain();
                  osc1.type = "sawtooth";
                  osc1.frequency.setValueAtTime(360, now);
                  osc1.frequency.linearRampToValueAtTime(60, now + 0.3);
                  gain1.gain.setValueAtTime(0.5, now);
                  gain1.gain.linearRampToValueAtTime(0.01, now + 0.3);
                  osc1.connect(gain1);
                  gain1.connect(this.ctx.destination);
                  osc1.start(now);
                  osc1.stop(now + 0.3);
                }
              } catch(e) {}
            }
          }

          class RTSFullEngine {
            constructor() {
              this.canvas = document.getElementById("gameCanvas");
              this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
              this.sounds = new WebSoundEngine();

              this.userCol = 0;
              this.state = "TITLE";
              this.dpr = window.devicePixelRatio || 1;
              this.cameraZoom = 1.3;

              this.stageX = window.innerWidth / 2;
              this.stageY = window.innerHeight / 2 - 40;

              this.spawnRateSec = 5;
              this.maxPopPerTeam = 12;
              this.gameSpeedMult = 1.0;

              this.captainConfig = { hat: "🥋", acc: "🕶️", perk: "speed", name: "Kaptan Ali" };

              this.boxSelectMode = false;
              this.isDragging = false;
              this.dragStartX = 0;
              this.dragStartY = 0;
              this.camStartX = 0;
              this.camStartY = 0;
              this.hasMoved = false;

              this.selectionRect = { startX: 0, startY: 0, endX: 0, endY: 0, visible: false };
              this.targetMarker = { bx: -1, by: -1, visible: false, timer: 0 };
              this.damageTexts = [];
              this.hitEffects = [];
              this.activeCrate = null;
              this.crateDropTimer = 450;
              this.neutralGangs = [
                { id: 0, type: "wizard", name: "🧙‍♂️ Büyücü Çetesi", emoji: "🧙‍♂️", bx: 7, by: 2, col: -1, hp: 35, mhp: 35 },
                { id: 1, type: "warrior", name: "⚔️ Savaşçı Çetesi", emoji: "⚔️", bx: 2, by: 7, col: -1, hp: 45, mhp: 45 },
                { id: 2, type: "ninja", name: "🥷 Suikastçı Çetesi", emoji: "🥷", bx: 13, by: 7, col: -1, hp: 30, mhp: 30 },
                { id: 3, type: "paladin", name: "🛡️ Muhafız Çetesi", emoji: "🛡️", bx: 7, by: 13, col: -1, hp: 50, mhp: 50 }
              ];
              this.bellTimer = 1620;
              this.recessActiveTimer = 0;

              this.teamKills = [0, 0, 0, 0];
              this.principalOwner = -1;

              this.abilityCooldowns = { frenzy: 0, shield: 0, rally: 0, heal: 0 };
              this.activeBuffs = { frenzyTimer: 0, shieldTimer: 0 };

              this.resize();
              window.addEventListener("resize", () => this.resize());
              
              const handleMsg = (data) => {
                try {
                  const msg = typeof data === "string" ? JSON.parse(data) : data;
                  this.handleRNMessage(msg);
                } catch(e) {}
              };
              window.addEventListener("message", (e) => handleMsg(e.data));
              document.addEventListener("message", (e) => handleMsg(e.data));

              this.setupTouchControls();
              this.sendToRN({ type: "ENGINE_READY" });
              this.loop();
            }

            sendToRN(msg) {
              if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                window.ReactNativeWebView.postMessage(JSON.stringify(msg));
              }
            }

            handleRNMessage(msg) {
              if (msg.type === "START_GAME") {
                if (msg.captainConfig) this.captainConfig = msg.captainConfig;
                if (msg.settings) {
                  this.spawnRateSec = msg.settings.spawnRate || 5;
                  this.maxPopPerTeam = msg.settings.maxPop || 12;
                  this.gameSpeedMult = msg.settings.gameSpeed || 1.0;
                }
                this.startNewGame(msg.faction);
              } else if (msg.type === "USE_ABILITY") {
                this.useAbility(msg.ability);
              } else if (msg.type === "SEND_EMOJI") {
                this.triggerEmoji(msg.emoji);
              } else if (msg.type === "TOGGLE_MULTISELECT") {
                this.boxSelectMode = !!msg.active;
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: this.boxSelectMode ? "📦 Çoklu Seçim Modu Açık" : "Tekli Seçim Modu" });
              } else if (msg.type === "TOGGLE_SOUND") {
                this.sounds.isMuted = !!msg.isMuted;
              } else if (msg.type === "UPDATE_SETTINGS" && msg.settings) {
                this.spawnRateSec = msg.settings.spawnRate || 5;
                this.maxPopPerTeam = msg.settings.maxPop || 12;
                this.gameSpeedMult = msg.settings.gameSpeed || 1.0;
              } else if (msg.type === "CANCEL_SELECTION") {
                this.deselectAll();
              }
            }

            resize() {
              if (!this.canvas) return;
              this.canvas.width = window.innerWidth * this.dpr;
              this.canvas.height = window.innerHeight * this.dpr;
              this.stageX = (window.innerWidth * this.dpr) / 2;
              this.stageY = (window.innerHeight * this.dpr) / 2 - 40;
            }

            startNewGame(userCol) {
              this.userCol = userCol;
              this.state = "PLAYING";
              this.teamKills = [0, 0, 0, 0];
              this.principalOwner = -1;
              this.damageTexts = [];
              this.activeCrate = null;
              this.crateDropTimer = 450;
              this.bellTimer = 1620;
              this.recessActiveTimer = 0;
              this.abilityCooldowns = { frenzy: 0, shield: 0, rally: 0, heal: 0 };
              this.activeBuffs = { frenzyTimer: 0, shieldTimer: 0 };

              // Initialize board map (16x16)
              this.bmap = Array.from({ length: BSIZE }, () => Array.from({ length: BSIZE }, () => ({ col: -1, paintVal: [0,0,0,0] })));
              this.bmap[0][0].col = 0;
              this.bmap[0][15].col = 1;
              this.bmap[15][0].col = 2;
              this.bmap[15][15].col = 3;

              // Initialize Units
              this.people = [];
              let pid = 0;
              for (let col = 0; col < 4; col++) {
                let baseHp = col === 2 ? 25 : (col === 1 ? 10 : 20);
                let basePunch = col === 3 ? 5 : 3;

                for (let i = 0; i < 4; i++) {
                  let isCaptain = (i === 0);
                  let hp = baseHp;
                  let punch = basePunch;

                  if (isCaptain && col === this.userCol) {
                    if (this.captainConfig.perk === "hp") hp += 15;
                    if (this.captainConfig.perk === "power") punch += 3;
                  }

                  let startBx = col === 0 || col === 2 ? 1 + (i % 2) : 14 - (i % 2);
                  let startBy = col === 0 || col === 1 ? 1 + Math.floor(i / 2) : 14 - Math.floor(i / 2);

                  this.people.push({
                    id: pid++,
                    col: col,
                    bx: startBx,
                    by: startBy,
                    targetBx: startBx,
                    targetBy: startBy,
                    hp: hp,
                    mhp: hp,
                    punch: punch,
                    role: i % 3,
                    isCaptain: isCaptain,
                    captainName: isCaptain ? (col === this.userCol ? this.captainConfig.name : "Kaptan") : "",
                    isUserOrdered: false,
                    selected: false,
                    isFighting: false,
                    punchAnim: 0,
                    activeEmoji: null,
                    emojiTimer: 0,
                    bounceOffset: Math.random() * Math.PI * 2
                  });
                }
              }

              // Position camera near player base
              let baseBx = userCol === 0 || userCol === 2 ? 2 : 13;
              let baseBy = userCol === 0 || userCol === 1 ? 2 : 13;
              let isoX = (baseBx - baseBy) * 48;
              let isoY = (baseBy + baseBx) * 24;

              this.stageX = (window.innerWidth * this.dpr) / 2 - isoX * this.cameraZoom;
              this.stageY = (window.innerHeight * this.dpr) / 2 - isoY * this.cameraZoom + 40;

              this.sounds.play("message");
              this.sendToRN({
                type: "STATUS_UPDATE",
                statusMsg: TEAM_NAMES[this.userCol] + " Takımı Kaptanı " + (this.captainConfig.name || "") + " Sahada!",
                territoryCounts: this.calcTerritories(),
                totalArea: BSIZE * BSIZE,
                teamKills: this.teamKills
              });
            }

            calcTerritories() {
              let counts = [0, 0, 0, 0];
              for (let r = 0; r < BSIZE; r++) {
                for (let c = 0; c < BSIZE; c++) {
                  if (this.bmap[r][c].col >= 0) counts[this.bmap[r][c].col]++;
                }
              }
              return counts;
            }

            setupTouchControls() {
              const getTouchPos = (e) => {
                const rect = this.canvas.getBoundingClientRect();
                const touch = e.touches ? e.touches[0] : e;
                const mouseX = (touch.clientX - rect.left) * this.dpr;
                const mouseY = (touch.clientY - rect.top) * this.dpr;
                return { mouseX, mouseY };
              };

              const onStart = (e) => {
                const { mouseX, mouseY } = getTouchPos(e);
                this.isDragging = true;
                this.dragStartX = mouseX;
                this.dragStartY = mouseY;
                this.camStartX = this.stageX;
                this.camStartY = this.stageY;
                this.hasMoved = false;

                if (this.boxSelectMode) {
                  this.selectionRect = { startX: mouseX, startY: mouseY, endX: mouseX, endY: mouseY, visible: true };
                }
              };

              const onMove = (e) => {
                if (!this.isDragging) return;
                const { mouseX, mouseY } = getTouchPos(e);
                const dx = mouseX - this.dragStartX;
                const dy = mouseY - this.dragStartY;

                if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                  this.hasMoved = true;
                }

                if (this.boxSelectMode && this.selectionRect.visible) {
                  this.selectionRect.endX = mouseX;
                  this.selectionRect.endY = mouseY;
                } else if (this.hasMoved) {
                  this.stageX = this.camStartX + dx;
                  this.stageY = this.camStartY + dy;
                }
              };

              const onEnd = (e) => {
                if (this.boxSelectMode && this.selectionRect.visible) {
                  this.finishBoxSelect();
                } else if (this.isDragging && !this.hasMoved) {
                  const touch = e.changedTouches ? e.changedTouches[0] : e;
                  const rect = this.canvas.getBoundingClientRect();
                  const mouseX = (touch.clientX - rect.left) * this.dpr;
                  const mouseY = (touch.clientY - rect.top) * this.dpr;
                  this.handleBoardTap(mouseX, mouseY);
                }
                this.isDragging = false;
                this.selectionRect.visible = false;
              };

              this.canvas.addEventListener("mousedown", onStart);
              this.canvas.addEventListener("mousemove", onMove);
              this.canvas.addEventListener("mouseup", onEnd);

              this.canvas.addEventListener("touchstart", (e) => { e.preventDefault(); onStart(e); }, { passive: false });
              this.canvas.addEventListener("touchmove", (e) => { e.preventDefault(); onMove(e); }, { passive: false });
              this.canvas.addEventListener("touchend", (e) => { e.preventDefault(); onEnd(e); }, { passive: false });
            }

            finishBoxSelect() {
              let r = this.selectionRect;
              let x1 = Math.min(r.startX, r.endX);
              let x2 = Math.max(r.startX, r.endX);
              let y1 = Math.min(r.startY, r.endY);
              let y2 = Math.max(r.startY, r.endY);

              let count = 0;
              this.people.forEach(p => {
                if (p.hp > 0 && p.col === this.userCol) {
                  let isoX = (p.bx - p.by) * 48;
                  let isoY = (p.by + p.bx) * 24;
                  let scrX = isoX * this.cameraZoom + this.stageX;
                  let scrY = isoY * this.cameraZoom + this.stageY;

                  if (scrX >= x1 && scrX <= x2 && scrY >= y1 && scrY <= y2) {
                    p.selected = true;
                    count++;
                  } else {
                    p.selected = false;
                  }
                }
              });

              if (count > 0) {
                this.sounds.play("select");
                this.sendToRN({ type: "SELECTION_CHANGE", hasSelection: true });
              }
            }

            deselectAll() {
              this.people.forEach(p => p.selected = false);
              this.sendToRN({ type: "SELECTION_CHANGE", hasSelection: false });
            }

            handleBoardTap(mouseX, mouseY) {
              let stageRelX = (mouseX - this.stageX) / this.cameraZoom;
              let stageRelY = (mouseY - this.stageY) / this.cameraZoom;

              // Exact Isometric Inverse Transformation
              let bx = Math.floor(stageRelY / 48 + stageRelX / 96);
              let by = Math.floor(stageRelY / 48 - stageRelX / 96);

              bx = Math.max(0, Math.min(BSIZE - 1, bx));
              by = Math.max(0, Math.min(BSIZE - 1, by));

              // Check if tapped directly on a player unit
              let tappedUnit = null;
              for (let i = 0; i < this.people.length; i++) {
                let p = this.people[i];
                if (p.hp > 0 && p.col === this.userCol) {
                  if (Math.abs(p.bx - bx) <= 0.8 && Math.abs(p.by - by) <= 0.8) {
                    tappedUnit = p;
                    break;
                  }
                }
              }

              if (tappedUnit) {
                if (!this.boxSelectMode) {
                  this.deselectAll();
                }
                tappedUnit.selected = !tappedUnit.selected;
                this.sounds.play("select");
                let hasSel = this.people.some(p => p.hp > 0 && p.col === this.userCol && p.selected);
                this.sendToRN({ type: "SELECTION_CHANGE", hasSelection: hasSel });
              } else {
                let selectedUnits = this.people.filter(p => p.hp > 0 && p.col === this.userCol && p.selected);
                if (selectedUnits.length > 0) {
                  selectedUnits.forEach(p => {
                    p.targetBx = bx;
                    p.targetBy = by;
                    p.isUserOrdered = true;
                  });
                  this.targetMarker = { bx, by, visible: true, timer: 35 };
                  this.sounds.play("tomove");
                }
              }
            }

            useAbility(type) {
              if (this.state !== "PLAYING") return;
              if (this.abilityCooldowns[type] > 0) return;

              if (type === "frenzy") {
                this.activeBuffs.frenzyTimer = 180;
                this.abilityCooldowns.frenzy = 540;
                this.triggerEmoji("🔥");
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "🔥 ÇILGINLIK AKTİF! Hız & Güç +%50!" });
              } else if (type === "shield") {
                this.activeBuffs.shieldTimer = 180;
                this.abilityCooldowns.shield = 540;
                this.triggerEmoji("🛡️");
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "🛡️ KALKAN AKTİF! Hasar Koruması %50!" });
              } else if (type === "rally") {
                this.abilityCooldowns.rally = 450;
                let userBaseBx = this.userCol === 0 || this.userCol === 2 ? 1 : 14;
                let userBaseBy = this.userCol === 0 || this.userCol === 1 ? 1 : 14;
                this.people.forEach(p => {
                  if (p.hp > 0 && p.col === this.userCol) {
                    p.targetBx = userBaseBx;
                    p.targetBy = userBaseBy;
                    p.isUserOrdered = true;
                  }
                });
                this.triggerEmoji("⚡");
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "⚡ TÜM BİRLİKLER ÜSE ÇAĞRILDI!" });
              } else if (type === "heal") {
                this.abilityCooldowns.heal = 630;
                this.people.forEach(p => {
                  if (p.hp > 0 && p.col === this.userCol) {
                    p.hp = p.mhp;
                    let isoX = (p.bx - p.by) * 48;
                    let isoY = (p.by + p.bx) * 24;
                    this.addDamageText(isoX, isoY, "🏥 ŞİFA!", "#10b981");
                  }
                });
                this.triggerEmoji("🏥");
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "🏥 REVİR: Tüm Canlar Yenilendi!" });
              }
              this.sounds.play("message");
            }

            triggerEmoji(emoji) {
              this.people.forEach(p => {
                if (p.hp > 0 && p.col === this.userCol) {
                  p.activeEmoji = emoji;
                  p.emojiTimer = 50;
                }
              });
            }

            addDamageText(px, py, text, color) {
              this.damageTexts.push({ x: px, y: py - 20, text, color, timer: 28 });
            }

            addHitEffect(px, py, isCrit = false) {
              const particleCount = isCrit ? 12 : 8;
              const particles = [];
              for (let i = 0; i < particleCount; i++) {
                const angle = (Math.PI * 2 / particleCount) * i + (Math.random() * 0.4 - 0.2);
                const speed = (isCrit ? 4.5 : 2.8) + Math.random() * 2;
                particles.push({
                  x: 0,
                  y: 0,
                  vx: Math.cos(angle) * speed,
                  vy: Math.sin(angle) * speed - 0.5,
                  color: isCrit ? (i % 2 === 0 ? "#fbbf24" : "#f59e0b") : (i % 2 === 0 ? "#ef4444" : "#38bdf8"),
                  size: isCrit ? (3.5 + Math.random() * 2) : (2 + Math.random() * 1.5)
                });
              }
              this.hitEffects.push({
                x: px,
                y: py,
                isCrit: isCrit,
                timer: 16,
                maxTimer: 16,
                slashAngle: (Math.random() * 0.6 - 0.3) - Math.PI / 4,
                particles: particles
              });
            }

            updateLogic() {
              if (this.state !== "PLAYING") return;

              // Cooldowns
              for (let k in this.abilityCooldowns) {
                if (this.abilityCooldowns[k] > 0) this.abilityCooldowns[k]--;
              }
              if (this.activeBuffs.frenzyTimer > 0) this.activeBuffs.frenzyTimer--;
              if (this.activeBuffs.shieldTimer > 0) this.activeBuffs.shieldTimer--;

              // School Bell Event
              this.bellTimer--;
              if (this.bellTimer <= 0) {
                this.bellTimer = 1620;
                this.recessActiveTimer = 360;
                this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "🔔 DERS ZİLİ ÇALDI! TENEFFÜS BAŞLADI!" });
                this.sounds.play("message");
              }
              if (this.recessActiveTimer > 0) this.recessActiveTimer--;

              // Supply Crate Drops
              this.crateDropTimer--;
              if (this.crateDropTimer <= 0 && !this.activeCrate) {
                this.crateDropTimer = 450;
                this.activeCrate = { bx: Math.floor(2 + Math.random() * 12), by: Math.floor(2 + Math.random() * 12) };
              }

              // Update Units
              this.people.forEach((p, idx) => {
                if (p.hp <= 0) return;

                if (p.emojiTimer > 0) p.emojiTimer--;
                else p.activeEmoji = null;

                let moveSpeed = 0.04 * (this.gameSpeedMult);
                if (p.role === 0) moveSpeed *= 1.35;
                if (p.col === this.userCol && this.activeBuffs.frenzyTimer > 0) moveSpeed *= 1.5;
                if (this.recessActiveTimer > 0) moveSpeed *= 1.25;

                let dx = p.targetBx - p.bx;
                let dy = p.targetBy - p.by;
                let dist = Math.sqrt(dx * dx + dy * dy);

                if (dist > 0.1) {
                  p.bx += (dx / dist) * moveSpeed;
                  p.by += (dy / dist) * moveSpeed;
                  p.isFighting = false;
                } else {
                  p.bx = p.targetBx;
                  p.by = p.targetBy;
                  p.isUserOrdered = false;

                  // Territory Painting & Neutral Gang Recruitment
                  let curBx = Math.floor(p.bx);
                  let curBy = Math.floor(p.by);

                  if (this.neutralGangs) {
                    this.neutralGangs.forEach(gang => {
                      if (gang.col !== p.col && Math.abs(curBx - gang.bx) <= 1 && Math.abs(curBy - gang.by) <= 1) {
                        gang.col = p.col;
                        let isoX = (gang.bx - gang.by) * 48;
                        let isoY = (gang.by + gang.bx) * 24;
                        this.addDamageText(isoX, isoY - 20, gang.emoji + " KATILDI!", TEAM_COLORS[p.col]);
                        this.sendToRN({ type: "STATUS_UPDATE", statusMsg: gang.emoji + " " + gang.name + " " + TEAM_NAMES[p.col] + " TAKIMINA KATILDI!" });
                        this.sounds.play("message");
                      }
                    });
                  }

                  if (curBx >= 0 && curBx < BSIZE && curBy >= 0 && curBy < BSIZE) {
                    let tile = this.bmap[curBy][curBx];
                    if (tile.col !== p.col) {
                      tile.paintVal[p.col] += 1.2;
                      if (tile.paintVal[p.col] >= 60) {
                        tile.col = p.col;
                        this.sendToRN({ type: "STATUS_UPDATE", territoryCounts: this.calcTerritories() });
                        this.checkGameOverCondition();

                        // Check Principal Room (7,7 - 8,8)
                        if ((curBx === 7 || curBx === 8) && (curBy === 7 || curBy === 8)) {
                          if (this.principalOwner !== p.col) {
                            this.principalOwner = p.col;
                            this.sendToRN({ type: "STATUS_UPDATE", statusMsg: "👑 " + TEAM_NAMES[p.col] + " MÜDÜRÜN ODASINI ELE GEÇİRDİ!" });
                          }
                        }
                      }
                    }
                  }

                  // AI Autonomous Movement
                  if (!p.isUserOrdered && Math.random() < 0.015) {
                    p.targetBx = Math.max(0, Math.min(BSIZE - 1, p.bx + (Math.floor(Math.random() * 5) - 2)));
                    p.targetBy = Math.max(0, Math.min(BSIZE - 1, p.by + (Math.floor(Math.random() * 5) - 2)));
                  }
                }

                // Medic Passive Healing
                if (p.role === 2) {
                  this.people.forEach(other => {
                    if (other.id !== p.id && other.hp > 0 && other.col === p.col) {
                      let od = Math.abs(other.bx - p.bx) + Math.abs(other.by - p.by);
                      if (od <= 2.5 && other.hp < other.mhp) {
                        other.hp = Math.min(other.mhp, other.hp + 0.1);
                      }
                    }
                  });
                }

                // Supply Crate Pickup
                if (this.activeCrate && Math.abs(p.bx - this.activeCrate.bx) <= 0.8 && Math.abs(p.by - this.activeCrate.by) <= 0.8) {
                  p.hp = Math.min(p.mhp + 5, p.hp + 10);
                  let isoX = (p.bx - p.by) * 48;
                  let isoY = (p.by + p.bx) * 24;
                  this.addDamageText(isoX, isoY, "📦 +10 HP!", "#10b981");
                  this.sounds.play("message");
                  this.activeCrate = null;
                }

                // Combat logic
                this.people.forEach((enemy, eIdx) => {
                  if (idx !== eIdx && enemy.hp > 0 && enemy.col !== p.col) {
                    let eDist = Math.abs(enemy.bx - p.bx) + Math.abs(enemy.by - p.by);
                    if (eDist <= 1.2) {
                      p.isFighting = true;
                      p.punchAnim = (p.punchAnim + 1) % 12;

                      if (p.punchAnim === 6) {
                        let dmg = p.punch;
                        if (p.col === this.userCol && this.activeBuffs.frenzyTimer > 0) dmg = Math.ceil(dmg * 1.5);
                        if (enemy.col === this.userCol && this.activeBuffs.shieldTimer > 0) dmg = Math.max(1, Math.floor(dmg * 0.5));

                        enemy.hp -= dmg;
                        let eIsoX = (enemy.bx - enemy.by) * 48;
                        let eIsoY = (enemy.by + enemy.bx) * 24;
                        let isCrit = dmg >= 5;
                        this.addHitEffect(eIsoX, eIsoY - 14, isCrit);
                        this.addDamageText(eIsoX, eIsoY, isCrit ? "CRITICAL -" + dmg + " HP" : "-" + dmg + " HP", isCrit ? "#fbbf24" : "#ef4444");
                        this.sounds.play(isCrit ? "crit" : "punch");

                        if (enemy.hp <= 0) {
                          this.teamKills[p.col]++;
                          this.sounds.play("dead");
                          this.checkGameOverCondition();
                        }
                      }
                    }
                  }
                });
              });
            }

            checkGameOverCondition() {
              if (this.state === "GAMEOVER") return;

              let counts = this.calcTerritories();
              let totalArea = 0;
              for (let key in counts) totalArea += counts[key];

              if (totalArea > 0) {
                const winThreshold = Math.max(10, Math.floor(totalArea * 0.55));
                for (let col = 0; col < 4; col++) {
                  if (counts[col] >= winThreshold) {
                    let isPlayerWin = col === this.userCol;
                    this.state = "GAMEOVER";
                    this.sendToRN({
                      type: "GAME_OVER",
                      title: isPlayerWin ? "🏆 ZAFER!" : "💀 YENİLGİ",
                      desc: isPlayerWin ? ("Okul haritasının %" + Math.floor((counts[col] / totalArea) * 100) + " kısmını kontrolün altına aldın!") : (TEAM_NAMES[col] + " takımı okulu kontrol altına aldı!"),
                      teamKills: this.teamKills
                    });
                    return;
                  }
                }
              }

              let activeTeams = new Set();
              this.people.forEach(p => {
                if (p.hp > 0) activeTeams.add(p.col);
              });

              if (activeTeams.size <= 1) {
                let victorCol = Array.from(activeTeams)[0] !== undefined ? Array.from(activeTeams)[0] : 0;
                let isPlayerWin = victorCol === this.userCol;
                this.state = "GAMEOVER";

                this.sendToRN({
                  type: "GAME_OVER",
                  title: isPlayerWin ? "🏆 ZAFER!" : "💀 YENİLGİ",
                  desc: isPlayerWin ? "Okul bahçesini ve tüm sınıfları ele geçirdin!" : "Diğer takımlar okulu domine etti!",
                  teamKills: this.teamKills
                });
              }
            }

            drawStudentCharacter(p, px, py) {
              const ctx = this.ctx;
              const teamColor = TEAM_COLORS[p.col];
              const bob = p.isFighting ? Math.sin(Date.now() * 0.02) * 4 : Math.sin(Date.now() * 0.005 + p.bounceOffset) * 2;

              ctx.save();
              ctx.translate(px, py + bob);

              // Selection ring & marker
              if (p.selected) {
                ctx.strokeStyle = "#fbbf24";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.ellipse(0, 8, 18, 9, 0, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = "#fbbf24";
                ctx.font = "14px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("⬇️", 0, -42);
              }

              // Shadow
              ctx.fillStyle = "rgba(0,0,0,0.4)";
              ctx.beginPath();
              ctx.ellipse(0, 8, 14, 7, 0, 0, Math.PI * 2);
              ctx.fill();

              // Body / Uniform
              ctx.fillStyle = teamColor;
              ctx.beginPath();
              ctx.roundRect(-9, -16, 18, 16, 4);
              ctx.fill();

              // Belt
              ctx.fillStyle = "#fff";
              ctx.fillRect(-7, -8, 14, 3);

              // Head
              ctx.fillStyle = "#fcd34d";
              ctx.beginPath();
              ctx.arc(0, -22, 9, 0, Math.PI * 2);
              ctx.fill();

              // Eyes
              ctx.fillStyle = "#0f172a";
              ctx.fillRect(-3, -23, 2, 2);
              ctx.fillRect(2, -23, 2, 2);

              // Captain Crown & Accessory
              if (p.isCaptain) {
                ctx.font = "14px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("👑", 0, -34);
              }

              // Role Emoji
              ctx.font = "11px sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(ROLE_EMOJIS[p.role], 12, -26);

              // Emoji reaction overhead
              if (p.activeEmoji) {
                ctx.font = "18px sans-serif";
                ctx.fillText(p.activeEmoji, 0, -48);
              }

              // Health Bar
              let barW = Math.max(0, (p.hp / p.mhp) * 22);
              ctx.fillStyle = "rgba(0,0,0,0.85)";
              ctx.fillRect(-11, 10, 22, 4);
              ctx.fillStyle = p.col === this.userCol ? "#10b981" : "#ef4444";
              ctx.fillRect(-11, 10, barW, 4);

              ctx.restore();
            }

            render() {
              if (!this.ctx) return;
              this.updateLogic();

              this.ctx.fillStyle = "#090d16";
              this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

              if (this.state !== "PLAYING" || !this.bmap) return;

              this.ctx.save();
              this.ctx.translate(this.stageX, this.stageY);
              this.ctx.scale(this.cameraZoom, this.cameraZoom);

              // 1. Isometric Grid & Painted Tiles
              for (let i = 0; i < BSIZE; i++) {
                for (let j = 0; j < BSIZE; j++) {
                  let px = (j - i) * 48;
                  let py = (i + j) * 24;
                  let tile = this.bmap[i][j];

                  let isPrincipal = (i === 7 || i === 8) && (j === 7 || j === 8);
                  this.ctx.fillStyle = tile.col >= 0 ? TEAM_COLORS[tile.col] : (isPrincipal ? "#fbbf24" : "#1e293b");

                  this.ctx.beginPath();
                  this.ctx.moveTo(px, py);
                  this.ctx.lineTo(px + 48, py + 24);
                  this.ctx.lineTo(px, py + 48);
                  this.ctx.lineTo(px - 48, py + 24);
                  this.ctx.closePath();
                  this.ctx.fill();

                  this.ctx.strokeStyle = "rgba(255,255,255,0.12)";
                  this.ctx.lineWidth = 1;
                  this.ctx.stroke();

                  if (isPrincipal && i === 7 && j === 7) {
                    this.ctx.font = "bold 12px sans-serif";
                    this.ctx.fillStyle = "#0f172a";
                    this.ctx.textAlign = "center";
                    this.ctx.fillText("👑 MÜDÜR", px + 24, py + 28);
                  }
                }
              }

              // 2. Supply Crate
              if (this.activeCrate) {
                let cPx = (this.activeCrate.bx - this.activeCrate.by) * 48;
                let cPy = (this.activeCrate.by + this.activeCrate.bx) * 24;
                this.ctx.font = "20px sans-serif";
                this.ctx.textAlign = "center";
                this.ctx.fillText("📦", cPx, cPy + 20);
              }

              // 2.5 Neutral Gang Camps
              if (this.neutralGangs) {
                this.neutralGangs.forEach(gang => {
                  let gPx = (gang.bx - gang.by) * 48;
                  let gPy = (gang.by + gang.bx) * 24;
                  let gangColor = gang.col >= 0 ? TEAM_COLORS[gang.col] : "#94a3b8";

                  this.ctx.save();
                  this.ctx.fillStyle = gang.col >= 0 ? "rgba(16, 185, 129, 0.25)" : "rgba(148, 163, 184, 0.2)";
                  this.ctx.beginPath();
                  this.ctx.ellipse(gPx, gPy + 10, 24, 12, 0, 0, Math.PI * 2);
                  this.ctx.fill();
                  this.ctx.strokeStyle = gangColor;
                  this.ctx.lineWidth = 1.5;
                  this.ctx.stroke();

                  this.ctx.font = "22px sans-serif";
                  this.ctx.textAlign = "center";
                  this.ctx.fillText(gang.emoji, gPx, gPy);

                  this.ctx.font = "bold 9px sans-serif";
                  this.ctx.fillStyle = gangColor;
                  let label = gang.col >= 0 ? (TEAM_NAMES[gang.col] + " " + gang.name) : ("TARAFSIZ " + gang.name);
                  this.ctx.fillText(label, gPx, gPy - 20);
                  this.ctx.restore();
                });
              }

              // 3. Target Command Indicator
              if (this.targetMarker.visible && this.targetMarker.timer > 0) {
                let tPx = (this.targetMarker.bx - this.targetMarker.by) * 48;
                let tPy = (this.targetMarker.by + this.targetMarker.bx) * 24;
                this.ctx.strokeStyle = "#10b981";
                this.ctx.lineWidth = 2.5;
                this.ctx.beginPath();
                this.ctx.ellipse(tPx, tPy + 24, 22, 11, 0, 0, Math.PI * 2);
                this.ctx.stroke();
                this.targetMarker.timer--;
              }

              // 4. Team Castles
              [[0,0,0], [0,15,1], [15,0,2], [15,15,3]].forEach(([bi, bj, col]) => {
                let px = (bj - bi) * 48;
                let py = (bi + bj) * 24;
                this.ctx.fillStyle = "#1e293b";
                this.ctx.fillRect(px - 20, py - 30, 40, 30);
                this.ctx.strokeStyle = TEAM_COLORS[col];
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(px - 20, py - 30, 40, 30);
              });

              // 5. Units
              this.people.forEach(p => {
                if (p.hp > 0) {
                  let px = (p.bx - p.by) * 48;
                  let py = (p.by + p.bx) * 24;
                  this.drawStudentCharacter(p, px, py);
                }
              });

              // 6. Floating Damage Texts
              for (let i = this.damageTexts.length - 1; i >= 0; i--) {
                let dt = this.damageTexts[i];
                dt.y -= 0.6;
                this.ctx.font = "bold 12px sans-serif";
                this.ctx.fillStyle = dt.color;
                this.ctx.textAlign = "center";
                this.ctx.fillText(dt.text, dt.x, dt.y);
                dt.timer--;
                if (dt.timer <= 0) this.damageTexts.splice(i, 1);
              }

              // 7. Hit Effects Particles & Slash Animations
              this.renderHitEffects();

              this.ctx.restore();

              // 8. Box Select Overlay Rectangle
              if (this.selectionRect.visible) {
                let r = this.selectionRect;
                this.ctx.strokeStyle = "#3b82f6";
                this.ctx.fillStyle = "rgba(59, 130, 246, 0.2)";
                this.ctx.lineWidth = 1.5;
                let w = r.endX - r.startX;
                let h = r.endY - r.startY;
                this.ctx.fillRect(r.startX, r.startY, w, h);
                this.ctx.strokeRect(r.startX, r.startY, w, h);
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
                this.ctx.strokeStyle = ef.isCrit ? ("rgba(251, 191, 36, " + (alpha * 0.95) + ")") : ("rgba(56, 189, 248, " + (alpha * 0.85) + ")");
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
                  grad.addColorStop(0.5, ef.isCrit ? ("rgba(255, 240, 150, " + alpha + ")") : ("rgba(255, 255, 255, " + alpha + ")"));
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

            loop() {
              this.render();
              requestAnimationFrame(() => this.loop());
            }
          }

          function initEngine() {
            if (!window.game) {
              window.game = new RTSFullEngine();
            }
          }
          if (document.readyState === "complete" || document.readyState === "interactive") {
            initEngine();
          } else {
            document.addEventListener("DOMContentLoaded", initEngine);
            window.addEventListener("load", initEngine);
          }
          initEngine();
        </script>
      </body>
      </html>
    `;

    const sendStartGameMessage = () => {
      if (selectedFaction !== null) {
        postToWebView({
          type: "START_GAME",
          faction: selectedFaction,
          captainConfig: captainConfig || { hat: "🥋", acc: "🕶️", perk: "speed", name: "Kaptan Ali" },
          settings: settings || { spawnRate: 5, maxPop: 12, gameSpeed: 1.0 },
        });
      }
    };

    useEffect(() => {
      sendStartGameMessage();
      const timer = setTimeout(sendStartGameMessage, 150);
      return () => clearTimeout(timer);
    }, [selectedFaction]);

    if (WebViewComponent) {
      return (
        <View style={styles.container}>
          <WebViewComponent
            ref={webViewRef}
            originWhitelist={["*"]}
            source={{ html: htmlContent }}
            style={styles.webview}
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsInlineMediaPlayback={true}
            onLoadEnd={() => {
              sendStartGameMessage();
            }}
            onMessage={(event: any) => {
              if (onMessage) onMessage(event);
            }}
          />
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.fallbackView}>
          <Text style={styles.fallbackTitle}>🏫 OKUL DÖVÜŞLERİ</Text>
          <Text style={styles.fallbackSub}>Native Engine Active</Text>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#090d16",
  },
  webview: {
    flex: 1,
    backgroundColor: "#090d16",
  },
  fallbackView: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center",
  },
  fallbackTitle: {
    color: "#fbbf24",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 6,
  },
  fallbackSub: {
    color: "#94a3b8",
    fontSize: 12,
  },
});
