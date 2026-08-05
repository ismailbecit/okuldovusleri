/**
 * OKUL DÖVÜŞLERİ - Online Multiplayer Lobby & Room Modal Component
 */
export class MultiplayerModal {
  constructor(multiplayerManager, gameEngine) {
    this.mp = multiplayerManager;
    this.engine = gameEngine;
    this.container = null;
    this.roomUnsubscribe = null;
    this.activeView = "BROWSER"; // BROWSER | ROOM
    this.setupUI();
  }

  setupUI() {
    let existing = document.getElementById("multiplayer-modal-container");
    if (!existing) {
      this.container = document.createElement("div");
      this.container.id = "multiplayer-modal-container";
      this.container.className = "modal-overlay hidden";
      document.body.appendChild(this.container);
    } else {
      this.container = existing;
    }
  }

  open() {
    this.container.classList.remove("hidden");
    this.renderBrowser();
    if (this.mp) {
      this.mp.init().then(() => {
        this.startListingRooms();
      });
    }
  }

  close() {
    this.container.classList.add("hidden");
    if (this.roomUnsubscribe) {
      this.roomUnsubscribe();
      this.roomUnsubscribe = null;
    }
  }

  startListingRooms() {
    if (!this.mp) return;
    if (this.roomUnsubscribe) this.roomUnsubscribe();
    this.roomUnsubscribe = this.mp.listenRoomsList((rooms) => {
      if (this.activeView === "BROWSER") {
        this.renderRoomsList(rooms);
      }
    });
  }

  renderBrowser() {
    this.activeView = "BROWSER";
    const defaultName = this.mp ? this.mp.playerName : "Oyuncu";

    this.container.innerHTML = `
      <div class="mp-modal-card">
        <div class="mp-modal-header">
          <h2>🌐 ONLINE OYUN LOBİSİ</h2>
          <button class="mp-close-btn" id="mp-btn-close">✖</button>
        </div>

        <div class="mp-modal-body">
          <div class="mp-profile-box">
            <label>👤 Oyuncu Adınız:</label>
            <input type="text" id="mp-player-name" value="${defaultName}" placeholder="Adınızı girin..." />
          </div>

          <div class="mp-create-box">
            <h3>⚡ Yeni Oda Oluştur</h3>
            <div class="mp-form-row">
              <input type="text" id="mp-room-name" placeholder="Oda Adı..." value="${defaultName}'in Odası" />
              <select id="mp-max-players">
                <option value="2">1v1 (2 Takım)</option>
                <option value="4" selected>4 Oyunculu</option>
              </select>
              <button class="btn-primary" id="mp-btn-create">🚀 ODA KUR</button>
            </div>
          </div>

          <div class="mp-rooms-box">
            <h3>📋 Açık Odalar</h3>
            <div id="mp-rooms-list" class="mp-rooms-list">
              <div class="mp-loading-spinner">Odalar yükleniyor veya Firebase aranıyor...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("mp-btn-close")?.addEventListener("click", () => this.close());
    
    const nameInput = document.getElementById("mp-player-name");
    nameInput?.addEventListener("change", (e) => {
      if (this.mp) this.mp.setPlayerName(e.target.value);
    });

    document.getElementById("mp-btn-create")?.addEventListener("click", async () => {
      const roomName = document.getElementById("mp-room-name")?.value;
      const maxP = parseInt(document.getElementById("mp-max-players")?.value || "4");
      
      if (this.mp) {
        this.mp.setPlayerName(nameInput.value);
        const res = await this.mp.createRoom(roomName, maxP);
        if (res.success) {
          this.renderRoomLobby();
        }
      }
    });
  }

  renderRoomsList(rooms) {
    const listEl = document.getElementById("mp-rooms-list");
    if (!listEl) return;

    if (!rooms || rooms.length === 0) {
      listEl.innerHTML = `
        <div class="mp-empty-state">
          Henüz aktif bir oda bulunamadı. Kendi odanı oluştur! 🎮
        </div>
      `;
      return;
    }

    listEl.innerHTML = rooms.map(room => {
      const playerCount = Object.keys(room.players || {}).length;
      return `
        <div class="mp-room-card">
          <div class="mp-room-info">
            <span class="mp-room-title">⚔️ ${room.name}</span>
            <span class="mp-room-badge">${playerCount} / ${room.maxPlayers} Oyuncu</span>
          </div>
          <button class="btn-secondary mp-join-btn" data-room-id="${room.id}">KATIL ➔</button>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll(".mp-join-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const roomId = btn.getAttribute("data-room-id");
        if (this.mp && roomId) {
          const nameVal = document.getElementById("mp-player-name")?.value;
          if (nameVal) this.mp.setPlayerName(nameVal);
          
          const res = await this.mp.joinRoom(roomId);
          if (res.success) {
            this.renderRoomLobby();
          }
        }
      });
    });
  }

  renderRoomLobby() {
    this.activeView = "ROOM";
    
    this.container.innerHTML = `
      <div class="mp-modal-card">
        <div class="mp-modal-header">
          <h2 id="mp-lobby-title">⚔️ ODA LOBİSİ</h2>
          <button class="mp-close-btn" id="mp-btn-leave">🚪 Ayrıl</button>
        </div>

        <div class="mp-modal-body">
          <div class="mp-players-box">
            <h3>👥 Katılımcılar & Takımlar</h3>
            <div id="mp-players-list" class="mp-players-grid"></div>
          </div>

          <div class="mp-team-select-box">
            <label>🎨 Takımınızı Seçin:</label>
            <div class="mp-team-pills">
              <button class="mp-team-pill team-0" data-team="0">🖤 Siyah</button>
              <button class="mp-team-pill team-1" data-team="1">💚 Yeşil</button>
              <button class="mp-team-pill team-2" data-team="2">💛 Sarı</button>
              <button class="mp-team-pill team-3" data-team="3">💜 Mor</button>
            </div>
          </div>

          <div class="mp-lobby-actions">
            <button class="btn-secondary" id="mp-btn-ready">✅ HAZIR (DEĞİL)</button>
            <button class="btn-primary hidden" id="mp-btn-start">🔥 OYUNU BAŞLAT</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("mp-btn-leave")?.addEventListener("click", async () => {
      if (this.mp) await this.mp.leaveRoom();
      this.renderBrowser();
      this.startListingRooms();
    });

    const readyBtn = document.getElementById("mp-btn-ready");
    readyBtn?.addEventListener("click", () => {
      if (this.mp) this.mp.toggleReady();
    });

    const startBtn = document.getElementById("mp-btn-start");
    startBtn?.addEventListener("click", () => {
      if (this.mp && this.mp.isHost) {
        this.mp.startGame();
      }
    });

    this.container.querySelectorAll(".mp-team-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        const teamIdx = parseInt(btn.getAttribute("data-team"));
        if (this.mp) this.mp.setTeam(teamIdx);
      });
    });

    if (this.mp) {
      this.mp.onRoomUpdateCallback = (data) => this.updateLobbyState(data);
      this.mp.onGameStartCallback = (data) => this.launchOnlineGame(data);
    }
  }

  updateLobbyState(roomData) {
    if (this.activeView !== "ROOM" || !roomData) return;

    const titleEl = document.getElementById("mp-lobby-title");
    if (titleEl) titleEl.textContent = `⚔️ ${roomData.name}`;

    const playersListEl = document.getElementById("mp-players-list");
    const startBtn = document.getElementById("mp-btn-start");
    const readyBtn = document.getElementById("mp-btn-ready");

    const teamNames = ["🖤 Siyah", "💚 Yeşil", "💛 Sarı", "💜 Mor"];
    const players = Object.values(roomData.players || {});

    if (playersListEl) {
      playersListEl.innerHTML = players.map(p => {
        const isMe = this.mp && p.uid === this.mp.user?.uid;
        return `
          <div class="mp-player-card ${isMe ? 'is-me' : ''}">
            <div class="mp-player-name">
              ${p.isHost ? '👑 ' : '👤 '} ${p.name} ${isMe ? ' (Siz)' : ''}
            </div>
            <div class="mp-player-meta">
              <span class="mp-player-team team-${p.team}">${teamNames[p.team] || 'Takım'}</span>
              <span class="mp-player-ready ${p.ready ? 'ready' : ''}">
                ${p.ready ? '✅ HAZIR' : '⏳ BEKLİYOR'}
              </span>
            </div>
          </div>
        `;
      }).join("");
    }

    if (this.mp && this.mp.isHost) {
      startBtn?.classList.remove("hidden");
    } else {
      startBtn?.classList.add("hidden");
    }

    const myPlayer = players.find(p => this.mp && p.uid === this.mp.user?.uid);
    if (readyBtn && myPlayer) {
      readyBtn.textContent = myPlayer.ready ? "❌ HAZIRLIK İPTAL" : "✅ HAZIRIM";
      readyBtn.classList.toggle("is-ready", myPlayer.ready);
    }
  }

  launchOnlineGame(roomData) {
    this.close();
    if (this.engine && this.mp) {
      this.engine.setMultiplayerManager(this.mp);
      this.engine.startNewGame(this.mp.myTeam);
      this.engine.setStatusMsg(`🌐 ÇEVRİMİÇİ MAÇ BAŞLADI! Takımınız: ${["Siyah", "Yeşil", "Sarı", "Mor"][this.mp.myTeam]}`);
    }
  }
}
