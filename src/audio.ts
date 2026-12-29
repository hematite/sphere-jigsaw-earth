import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const PENTATONIC_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];

export type BgmTrackId =
  | 'cafe'
  | 'jazz'
  | 'cosmos'
  | 'cosmos2'
  | 'cosmos3'
  | 'cosmos4'
  | 'nature1'
  | 'nature2'
  | 'nature3'
  | 'news'
  | 'weather';
export type BgmSelection = 'off' | BgmTrackId;

export interface BgmTrackMeta {
  id: BgmTrackId;
  label: string;
  shortLabel: string;
  url: string;
}

export const BGM_TRACKS: BgmTrackMeta[] = [
  { id: 'cafe', label: 'カフェ・ボサノバ', shortLabel: 'カフェ', url: 'assets/audio/bgm_cafe.mp3' },
  { id: 'jazz', label: 'メロウ・ジャズ', shortLabel: 'ジャズ', url: 'assets/audio/bgm_jazz.mp3' },
  { id: 'cosmos', label: '星降るアンビエント', shortLabel: '宇宙', url: 'assets/audio/bgm_cosmos.mp3' },
  { id: 'cosmos2', label: '宇宙2・静寂オービット', shortLabel: '宇宙2', url: 'assets/audio/bgm_cosmos2.mp3' },
  { id: 'cosmos3', label: '宇宙3・星屑クリスタル', shortLabel: '宇宙3', url: 'assets/audio/bgm_cosmos3.mp3' },
  { id: 'cosmos4', label: '宇宙4・星雲ドリフト', shortLabel: '宇宙4', url: 'assets/audio/bgm_cosmos4.mp3' },
  { id: 'nature1', label: '自然1・森のせせらぎ', shortLabel: '自然1', url: 'assets/audio/bgm_nature1.mp3' },
  { id: 'nature2', label: '自然2・渓谷の清流', shortLabel: '自然2', url: 'assets/audio/bgm_nature2.mp3' },
  { id: 'nature3', label: '自然3・野鳥のさえずり', shortLabel: '自然3', url: 'assets/audio/bgm_nature3.mp3' },
  { id: 'news', label: 'ニュース・フュージョン', shortLabel: 'ニュース', url: 'assets/audio/bgm_news.mp3' },
  { id: 'weather', label: '天気予報・ライトフュージョン', shortLabel: '天気予報', url: 'assets/audio/bgm_weather.mp3' },
];

const MAX_BGM_GAIN = 0.38;
const DEFAULT_BGM_VOLUME_NORM = 0.7;
const DEFAULT_SE_VOLUME = 0.72;
const BGM_STORAGE_KEY = 'spherical_jigsaw_earth_bgm_on';
const BGM_VOLUME_STORAGE_KEY = 'spherical_jigsaw_earth_bgm_volume';
const SE_STORAGE_KEY = 'spherical_jigsaw_earth_se_on';
const BGM_TRACK_STORAGE_KEY = 'spherical_jigsaw_earth_bgm_track';
const LEGACY_MUTE_STORAGE_KEY = 'spherical_jigsaw_earth_mute';

function readStoredBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // Ignore restricted storage environments
  }
  return fallback;
}

function writeStoredBool(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // Ignore restricted storage environments
  }
}

function readStoredVolume(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        return Math.max(0, Math.min(1, parsed));
      }
    }
  } catch {
    // Ignore restricted storage environments
  }
  return fallback;
}

function writeStoredVolume(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.min(1, value))));
  } catch {
    // Ignore restricted storage environments
  }
}

export function isBgmTrackId(raw: unknown): raw is BgmTrackId {
  return typeof raw === 'string' && BGM_TRACKS.some((t) => t.id === raw);
}

function readStoredTrack(): BgmTrackId {
  try {
    const raw = window.localStorage.getItem(BGM_TRACK_STORAGE_KEY);
    if (isBgmTrackId(raw)) {
      return raw;
    }
  } catch {
    // Ignore restricted storage environments
  }
  return 'cafe';
}

function writeStoredTrack(trackId: BgmTrackId): void {
  try {
    window.localStorage.setItem(BGM_TRACK_STORAGE_KEY, trackId);
  } catch {
    // Ignore restricted storage environments
  }
}

export class SoundSystem {
  private manager: AudioManager;
  private bgmStarted = false;
  private loadedTracks = new Set<BgmTrackId>();
  private currentTrack: BgmTrackId;
  private playingTrack: BgmTrackId | null = null;
  private bgmEnabled = true;
  private bgmVolume = DEFAULT_BGM_VOLUME_NORM;
  private seEnabled = true;

  constructor() {
    const legacyMuted = readStoredBool(LEGACY_MUTE_STORAGE_KEY, false);
    this.bgmEnabled = readStoredBool(BGM_STORAGE_KEY, !legacyMuted);
    this.bgmVolume = readStoredVolume(BGM_VOLUME_STORAGE_KEY, DEFAULT_BGM_VOLUME_NORM);
    this.seEnabled = readStoredBool(SE_STORAGE_KEY, !legacyMuted);
    this.currentTrack = readStoredTrack();

    this.manager = createAudio({
      bgmVolume: this.effectiveBgmGain(),
      sfxVolume: this.seEnabled ? DEFAULT_SE_VOLUME : 0,
      muted: false,
      defaultSfxMinGapMs: 40,
    });
  }

  private effectiveBgmGain(): number {
    return this.bgmEnabled ? this.bgmVolume * MAX_BGM_GAIN : 0;
  }

  async preload(): Promise<void> {
    const tracks: Record<string, string> = {};
    for (const t of BGM_TRACKS) {
      tracks[t.id] = t.url;
    }
    const res = await this.manager.load(tracks);
    for (const key of res.loaded) {
      if (isBgmTrackId(key)) {
        this.loadedTracks.add(key);
      }
    }
    // If user already interacted before preload finished, start BGM now
    if (this.bgmStarted && this.bgmEnabled && this.playingTrack === null) {
      this.startActiveTrack();
    }
  }

  private startActiveTrack(): void {
    const target = this.loadedTracks.has(this.currentTrack)
      ? this.currentTrack
      : BGM_TRACKS.find((t) => this.loadedTracks.has(t.id))?.id ?? null;
    if (!target) return;
    this.playingTrack = target;
    this.manager.playBgm(target, { loop: true, volume: 0.88, fadeMs: 650 });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    this.manager.setBgmVolume(this.effectiveBgmGain());
    this.manager.setSfxVolume(this.seEnabled ? DEFAULT_SE_VOLUME : 0);
    this.bgmStarted = true;
    if (this.bgmEnabled && this.playingTrack !== this.currentTrack) {
      this.startActiveTrack();
    }
  }

  getBgmTrack(): BgmTrackId {
    return this.currentTrack;
  }

  getBgmTrackMeta(): BgmTrackMeta {
    return BGM_TRACKS.find((t) => t.id === this.currentTrack) ?? BGM_TRACKS[0];
  }

  setBgmTrack(trackId: BgmTrackId): BgmTrackMeta {
    this.currentTrack = trackId;
    writeStoredTrack(trackId);
    if (this.bgmEnabled) {
      this.manager.unlock();
      this.bgmStarted = true;
      this.manager.setBgmVolume(this.effectiveBgmGain());
      if (this.loadedTracks.has(trackId)) {
        this.playingTrack = trackId;
        this.manager.playBgm(trackId, { loop: true, volume: 0.88, fadeMs: 450 });
      }
    }
    return this.getBgmTrackMeta();
  }

  cycleBgmTrack(): BgmTrackMeta {
    const idx = BGM_TRACKS.findIndex((t) => t.id === this.currentTrack);
    const next = BGM_TRACKS[(idx + 1) % BGM_TRACKS.length];
    return this.setBgmTrack(next.id);
  }

  getBgmSelection(): BgmSelection {
    return this.bgmEnabled ? this.currentTrack : 'off';
  }

  setBgmSelection(selection: BgmSelection): BgmTrackMeta | null {
    if (selection === 'off') {
      this.setBgmEnabled(false);
      return null;
    }
    this.bgmEnabled = true;
    this.currentTrack = selection;
    writeStoredBool(BGM_STORAGE_KEY, true);
    writeStoredTrack(selection);
    this.manager.unlock();
    this.bgmStarted = true;
    this.manager.setBgmVolume(this.effectiveBgmGain());
    if (this.loadedTracks.has(selection)) {
      this.playingTrack = selection;
      this.manager.playBgm(selection, { loop: true, volume: 0.88, fadeMs: 450 });
    } else {
      this.playingTrack = null;
    }
    return this.getBgmTrackMeta();
  }

  getBgmVolume(): number {
    return this.bgmVolume;
  }

  setBgmVolume(volume: number, persist = true): number {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : DEFAULT_BGM_VOLUME_NORM));
    this.bgmVolume = clamped;
    if (persist) {
      writeStoredVolume(BGM_VOLUME_STORAGE_KEY, clamped);
    }
    this.manager.setBgmVolume(this.effectiveBgmGain());
    return this.bgmVolume;
  }

  setBgmEnabled(enabled: boolean): boolean {
    this.bgmEnabled = enabled;
    writeStoredBool(BGM_STORAGE_KEY, enabled);
    this.manager.setBgmVolume(this.effectiveBgmGain());
    if (enabled) {
      this.unlockAndStartBgm();
    } else {
      this.manager.stopBgm();
      this.playingTrack = null;
    }
    return this.bgmEnabled;
  }

  toggleBgm(): boolean {
    return this.setBgmEnabled(!this.bgmEnabled);
  }

  isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  setSeEnabled(enabled: boolean): boolean {
    this.seEnabled = enabled;
    writeStoredBool(SE_STORAGE_KEY, enabled);
    this.manager.setSfxVolume(enabled ? DEFAULT_SE_VOLUME : 0);
    return this.seEnabled;
  }

  toggleSe(): boolean {
    return this.setSeEnabled(!this.seEnabled);
  }

  isSeEnabled(): boolean {
    return this.seEnabled;
  }

  private getCtxAndOut(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.seEnabled) return null;
    this.manager.unlock();
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return { ctx, out };
  }

  playUi(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playPick(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Soft tactile wooden marimba tap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(370, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playSnap(streak = 0): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const ratio = PENTATONIC_RATIOS[streak % PENTATONIC_RATIOS.length];
    const baseFreq = 392 * ratio; // G4 pentatonic

    // Tactile crisp click layer
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1100, now);
    clickOsc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.24, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    clickOsc.connect(clickGain);
    clickGain.connect(out);
    clickOsc.start(now);
    clickOsc.stop(now + 0.05);

    // Warm harmonic chime pair
    const notes = [baseFreq, baseFreq * 1.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.25 : 0.14, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  playInvalid(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.13);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playHint(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [587.33, 880].forEach((freq, i) => {
      const start = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.37);
    });
  }

  playLandmark(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.055;

    // Gentle crystalline 3-note discovery chime (E5 -> G#5 -> B5)
    const chimeNotes = [659.25, 830.61, 987.77];
    chimeNotes.forEach((freq, idx) => {
      const start = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(idx === 2 ? 0.16 : 0.13, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  playVictory(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const arpeggio = [392.0, 493.88, 587.33, 739.99, 783.99, 987.77, 1174.66];
    arpeggio.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
