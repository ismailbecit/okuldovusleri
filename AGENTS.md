# AGENTS.md - Agent Instructions & Workspace Guidelines

Welcome to **Okul Dövüşleri** (School Wars RTS Engine). This file defines key architectural principles, directory layout conventions, and rules for AI assistant agents working on this project.

---

## 🏗️ Workspace Architecture

This project is structured as an **NPM Workspaces Monorepo** with a **Feature-Based Architecture**.

```
okuldovusleri/
├── apps/
│   ├── web/                              # Web Application Portal (index.html, src/main.js)
│   └── mobile/                           # Mobile Capacitor App (capacitor.config.json, ios/)
├── packages/
│   ├── core/                             # Game Engine Core (Feature-based ES Modules)
│   │   └── src/features/
│   │       ├── game-engine/              # Game loop, rendering, grid constants, AssetManager
│   │       ├── units/                    # Student AI, roles (Fighter, Runner, Defender, Medic)
│   │       ├── bases/                    # Base towers, archer defense & territory control
│   │       ├── audio/                    # Dual SoundManager & WebAudio synth engine
│   │       └── events/                   # School Bell event & Supply Crate drops
│   └── ui/                               # UI & HUD Components (Feature-based ES Modules)
│       └── src/features/
│           ├── hud/                      # Live territory bar, team pills, HUD controls
│           ├── modals/                   # Settings, Captain Customizer, Match Summary modal
│           └── loader/                   # Loading progress & animations
├── assets/                               # Shared game assets (images, tiles, sprites, sounds)
└── www/                                  # Web build target folder for Capacitor sync
```

---

## 📜 Monorepo & Coding Conventions

1. **Workspace Packages**:
   - Shared game engine logic belongs in `@okuldovusleri/core` (`packages/core`).
   - Shared UI overlay logic and styles belong in `@okuldovusleri/ui` (`packages/ui`).
   - Entry points import features strictly via ES modules (`import { ... } from "@okuldovusleri/core"`).

2. **Feature-Based Scoping**:
   - Every new domain feature (e.g. `inventory`, `multiplayer`, `achievements`) MUST be encapsulated inside `src/features/<feature-name>/`.
   - Keep feature files small, modular, and single-responsibility.

3. **Game Engine Rules**:
   - **User Order Priority**: Never allow auto-fight AI logic to override direct user movement orders (`isUserOrdered` flag).
   - **Sub-Grid Precision**: Maintain isometric grid calculations (`BSIZE = 16`, `SSIZE = 64`) to prevent sprite drift.
   - **Audio Safety**: WebAudio hardware context must handle browser autoplay restrictions via user gesture unlockers (`unlockAudioHardware`).

4. **Styling & Assets**:
   - UI styles are defined central in `packages/ui/src/style.css`.
   - Asset paths refer to `assets/images/` and `assets/sounds/`.

---

## 🚀 Key Commands

- `npm run dev`: Launch local web development server (`apps/web`).
- `npm run build`: Build web application bundle.
- `npm run mobile:sync`: Sync web artifacts into Capacitor native projects (`apps/mobile`).
- `npm run mobile:open`: Open Xcode / iOS project for native compilation.
