# CLAUDE.md - Technical Architecture & Developer Quickstart

This document provides a comprehensive technical overview of **Okul Dövüşleri** for developers and AI assistants.

---

## ⚡ Tech Stack & Core Technologies

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Monorepo Manager** | NPM Workspaces (`apps/*`, `packages/*`) | Package resolution & script orchestration |
| **Web Runtime** | HTML5, Vanilla JavaScript (ES Modules), CSS3 | Edge-to-edge canvas game rendering & glassmorphism UI |
| **Mobile Runtime** | Capacitor v8 (`@capacitor/core`, `@capacitor/ios`) | Native iOS & Android bridge and web runtime host |
| **Game Engine** | Custom Isometric 2D RTS Engine (`packages/core`) | Sub-grid tile pathfinding, unit AI & state loop |
| **Audio Engine** | WebAudio API + HTML5 Audio Fallback | Dynamic synth music generator & real-time SFX buffers |
| **Styling & Fonts** | Custom CSS3 + Google Fonts (`Outfit`, `Press Start 2P`) | Dark mode UI, glassmorphism overlays, animations |

---

## 🛠️ Common Workspace Commands

```bash
# Install all dependencies across all workspaces
npm install

# Run web app dev server (localhost:3000)
npm run dev

# Sync Capacitor mobile app with latest web build
npm run mobile:sync

# Open native iOS project in Xcode
npm run mobile:open
```

---

## 🏛️ Module Architecture Map

### `@okuldovusleri/core` (`packages/core/src/features/`)
- `game-engine/`: Main `GameEngine` class, `AssetManager` image preloader, grid constants (`BSIZE`, `SSIZE`).
- `units/`: `UnitManager` class, student roles (Fighter, Runner, Defender, Medic), combat formulas, captain avatar perk modifiers.
- `bases/`: `BaseManager` class, base tower archers defense system, principal office control mechanics.
- `audio/`: `SoundManager` class, WebAudio oscillator BGM synth, SFX buffer loader & hardware unlock listener.
- `events/`: `EventManager` class, school bell event timer, energy crate drop logic.

### `@okuldovusleri/ui` (`packages/ui/src/features/`)
- `hud/`: Live territory control bar, team status pills, floating control button handlers.
- `modals/`: Settings overlay, Captain character customizer, MVP match summary popup.
- `loader/`: Smooth loading progress bar & status updater.

---

## 📌 Coding Standards & Guidelines

- **ES Modules**: Always use `import` / `export` syntax. No legacy global scope pollution.
- **Strict Error Handling**: Wrap WebAudio initialization and asset fetches in `try/catch` blocks.
- **Device Support**: Mobile viewport touch actions use `touch-action: none` and responsive scaling via High-DPI Canvas backing store ratios (`devicePixelRatio`).
