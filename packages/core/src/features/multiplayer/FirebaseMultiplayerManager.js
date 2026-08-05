import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { 
  getDatabase, ref, set, push, onValue, onChildAdded, off, remove, update, serverTimestamp, onDisconnect 
} from "firebase/database";

const getEnv = (key, fallback) => {
  if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env[key]) {
    return import.meta.env[key];
  }
  return fallback;
};

/**
 * DEFAULT FALLBACK FIREBASE CONFIG (Can be overridden by .env or custom object)
 */
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: getEnv("VITE_FIREBASE_API_KEY", "AIzaSyDemoKeyOkulDovusleriRealtimeDB"),
  authDomain: getEnv("VITE_FIREBASE_AUTH_DOMAIN", "okul-dovusleri.firebaseapp.com"),
  databaseURL: getEnv("VITE_FIREBASE_DATABASE_URL", "https://okul-dovusleri-default-rtdb.firebaseio.com"),
  projectId: getEnv("VITE_FIREBASE_PROJECT_ID", "okul-dovusleri"),
  storageBucket: getEnv("VITE_FIREBASE_STORAGE_BUCKET", "okul-dovusleri.appspot.com"),
  messagingSenderId: getEnv("VITE_FIREBASE_MESSAGING_SENDER_ID", "1234567890"),
  appId: getEnv("VITE_FIREBASE_APP_ID", "1:1234567890:web:demo123456")
};

export class FirebaseMultiplayerManager {
  constructor() {
    this.app = null;
    this.auth = null;
    this.db = null;

    this.user = null;
    this.currentRoomId = null;
    this.isHost = false;
    this.myTeam = 0;

    this.roomData = null;
    this.roomListener = null;
    this.commandListener = null;

    this.onRoomUpdateCallback = null;
    this.onCommandCallback = null;
    this.onGameStartCallback = null;
    this.onStateSyncCallback = null;

    this.playerName = `Oyuncu #${Math.floor(1000 + Math.random() * 9000)}`;
  }

  setPlayerName(name) {
    if (name && name.trim()) {
      this.playerName = name.trim();
    }
  }

  async init(customConfig = null) {
    const config = customConfig || DEFAULT_FIREBASE_CONFIG;
    try {
      if (!getApps().length) {
        this.app = initializeApp(config);
      } else {
        this.app = getApp();
      }
      this.auth = getAuth(this.app);
      this.db = getDatabase(this.app);

      const userCred = await signInAnonymously(this.auth);
      this.user = userCred.user;
      return { success: true, uid: this.user.uid };
    } catch (error) {
      console.warn("[FirebaseMultiplayerManager] Firebase init fallback mode:", error.message);
      // Create local mock user fallback if network/demo key fails
      this.user = { uid: `local_${Math.random().toString(36).substring(2, 9)}` };
      return { success: false, error: error.message, uid: this.user.uid };
    }
  }

  listenRoomsList(callback) {
    if (!this.db) return () => {};
    const roomsRef = ref(this.db, "rooms");
    const unsubscribe = onValue(roomsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const roomList = [];
      const now = Date.now();
      const MAX_LOBBY_AGE_MS = 60 * 60 * 1000; // 1 Hour
      const MAX_EMPTY_AGE_MS = 3 * 60 * 1000; // 3 Minutes

      for (let key in data) {
        const room = data[key];
        const createdTime = room.created || 0;
        const isEmpty = !room.players || Object.keys(room.players).length === 0;

        if (isEmpty && createdTime > 0 && (now - createdTime > MAX_EMPTY_AGE_MS)) {
          // Auto clean empty room after 3 minutes
          remove(ref(this.db, `rooms/${key}`));
          continue;
        }

        if (room.status === "LOBBY") {
          if (createdTime > 0 && (now - createdTime > MAX_LOBBY_AGE_MS)) {
            // Auto clean expired room
            remove(ref(this.db, `rooms/${key}`));
          } else {
            roomList.push({
              id: key,
              ...room
            });
          }
        }
      }
      callback(roomList);
    });
    return () => off(roomsRef, "value", unsubscribe);
  }

  async createRoom(roomName, maxPlayers = 4) {
    if (!this.user) await this.init();
    if (!this.db) {
      this.currentRoomId = `mock_room_${Date.now()}`;
      this.isHost = true;
      this.myTeam = 0;
      return { success: true, roomId: this.currentRoomId };
    }

    const roomsRef = ref(this.db, "rooms");
    const newRoomRef = push(roomsRef);
    const roomId = newRoomRef.key;

    const initialRoomData = {
      id: roomId,
      name: roomName || `${this.playerName}'in Odası`,
      hostUid: this.user.uid,
      maxPlayers: maxPlayers,
      status: "LOBBY",
      created: Date.now(),
      players: {
        [this.user.uid]: {
          uid: this.user.uid,
          name: this.playerName,
          team: 0,
          isHost: true,
          ready: true,
          joinedAt: Date.now()
        }
      }
    };

    await set(newRoomRef, initialRoomData);
    
    // Auto cleanup on disconnect
    const playerRef = ref(this.db, `rooms/${roomId}/players/${this.user.uid}`);
    onDisconnect(playerRef).remove();

    this.currentRoomId = roomId;
    this.isHost = true;
    this.myTeam = 0;

    this.subscribeToRoom(roomId);
    return { success: true, roomId };
  }

  async joinRoom(roomId) {
    if (!this.user) await this.init();
    if (!this.db) {
      this.currentRoomId = roomId;
      this.isHost = false;
      this.myTeam = 1;
      return { success: true, roomId };
    }

    return new Promise((resolve) => {
      const roomRef = ref(this.db, `rooms/${roomId}`);
      onValue(roomRef, async (snapshot) => {
        const data = snapshot.val();
        if (!data || data.status === "FINISHED") {
          resolve({ success: false, error: "Oda bulunamadı." });
          return;
        }

        const playerRef = ref(this.db, `rooms/${roomId}/players/${this.user.uid}`);
        const takenTeams = Object.values(data.players || {}).map(p => p.team);
        let freeTeam = 0;
        for (let t = 0; t < 4; t++) {
          if (!takenTeams.includes(t)) {
            freeTeam = t;
            break;
          }
        }
        this.myTeam = freeTeam;

        await set(playerRef, {
          uid: this.user.uid,
          name: this.playerName,
          team: freeTeam,
          isHost: false,
          ready: false,
          joinedAt: Date.now()
        });

        onDisconnect(playerRef).remove();
        this.currentRoomId = roomId;
        this.isHost = false;

        this.subscribeToRoom(roomId);
        resolve({ success: true, roomId });
      }, { onlyOnce: true });
    });
  }

  async setTeam(teamIndex) {
    if (this.roomData && this.roomData.players) {
      const takenByOther = Object.values(this.roomData.players).some(p => p.uid !== this.user?.uid && p.team === teamIndex);
      if (takenByOther) return false;
    }
    this.myTeam = teamIndex;
    if (this.db && this.currentRoomId && this.user) {
      const playerTeamRef = ref(this.db, `rooms/${this.currentRoomId}/players/${this.user.uid}/team`);
      await set(playerTeamRef, teamIndex);
    }
    return true;
  }

  async kickPlayer(targetUid) {
    if (!this.isHost || !targetUid || !this.currentRoomId || !this.db) return;
    const playerRef = ref(this.db, `rooms/${this.currentRoomId}/players/${targetUid}`);
    await remove(playerRef);
  }

  async toggleReady() {
    if (this.db && this.currentRoomId && this.user) {
      const playerRef = ref(this.db, `rooms/${this.currentRoomId}/players/${this.user.uid}`);
      const currentReady = this.roomData?.players?.[this.user.uid]?.ready || false;
      await update(playerRef, { ready: !currentReady });
    }
  }

  async startGame() {
    if (!this.isHost) return;
    if (this.db && this.currentRoomId) {
      const roomRef = ref(this.db, `rooms/${this.currentRoomId}`);
      await update(roomRef, {
        status: "PLAYING",
        startedAt: Date.now()
      });
    }
  }

  async leaveRoom() {
    if (this.db && this.currentRoomId && this.user) {
      const playerRef = ref(this.db, `rooms/${this.currentRoomId}/players/${this.user.uid}`);
      await remove(playerRef);

      if (this.isHost) {
        const roomRef = ref(this.db, `rooms/${this.currentRoomId}`);
        await remove(roomRef);
      }
    }
    this.currentRoomId = null;
    this.isHost = false;
    this.roomData = null;
    this.gameStarted = false;
    this.unsubscribeRoom();
  }

  subscribeToRoom(roomId) {
    if (!this.db) return;
    this.gameStarted = false;
    const roomRef = ref(this.db, `rooms/${roomId}`);
    this.roomListener = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      this.roomData = data;

      if (!data) return;

      const now = Date.now();
      const MAX_LOBBY_AGE_MS = 60 * 60 * 1000; // 1 Hour
      const MAX_MATCH_AGE_MS = 15 * 60 * 1000; // 15 Minutes

      // Check 1 Hour Lobby Expiration
      if (data.status === "LOBBY" && data.created && (now - data.created > MAX_LOBBY_AGE_MS)) {
        if (this.onExpiredCallback) {
          this.onExpiredCallback("LOBBY");
        }
        this.leaveRoom();
        return;
      }

      // Check 15 Minutes Game Expiration
      if (data.status === "PLAYING" && data.startedAt && (now - data.startedAt > MAX_MATCH_AGE_MS)) {
        if (this.onExpiredCallback) {
          this.onExpiredCallback("PLAYING");
        }
        return;
      }

      if (!this.isHost && this.user && data.players && !data.players[this.user.uid] && data.status === "LOBBY") {
        if (this.onKickedCallback) {
          this.onKickedCallback();
        }
        return;
      }

      if (this.onRoomUpdateCallback) {
        this.onRoomUpdateCallback(data);
      }

      if (data.status === "PLAYING" && !this.gameStarted) {
        this.gameStarted = true;
        if (this.onGameStartCallback) {
          this.onGameStartCallback(data);
        }
      }
    });

    const commandsRef = ref(this.db, `rooms/${roomId}/commands`);
    this.commandListener = onChildAdded(commandsRef, (snapshot) => {
      const cmd = snapshot.val();
      if (!cmd || !this.onCommandCallback) return;

      if (cmd.senderUid !== this.user.uid) {
        if (cmd.type === "SYNC_STATE" && this.onStateSyncCallback) {
          this.onStateSyncCallback(cmd.payload);
        } else {
          this.onCommandCallback(cmd);
        }
      }
    });
  }

  unsubscribeRoom() {
    if (this.db && this.currentRoomId) {
      const roomRef = ref(this.db, `rooms/${this.currentRoomId}`);
      const commandsRef = ref(this.db, `rooms/${this.currentRoomId}/commands`);
      off(roomRef);
      off(commandsRef);
    }
    this.gameStarted = false;
  }

  async sendCommand(type, payload) {
    if (!this.db || !this.currentRoomId || !this.user) return;
    const commandsRef = ref(this.db, `rooms/${this.currentRoomId}/commands`);
    const newCmdRef = push(commandsRef);
    await set(newCmdRef, {
      senderUid: this.user.uid,
      team: this.myTeam,
      type: type,
      payload: payload,
      timestamp: Date.now()
    });
  }

  sendMoveOrder(pn, bx, by, targetPn = -1) {
    this.sendCommand("WALK", { pn, bx, by, targetPn });
  }

  sendAbilityOrder(abilityType) {
    this.sendCommand("ABILITY", { abilityType });
  }

  sendEmojiOrder(emoji) {
    this.sendCommand("EMOJI", { emoji });
  }

  sendStateSync(syncData) {
    this.sendCommand("SYNC_STATE", syncData);
  }
}
