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
      this.container.className = "overlay-screen z-multiplayer hidden";
      const viewport = document.querySelector(".game-viewport") || document.body;
      viewport.appendChild(this.container);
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

  clearUrlParams() {
    if (typeof window !== "undefined" && window.history && window.history.replaceState) {
      const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({ path: cleanUrl }, "", cleanUrl);
    }
  }

  close(isGameStart = false) {
    this.clearUrlParams();
    this.container.classList.add("hidden");
    if (this.roomUnsubscribe) {
      this.roomUnsubscribe();
      this.roomUnsubscribe = null;
    }
    if (!isGameStart && this.activeView === "ROOM" && this.mp) {
      this.mp.leaveRoom();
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

  checkUrlRoomJoin() {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get("room");
    if (roomId) {
      if (this.mp) {
        this.mp.init().then(async () => {
          const res = await this.mp.joinRoom(roomId);
          if (res && res.success) {
            this.open();
            this.renderRoomLobby();
          } else {
            this.clearUrlParams();
          }
        });
      }
    }
  }

  renderRoomLobby() {
    this.activeView = "ROOM";
    const shareUrl = typeof window !== "undefined" 
      ? `${window.location.origin}${window.location.pathname}?room=${this.mp?.currentRoomId || ""}`
      : "";
    
    this.container.innerHTML = `
      <div class="mp-modal-card">
        <div class="mp-modal-header">
          <div class="mp-header-titles">
            <h2 id="mp-lobby-title">⚔️ ODA LOBİSİ</h2>
            <span id="mp-lobby-timer" class="mp-lobby-timer">⏱️ Kalan Lobi Süresi: 60:00</span>
          </div>
          <div class="mp-header-actions">
            <button class="mp-close-btn" id="mp-btn-leave">🚪 Ayrıl</button>
            <button class="mp-close-btn" id="mp-btn-close-lobby">✖</button>
          </div>
        </div>

        <div class="mp-modal-body">
          <div class="mp-share-box">
            <label>🔗 Davet Linki (Arkadaşlarınla Paylaş):</label>
            <div class="mp-share-row">
              <input type="text" id="mp-share-link" readonly value="${shareUrl}" />
              <button class="btn-secondary" id="mp-btn-copy-link">📋 LİNKİ KOPYALA</button>
            </div>
          </div>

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

    document.getElementById("mp-btn-copy-link")?.addEventListener("click", () => {
      const shareInput = document.getElementById("mp-share-link");
      if (shareInput) {
        shareInput.select();
        navigator.clipboard.writeText(shareInput.value).then(() => {
          const copyBtn = document.getElementById("mp-btn-copy-link");
          if (copyBtn) {
            copyBtn.textContent = "✅ KOPYALANDI!";
            setTimeout(() => {
              copyBtn.textContent = "📋 LİNKİ KOPYALA";
            }, 2000);
          }
        }).catch(() => {
          document.execCommand("copy");
        });
      }
    });

    document.getElementById("mp-btn-leave")?.addEventListener("click", async () => {
      this.clearUrlParams();
      if (this.mp) await this.mp.leaveRoom();
      this.renderBrowser();
      this.startListingRooms();
    });

    document.getElementById("mp-btn-close-lobby")?.addEventListener("click", async () => {
      this.close();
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
      this.mp.onKickedCallback = () => {
        alert("⚠️ Oda yöneticisi tarafından odadan çıkarıldınız!");
        this.renderBrowser();
        this.startListingRooms();
      };
      this.mp.onExpiredCallback = (type) => {
        if (type === "LOBBY") {
          alert("⌛ Oda 1 saatlik maksimum açık kalma süresi dolduğu için otomatik olarak kapatıldı.");
          this.renderBrowser();
          this.startListingRooms();
        } else if (type === "PLAYING") {
          alert("⌛ 15 dakikalık maksimum çevrimiçi maç süresi doldu! Maç sona erdi.");
          if (this.engine) {
            this.engine.startDemoSimulation();
          }
          this.renderBrowser();
        }
      };
    }
  }

  startLobbyTimer(createdTime) {
    if (this.lobbyTimerInterval) clearInterval(this.lobbyTimerInterval);
    if (!createdTime) return;

    const updateTime = () => {
      const timerEl = document.getElementById("mp-lobby-timer");
      if (!timerEl || this.activeView !== "ROOM") {
        if (this.lobbyTimerInterval) clearInterval(this.lobbyTimerInterval);
        return;
      }
      const elapsedMs = Date.now() - createdTime;
      const maxLobbyMs = 60 * 60 * 1000;
      const remainingMs = Math.max(0, maxLobbyMs - elapsedMs);

      const mins = Math.floor(remainingMs / 60000);
      const secs = Math.floor((remainingMs % 60000) / 1000);
      const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

      timerEl.textContent = `⏱️ Kalan Lobi Süresi: ${formatted}`;
    };

    updateTime();
    this.lobbyTimerInterval = setInterval(updateTime, 1000);
  }

  updateLobbyState(roomData) {
    if (this.activeView !== "ROOM" || !roomData) return;

    if (roomData.created) {
      this.startLobbyTimer(roomData.created);
    }

    const titleEl = document.getElementById("mp-lobby-title");
    if (titleEl) titleEl.textContent = `⚔️ ${roomData.name}`;

    const playersListEl = document.getElementById("mp-players-list");
    const startBtn = document.getElementById("mp-btn-start");
    const readyBtn = document.getElementById("mp-btn-ready");

    const teamNames = ["🖤 Siyah", "💚 Yeşil", "💛 Sarı", "💜 Mor"];
    const players = Object.values(roomData.players || {});
    const isHost = this.mp ? (this.mp.isHost || roomData.hostUid === this.mp.user?.uid) : false;

    if (playersListEl) {
      playersListEl.innerHTML = players.map(p => {
        const isMe = this.mp && p.uid === this.mp.user?.uid;
        const canKick = isHost && !p.isHost;
        return `
          <div class="mp-player-card ${isMe ? 'is-me' : ''}">
            <div class="mp-player-name">
              <span>${p.isHost ? '👑 ' : '👤 '} ${p.name} ${isMe ? ' (Siz)' : ''}</span>
              ${canKick ? `<button class="mp-kick-btn" data-kick-uid="${p.uid}">❌ At</button>` : ''}
            </div>
            <div class="mp-player-meta">
              <span class="mp-player-team team-${p.team}">${teamNames[p.team] || 'Takım'}</span>
              <span class="mp-player-ready ${p.ready ? 'ready' : ''}">
                ${p.isHost ? '👑 HOST' : (p.ready ? '✅ HAZIR' : '⏳ BEKLİYOR')}
              </span>
            </div>
          </div>
        `;
      }).join("");

      playersListEl.querySelectorAll(".mp-kick-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const targetUid = btn.getAttribute("data-kick-uid");
          if (targetUid && this.mp) {
            this.mp.kickPlayer(targetUid);
          }
        });
      });
    }

    // Disable team pills that are taken by other players
    const myUid = this.mp?.user?.uid;
    const takenTeamsMap = {};
    players.forEach(p => {
      if (p.uid !== myUid) {
        takenTeamsMap[p.team] = p.name;
      }
    });

    this.container.querySelectorAll(".mp-team-pill").forEach(btn => {
      const teamIdx = parseInt(btn.getAttribute("data-team"));
      const isTaken = takenTeamsMap[teamIdx] !== undefined;
      btn.disabled = isTaken;
      btn.classList.toggle("taken", isTaken);
      if (isTaken) {
        btn.title = `Bu takım ${takenTeamsMap[teamIdx]} tarafından seçildi`;
      } else {
        btn.title = "";
      }
    });

    if (isHost) {
      startBtn?.classList.remove("hidden");
      readyBtn?.classList.add("hidden");
      
      const nonHostPlayers = players.filter(p => !p.isHost);
      const allReady = nonHostPlayers.length === 0 || nonHostPlayers.every(p => p.ready);

      if (startBtn) {
        if (!allReady) {
          startBtn.disabled = true;
          startBtn.textContent = "⏳ OYUNCULARIN HAZIR OLMASI BEKLENİYOR...";
          startBtn.style.opacity = "0.6";
          startBtn.style.cursor = "not-allowed";
        } else {
          startBtn.disabled = false;
          startBtn.textContent = "🔥 OYUNU BAŞLAT (YÖNETİCİ)";
          startBtn.style.opacity = "1";
          startBtn.style.cursor = "pointer";
        }
      }
    } else {
      startBtn?.classList.add("hidden");
      readyBtn?.classList.remove("hidden");
    }

    const myPlayer = players.find(p => this.mp && p.uid === this.mp.user?.uid);
    if (readyBtn && myPlayer) {
      readyBtn.textContent = myPlayer.ready ? "❌ HAZIRLIK İPTAL" : "✅ HAZIRIM";
      readyBtn.classList.toggle("is-ready", myPlayer.ready);
    }
  }

  launchOnlineGame(roomData) {
    this.close(true);
    if (this.engine && this.mp) {
      this.engine.setMultiplayerManager(this.mp);
      const seed = roomData?.id || roomData?.created || "online_seed";
      this.engine.startNewGame(this.mp.myTeam, seed);
      this.engine.setStatusMsg(`🌐 ÇEVRİMİÇİ MAÇ BAŞLADI! Takımınız: ${["Siyah", "Yeşil", "Sarı", "Mor"][this.mp.myTeam]}`);
    }
  }
}
