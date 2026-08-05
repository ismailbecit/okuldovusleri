/**
 * Loading Screen UI Feature Module
 */
export class LoaderManager {
  static updateProgress(percent) {
    let bar = document.getElementById("loading-progress-bar");
    let text = document.getElementById("loading-percent-text");
    if (bar) bar.style.width = `${percent}%`;
    if (text) text.textContent = `Oyun Hazırlanıyor... %${percent}`;
  }

  static hideLoader() {
    let loader = document.getElementById("loading-screen");
    let selectScreen = document.getElementById("select-screen");
    if (loader) loader.classList.add("hidden");
    if (selectScreen) selectScreen.classList.remove("hidden");
  }
}
