/**
 * Universal Dual Audio Engine + WebAudio Synth Metin2 BGM & SFX
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.audioElements = {};
    this.muted = false;
    this.unlocked = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmAudio = null;

    this.soundFiles = {
      select: "assets/sounds/select.mp3",
      tomove: "assets/sounds/tomove.mp3",
      punch: "assets/sounds/punch.mp3",
      dead: "assets/sounds/dead.mp3",
      message: "assets/sounds/message.mp3",
      cancel: "assets/sounds/cancel.mp3",
      bgm: "assets/sounds/metin2.mp3"
    };

    const isBrowser = typeof window !== "undefined" && typeof Audio !== "undefined";
    if (isBrowser) {
      for (let key in this.soundFiles) {
        try {
          const audio = new Audio(this.soundFiles[key]);
          audio.preload = "auto";
          if (key === "bgm") {
            audio.loop = true;
            audio.volume = 0.5;
            this.bgmAudio = audio;
          } else {
            this.audioElements[key] = audio;
          }
        } catch (e) {}
      }

      const unlockHandler = () => this.unlockAudioHardware();

      ["click", "touchstart", "touchend", "pointerdown", "keydown"].forEach(evt => {
        if (typeof window !== "undefined") {
          window.addEventListener(evt, unlockHandler, { capture: true, once: false });
        }
      });
    }
  }

  unlockAudioHardware() {
    try {
      if (!this.ctx && typeof window !== "undefined") {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }

      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }

        if (!this.unlocked) {
          const buffer = this.ctx.createBuffer(1, 1, 22050);
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.ctx.destination);
          source.start(0);
          this.unlocked = true;
          this.loadBuffers();
          this.startBGM();
        }
      }
    } catch (e) {}
  }

  async loadBuffers() {
    if (!this.ctx || typeof fetch === "undefined") return;
    for (let key in this.soundFiles) {
      if (!this.buffers[key]) {
        try {
          const res = await fetch(this.soundFiles[key]);
          if (res.ok) {
            const arrayBuf = await res.arrayBuffer();
            this.buffers[key] = await this.ctx.decodeAudioData(arrayBuf);
          }
        } catch (e) {}
      }
    }
  }

  startBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    if (this.muted) return;

    if (this.bgmAudio) {
      this.bgmAudio.play().then(() => {
        // Playing audio file
      }).catch(() => {
        this.startSynthMetin2BGM();
      });
    } else {
      this.startSynthMetin2BGM();
    }
  }

  startSynthMetin2BGM() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);

    // Metin2 Main Theme (Enter the East / Oriental Village 1 motif)
    // Frequencies (Hz): A3=220, C4=261.63, E4=329.63, F4=349.23, G4=392, G#4=415.3, A4=440, B4=493.88, C5=523.25, D5=587.33, E5=659.25
    const melody = [
      440, 523.25, 493.88, 440, 415.3, 440, 329.63, 329.63,
      523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 440, 493.88,
      440, 659.25, 587.33, 523.25, 493.88, 523.25, 440, 440,
      349.23, 392, 440, 392, 349.23, 329.63, 293.66, 329.63
    ];

    const bassline = [
      110, 110, 110, 110, 110, 110, 110, 110,
      130.81, 130.81, 130.81, 130.81, 146.83, 146.83, 146.83, 146.83,
      110, 110, 110, 110, 110, 110, 110, 110,
      87.31, 87.31, 98, 98, 87.31, 87.31, 82.41, 82.41
    ];

    this.bgmStep = 0;
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      try {
        const now = this.ctx.currentTime;
        const step = this.bgmStep % melody.length;
        const freq = melody[step];
        const bassFreq = bassline[step];

        // Saz / Oriental Stringed Instrument Lead Synth
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.26);

        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);

        // Deep Backing Bass Note
        if (step % 2 === 0) {
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bassOsc.type = "triangle";
          bassOsc.frequency.setValueAtTime(bassFreq, now);
          bassGain.gain.setValueAtTime(0.045, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          bassOsc.connect(bassGain);
          bassGain.connect(this.ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.32);
        }

        this.bgmStep++;
      } catch(e) {}
    }, 280);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmAudio) {
      try {
        this.bgmAudio.pause();
        this.bgmAudio.currentTime = 0;
      } catch(e) {}
    }
  }

  play(name) {
    if (this.muted) return;
    this.unlockAudioHardware();

    if (this.ctx && this.buffers[name]) {
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 0.9;
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
        return;
      } catch(e) {}
    }

    if (this.audioElements[name]) {
      try {
        const clone = this.audioElements[name].cloneNode();
        clone.volume = 0.9;
        clone.play().catch(() => {
          this.playSynthSFX(name);
        });
        return;
      } catch(e) {}
    }

    this.playSynthSFX(name);
  }

  playSynthSFX(name) {
    if (!this.ctx) return;
    try {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      if (name === "select") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (name === "tomove") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.1);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (name === "punch" || name === "crit") {
        const isCrit = name === "crit";
        // Sub Bass Thump Impact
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

        // Metin2 Sword Slash / Physical Strike Transient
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

        // Critical Chime Ring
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
      } else if (name === "dead") {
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

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = "sine";
        subOsc.frequency.setValueAtTime(150, now);
        subOsc.frequency.exponentialRampToValueAtTime(25, now + 0.35);
        subGain.gain.setValueAtTime(0.5, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        subOsc.connect(subGain);
        subGain.connect(this.ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + 0.35);
      } else if (name === "message") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (name === "cancel") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.06);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
      }
    } catch(e) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
    return this.muted;
  }
}

