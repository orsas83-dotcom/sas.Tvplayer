import { useEffect, useState, useRef, useCallback } from 'react'
import { supabase, Channel } from '../lib/supabase'
import VideoPlayer from '../components/VideoPlayer'
import { getSettings, saveSettings, translations, Settings } from '../lib/settings'

export default function PlayerEnhanced() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [settings, setSettings] = useState<Settings>(getSettings())
  const [showSettings, setShowSettings] = useState(false)
  const [showChannels, setShowChannels] = useState(true)
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const channelListRef = useRef<HTMLDivElement>(null)

  const t = translations[settings.language]

  useEffect(() => {
    loadChannels()
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch(e.key) {
        case 'ArrowUp':
          e.preventDefault()
          navigateChannel(-1)
          break
        case 'ArrowDown':
          e.preventDefault()
          navigateChannel(1)
          break
        case 'ArrowLeft':
          e.preventDefault()
          setShowChannels(prev => !prev)
          break
        case 'ArrowRight':
          e.preventDefault()
          setShowChannels(prev => !prev)
          break
        case 'Enter':
          e.preventDefault()
          if (showChannels && selectedChannel) {
            setShowChannels(false)
          }
          break
        case 'Backspace':
        case 'Escape':
          e.preventDefault()
          setShowChannels(true)
          break
        case 's':
        case 'S':
          e.preventDefault()
          setShowSettings(prev => !prev)
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [channels, selectedIndex, showChannels])

  async function loadChannels() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('channels')
        .select('*')
        .eq('is_active', true)
        .order('order_index')

      if (error) throw error

      setChannels(data || [])
      if (data && data.length > 0) {
        setSelectedChannel(data[0])
        setSelectedIndex(0)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kanallar yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  const navigateChannel = useCallback((direction: number) => {
    const filteredChannels = filterCategory === 'all'
      ? channels
      : channels.filter(c => c.category === filterCategory)

    if (filteredChannels.length === 0) return

    const currentFilteredIndex = filteredChannels.findIndex(c => c.id === selectedChannel?.id)
    let newIndex = currentFilteredIndex + direction

    if (newIndex < 0) newIndex = filteredChannels.length - 1
    if (newIndex >= filteredChannels.length) newIndex = 0

    const newChannel = filteredChannels[newIndex]
    setSelectedChannel(newChannel)
    setSelectedIndex(channels.findIndex(c => c.id === newChannel.id))
    setShowChannels(true)

    setTimeout(() => {
      const element = document.getElementById(`channel-${newChannel.id}`)
      element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 0)
  }, [channels, selectedChannel, filterCategory])

  const handleSettingChange = (key: keyof Settings, value: any) => {
    const newSettings = { ...settings, [key]: value }
    setSettings(newSettings)
    saveSettings(newSettings)
    if (key === 'theme') {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

  const categories = ['all', ...Array.from(new Set(channels.map(c => c.category)))]

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <span className="loading-logo">⭐</span>
          <div className="spinner-purple"></div>
          <p>{t.loading}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-screen">
        <p className="error-message">{error}</p>
        <button onClick={loadChannels} className="btn-retry">Tekrar Dene</button>
      </div>
    )
  }

  const filteredChannels = filterCategory === 'all'
    ? channels
    : channels.filter(c => c.category === filterCategory)

  return (
    <div className="player-enhanced">
      {selectedChannel && (
        <div className="video-fullscreen">
          <VideoPlayer
            src={selectedChannel.stream_url}
            poster={selectedChannel.logo_url || undefined}
          />

          <div className="player-overlay">
            <div className="player-info">
              <div className="channel-badge">
                <span className="channel-logo">⭐</span>
                <div className="channel-details">
                  <h2>{selectedChannel.name}</h2>
                  <span className="category-tag">{selectedChannel.category}</span>
                </div>
              </div>
              <div className="controls-hint">
                <span>↑↓ Kanal Değiştir</span>
                <span>←→ Liste</span>
                <span>S Ayarlar</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={`channel-sidebar ${showChannels ? 'visible' : 'hidden'}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="sidebar-logo">⭐</span>
            <span className="sidebar-title">SAS Player</span>
          </div>
          <button className="btn-close" onClick={() => setShowChannels(false)}>×</button>
        </div>

        <div className="category-filter">
          {categories.map(cat => (
            <button
              key={cat}
              className={`category-btn ${filterCategory === cat ? 'active' : ''}`}
              onClick={() => setFilterCategory(cat)}
            >
              {cat === 'all' ? t.allChannels : cat}
            </button>
          ))}
        </div>

        <div className="channels-scroll" ref={channelListRef}>
          {filteredChannels.map((channel, idx) => (
            <div
              key={channel.id}
              id={`channel-${channel.id}`}
              className={`channel-item-enhanced ${selectedChannel?.id === channel.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedChannel(channel)
                setSelectedIndex(channels.findIndex(c => c.id === channel.id))
                setShowChannels(false)
              }}
            >
              <div className="channel-number">{idx + 1}</div>
              {channel.logo_url ? (
                <img src={channel.logo_url} alt={channel.name} className="channel-thumb" />
              ) : (
                <div className="channel-thumb-placeholder">⭐</div>
              )}
              <div className="channel-text">
                <div className="channel-title">{channel.name}</div>
                <div className="channel-category">{channel.category}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showSettings && (
        <div className="settings-overlay" onClick={() => setShowSettings(false)}>
          <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
            <div className="settings-header">
              <h2>{t.settings}</h2>
              <button className="btn-close" onClick={() => setShowSettings(false)}>×</button>
            </div>

            <div className="settings-content">
              <h3 className="settings-section-title">Genel</h3>
              <div className="setting-item">
                <label>{t.theme}</label>
                <select
                  value={settings.theme}
                  onChange={(e) => handleSettingChange('theme', e.target.value)}
                >
                  <option value="purple">Purple</option>
                  <option value="blue">Blue</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <div className="setting-item">
                <label>{t.language}</label>
                <select
                  value={settings.language}
                  onChange={(e) => handleSettingChange('language', e.target.value)}
                >
                  <option value="tr">Türkçe</option>
                  <option value="en">English</option>
                </select>
              </div>

              <h3 className="settings-section-title">{t.playback}</h3>
              <div className="setting-item">
                <label>{t.videoPlayer}</label>
                <select
                  value={settings.videoPlayer}
                  onChange={(e) => handleSettingChange('videoPlayer', e.target.value)}
                >
                  <option value="exoplayer">ExoPlayer (Önerilen)</option>
                  <option value="videojsplayer">Video.js Player</option>
                  <option value="nativeplayer">Native Player</option>
                  <option value="ijkplayer">IJK Player</option>
                </select>
                <span className="setting-hint">Android için ExoPlayer en iyi performansı verir</span>
              </div>

              <div className="setting-item">
                <label>{t.bufferMode}</label>
                <select
                  value={settings.bufferMode}
                  onChange={(e) => handleSettingChange('bufferMode', e.target.value)}
                >
                  <option value="low">Düşük (Hızlı Başlama)</option>
                  <option value="medium">Orta (Dengeli)</option>
                  <option value="high">Yüksek (Kesintisiz)</option>
                </select>
              </div>

              <div className="setting-item">
                <label>
                  <input
                    type="checkbox"
                    checked={settings.hardwareAcceleration}
                    onChange={(e) => handleSettingChange('hardwareAcceleration', e.target.checked)}
                  />
                  {t.hardwareAcceleration}
                </label>
                <span className="setting-hint">Daha iyi performans için önerilir</span>
              </div>

              <div className="setting-item">
                <label>
                  <input
                    type="checkbox"
                    checked={settings.preloadNextChannel}
                    onChange={(e) => handleSettingChange('preloadNextChannel', e.target.checked)}
                  />
                  {t.preloadNextChannel}
                </label>
                <span className="setting-hint">Kanal değiştirmeyi hızlandırır</span>
              </div>

              <div className="setting-item">
                <label>
                  <input
                    type="checkbox"
                    checked={settings.subtitlesEnabled}
                    onChange={(e) => handleSettingChange('subtitlesEnabled', e.target.checked)}
                  />
                  {t.subtitles}
                </label>
              </div>

              <div className="setting-item">
                <label>
                  <input
                    type="checkbox"
                    checked={settings.autoplay}
                    onChange={(e) => handleSettingChange('autoplay', e.target.checked)}
                  />
                  {t.autoplay}
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
