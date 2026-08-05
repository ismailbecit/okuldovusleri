/**
 * Asset Manager for Loading Game Tiles, Chars, Dots & UI Sprites
 */
export class AssetManager {
  constructor() {
    this.tiles = {};
    this.chars = {};
    this.dots = {};
    this.levelup = {};
    this.ui = {};
    this.loaded = false;
  }

  async loadAll() {
    const totalAssets = 15 + 400 + 4 + 17 + 2;
    let loadedCount = 0;

    const updateProgress = () => {
      loadedCount++;
      let percent = Math.min(100, Math.floor((loadedCount / totalAssets) * 100));
      if (typeof document !== "undefined") {
        let bar = document.getElementById("loading-progress-bar");
        let text = document.getElementById("loading-percent-text");
        if (bar) bar.style.width = `${percent}%`;
        if (text) text.textContent = `Oyun Hazırlanıyor... %${percent}`;
      }
    };

    const loadWrapper = (src) => {
      return this.loadImage(src).then(img => {
        updateProgress();
        return img;
      });
    };

    const promises = [];

    for (let i = 1; i <= 15; i++) {
      promises.push(loadWrapper(`assets/images/tiles/${i}.png`).then(img => this.tiles[i] = img));
    }
    for (let i = 1; i <= 400; i++) {
      promises.push(loadWrapper(`assets/images/chars/${i}.png`).then(img => this.chars[i] = img));
    }
    for (let i = 1; i <= 4; i++) {
      promises.push(loadWrapper(`assets/images/dots/${i}.png`).then(img => this.dots[i] = img));
    }
    for (let i = 1; i <= 17; i++) {
      promises.push(loadWrapper(`assets/images/levelup/${i}.png`).then(img => this.levelup[i] = img));
    }

    promises.push(loadWrapper(`assets/images/ui/arrow.png`).then(img => this.ui.arrow = img));
    promises.push(loadWrapper(`assets/images/ui/cursor.png`).then(img => this.ui.cursor = img));

    await Promise.all(promises);
    this.loaded = true;

    if (typeof document !== "undefined") {
      setTimeout(() => {
        let loader = document.getElementById("loading-screen");
        let selectScreen = document.getElementById("select-screen");
        if (loader) loader.classList.add("hidden");
        if (selectScreen) selectScreen.classList.remove("hidden");
      }, 200);
    }
  }

  loadImage(src) {
    return new Promise((resolve) => {
      if (typeof Image === "undefined") {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
}
