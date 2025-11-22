export type Theme = 'purple' | 'blue' | 'dark'
export type Language = 'tr' | 'en'
export type VideoPlayer = 'exoplayer' | 'videojsplayer' | 'nativeplayer' | 'ijkplayer'
export type BufferMode = 'low' | 'medium' | 'high'

export interface Settings {
  theme: Theme
  language: Language
  subtitlesEnabled: boolean
  autoplay: boolean
  videoPlayer: VideoPlayer
  bufferMode: BufferMode
  hardwareAcceleration: boolean
  preloadNextChannel: boolean
}

const SETTINGS_KEY = 'sas_player_settings'

export const defaultSettings: Settings = {
  theme: 'purple',
  language: 'tr',
  subtitlesEnabled: true,
  autoplay: true,
  videoPlayer: 'exoplayer',
  bufferMode: 'medium',
  hardwareAcceleration: true,
  preloadNextChannel: true
}

export function getSettings(): Settings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY)
    if (stored) {
      return { ...defaultSettings, ...JSON.parse(stored) }
    }
  } catch (err) {
    console.error('Failed to load settings:', err)
  }
  return defaultSettings
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    applyTheme(settings.theme)
  } catch (err) {
    console.error('Failed to save settings:', err)
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme)
}

export const translations = {
  tr: {
    player: 'Player',
    channels: 'Kanallar',
    settings: 'Ayarlar',
    activation: 'Aktivasyon',
    devices: 'Cihazlarım',
    admin: 'Yönetim',
    logout: 'Çıkış',
    login: 'Giriş',
    theme: 'Tema',
    language: 'Dil',
    subtitles: 'Altyazı',
    autoplay: 'Otomatik Oynat',
    nowPlaying: 'Şimdi Oynatılıyor',
    noChannels: 'Kanal bulunamadı',
    loading: 'Yükleniyor...',
    category: 'Kategori',
    allChannels: 'Tüm Kanallar',
    videoPlayer: 'Video Oynatıcı',
    bufferMode: 'Buffer Modu',
    hardwareAcceleration: 'Donanım Hızlandırma',
    preloadNextChannel: 'Sonraki Kanalı Ön Yükle',
    performance: 'Performans',
    playback: 'Oynatma'
  },
  en: {
    player: 'Player',
    channels: 'Channels',
    settings: 'Settings',
    activation: 'Activation',
    devices: 'My Devices',
    admin: 'Management',
    logout: 'Logout',
    login: 'Login',
    theme: 'Theme',
    language: 'Language',
    subtitles: 'Subtitles',
    autoplay: 'Autoplay',
    nowPlaying: 'Now Playing',
    noChannels: 'No channels found',
    loading: 'Loading...',
    category: 'Category',
    allChannels: 'All Channels',
    videoPlayer: 'Video Player',
    bufferMode: 'Buffer Mode',
    hardwareAcceleration: 'Hardware Acceleration',
    preloadNextChannel: 'Preload Next Channel',
    performance: 'Performance',
    playback: 'Playback'
  }
}
