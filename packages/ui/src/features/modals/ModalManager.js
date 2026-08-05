/**
 * Modals Feature Module (Settings, Customizer, Match Summary)
 */
export class ModalManager {
  static showModal(title, desc) {
    const titleEl = document.getElementById("modal-title");
    const descEl = document.getElementById("modal-desc");
    const modalScreen = document.getElementById("modal-screen");

    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
    if (modalScreen) modalScreen.classList.remove("hidden");
  }

  static hideModal() {
    const modalScreen = document.getElementById("modal-screen");
    if (modalScreen) modalScreen.classList.add("hidden");
  }
}
