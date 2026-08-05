import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { 
  getDatabase, ref, set, push, onValue, off, remove, update, serverTimestamp, onDisconnect 
} from "firebase/database";

/**
 * DEFAULT FALLBACK FIREBASE CONFIG (Can be overridden by user)
 */
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDemoKeyOkulDovusleriRealtimeDB",
  authDomain: "okul-dovusleri-rts.firebaseapp.com",
  databaseURL: "https://okul-dovusleri-rts-default-rtdb.firebaseio.com",
  projectId: "okul-dovusleri-rts",
  storageBucket: "okul-dovusleri-rts.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:demo123456"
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
      for (let key in data) {
        if (data[key].status === "LOBBY") {
          roomList.push({
            id: key,
            ...data[key]
          });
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
      created: serverTimestamp(),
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

    const playerRef = ref(this.db, `rooms/${roomId}/players/${this.user.uid}`);
    
    // Pick an available team index (0..3)
    const roomRef = ref(this.db, `rooms/${roomId}`);
    onValue(roomRef, async (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      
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
    }, { onlyOnce: true });

    this.currentRoomId = roomId;
    this.isHost = false;

    this.subscribeToRoom(roomId);
    return { success: true, roomId };
  }

  async setTeam(teamIndex) {
    this.myTeam = teamIndex;
    if (this.db && this.currentRoomId && this.user) {
      const playerTeamRef = ref(this.db, `rooms/${this.currentRoomId}/players/${this.user.uid}/team`);
      await set(playerTeamRef, teamIndex);
    }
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
      const roomStatusRef = ref(this.db, `rooms/${this.currentRoomId}/status`);
      await set(roomStatusRef, "PLAYING");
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
    this.unsubscribeRoom();
  }

  subscribeToRoom(roomId) {
    if (!this.db) return;
    const roomRef = ref(this.db, `rooms/${roomId}`);
    this.roomListener = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      this.roomData = data;

      if (!data) return;

      if (this.onRoomUpdateCallback) {
        this.onRoomUpdateCallback(data);
      }

      if (data.status === "PLAYING" && this.onGameStartCallback) {
        this.onGameStartCallback(data);
      }
    });

    const commandsRef = ref(this.db, `rooms/${roomId}/commands`);
    this.commandListener = onValue(commandsRef, (snapshot) => {
      const commands = snapshot.val();
      if (!commands || !this.onCommandCallback) return;

      for (let cmdId in commands) {
        const cmd = commands[cmdId];
        // Execute foreign commands or sync commands
        if (cmd.senderUid !== this.user.uid) {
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
}
