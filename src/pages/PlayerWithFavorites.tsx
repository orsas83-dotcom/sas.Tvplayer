import { useEffect, useState, useRef, useCallback } from 'react'
import { supabase, Channel, Bouquet, Category, Favorite } from '../lib/supabase'
import VideoPlayer from '../components/VideoPlayer'
import { getSettings, saveSettings, translations, Settings } from '../lib/settings'

type ViewMode = 'all' | 'favorites' | 'bouquet' | 'category'

export default function PlayerWithFavorites() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [bouquets, setBouquets] = useState<Bouquet[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('all')
  const [selectedBouquet, setSelectedBouquet] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSidebar, setShowSidebar] = useState(true)
  const [settings, setSettings] = useState<Settings>(getSettings())
  const [showSettings, setShowSettings] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [longPressProgress, setLongPressProgress] = useState(0)
  const [showLongPressHint, setShowLongPressHint] = useState(false)

  const longPressTimer = useRef<NodeJS.Timeout | null>(null)
  const longPressInterval = useRef<NodeJS.Timeout | null>(null)

  const t = translations[settings.language]

  useEffect(() => {
    loadUser()
    loadData()
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return

      switch(e.key) {
        case 'ArrowUp':
        case 'Up':
        case 'w':
        case 'W':
          e.preventDefault()
          navigateChannel(-1)
          break
        case 'ArrowDown':
        case 'Down':
        case 's':
        case 'S':
          e.preventDefault()
          navigateChannel(1)
          break
        case 'ArrowLeft':
        case 'Left':
        case 'a':
        case 'A':
          e.preventDefault()
          setShowSidebar(true)
          break
        case 'ArrowRight':
        case 'Right':
        case 'd':
        case 'D':
          e.preventDefault()
          setShowSidebar(false)
          break
        case 'Enter':
        case 'MediaPlayPause':
          e.preventDefault()
          if (selectedChannel && user) {
            startLongPress()
          }
          break
        case 'Escape':
        case 'Back':
        case 'Backspace':
          e.preventDefault()
          if (showSettings) {
            setShowSettings(false)
          } else {
            setShowSidebar(prev => !prev)
          }
          break
        case 'f':
        case 'F':
        case 'MediaFavorite':
          e.preventDefault()
          if (selectedChannel && user) {
            toggleFavorite(selectedChannel.id)
          }
          break
        case 'ChannelUp':
          e.preventDefault()
          navigateChannel(-1)
          break
        case 'ChannelDown':
          e.preventDefault()
          navigateChannel(1)
          break
        case 'Menu':
        case 'm':
        case 'M':
          e.preventDefault()
          setShowSettings(prev => !prev)
          break
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'MediaPlayPause') {
        cancelLongPress()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      cancelLongPress()
    }
  }, [channels, selectedChannel, viewMode, user, showSettings])

  const startLongPress = () => {
    setShowLongPressHint(true)
    setLongPressProgress(0)

    let progress = 0
    longPressInterval.current = setInterval(() => {
      progress += 3.33
      setLongPressProgress(progress)
    }, 100)

    longPressTimer.current = setTimeout(() => {
      if (selectedChannel && user) {
        toggleFavorite(selectedChannel.id)
        setShowLongPressHint(false)
        setLongPressProgress(0)
      }
      cancelLongPress()
    }, 3000)
  }

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
    if (longPressInterval.current) {
      clearInterval(longPressInterval.current)
      longPressInterval.current = null
    }
    setShowLongPressHint(false)
    setLongPressProgress(0)
  }

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    if (user) {
      loadFavorites(user.id)
    }
  }

  async function loadData() {
    try {
      setLoading(true)
      await Promise.all([
        loadChannels(),
        loadBouquets(),
        loadCategories()
      ])
    } finally {
      setLoading(false)
    }
  }

  async function loadChannels() {
    const { data, error } = await supabase
      .from('channels')
      .select('*')
      .eq('is_active', true)
      .order('order_index')

    if (error) throw error
    setChannels(data || [])
    if (data && data.length > 0 && !selectedChannel) {
      setSelectedChannel(data[0])
    }
  }

  async function loadBouquets() {
    const { data, error } = await supabase
      .from('bouquets')
      .select('*')
      .eq('is_active', true)
      .order('order_index')

    if (error) throw error
    setBouquets(data || [])
  }

  async function loadCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('order_index')

    if (error) throw error
    setCategories(data || [])
  }

  async function loadFavorites(userId: string) {
    const { data, error } = await supabase
      .from('favorites')
      .select('channel_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    setFavorites((data || []).map(f => f.channel_id))
  }

  async function toggleFavorite(channelId: string) {
    if (!user) return

    const isFavorite = favorites.includes(channelId)

    if (isFavorite) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('channel_id', channelId)

      if (!error) {
        setFavorites(favorites.filter(id => id !== channelId))
      }
    } else {
      const { error } = await supabase
        .from('favorites')
        .insert({ user_id: user.id, channel_id: channelId })

      if (!error) {
        setFavorites([channelId, ...favorites])
      }
    }
  }

  const getFilteredChannels = () => {
    if (viewMode === 'favorites') {
      return channels
        .filter(c => favorites.includes(c.id))
        .sort((a, b) => favorites.indexOf(a.id) - favorites.indexOf(b.id))
    } else if (viewMode === 'category' && selectedCategory) {
      return channels.filter(c => c.category === selectedCategory)
    }
    return channels
  }

  const navigateChannel = useCallback((direction: number) => {
    const filtered = getFilteredChannels()
    if (filtered.length === 0) return

    const currentIndex = filtered.findIndex(c => c.id === selectedChannel?.id)
    let newIndex = currentIndex + direction

    if (newIndex < 0) newIndex = filtered.length - 1
    if (newIndex >= filtered.length) newIndex = 0

    const newChannel = filtered[newIndex]
    setSelectedChannel(newChannel)
    setShowSidebar(true)

    setTimeout(() => {
      document.getElementById(`channel-${newChannel.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 0)
  }, [channels, selectedChannel, viewMode, selectedCategory, favorites])

  const handleSettingChange = (key: keyof Settings, value: any) => {
    const newSettings = { ...settings, [key]: value }
    setSettings(newSettings)
    saveSettings(newSettings)
    if (key === 'theme') {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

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

  const filteredChannels = getFilteredChannels()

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
                {user && (
                  <button
                    className={`btn-favorite ${favorites.includes(selectedChannel.id) ? 'active' : ''}`}
                    onClick={() => toggleFavorite(selectedChannel.id)}
                  >
                    {favorites.includes(selectedChannel.id) ? '⭐' : '☆'}
                  </button>
                )}
              </div>
              <div className="controls-hint">
                <span>↑↓ Kanal</span>
                <span>←→ Liste</span>
                <span>OK 3sn Favori</span>
                <span>M Menü</span>
                <span>⬅ Geri</span>
              </div>
            </div>

            {showLongPressHint && (
              <div className="long-press-indicator">
                <div className="long-press-circle">
                  <svg viewBox="0 0 100 100">
                    <circle
                      className="progress-bg"
                      cx="50"
                      cy="50"
                      r="45"
                    />
                    <circle
                      className="progress-bar"
                      cx="50"
                      cy="50"
                      r="45"
                      style={{
                        strokeDasharray: `${2 * Math.PI * 45}`,
                        strokeDashoffset: `${2 * Math.PI * 45 * (1 - longPressProgress / 100)}`
                      }}
                    />
                  </svg>
                  <div className="long-press-icon">⭐</div>
                </div>
                <p className="long-press-text">Favorilere eklemek için basılı tut</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`channel-sidebar ${showSidebar ? 'visible' : 'hidden'}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="sidebar-logo">⭐</span>
            <span className="sidebar-title">SAS Player</span>
          </div>
          <button className="btn-close" onClick={() => setShowSidebar(false)}>×</button>
        </div>

        <div className="view-modes">
          <button
            className={`view-mode-btn ${viewMode === 'all' ? 'active' : ''}`}
            onClick={() => { setViewMode('all'); setSelectedCategory(null); }}
          >
            📺 Tümü
          </button>
          {user && (
            <button
              className={`view-mode-btn ${viewMode === 'favorites' ? 'active' : ''}`}
              onClick={() => { setViewMode('favorites'); setSelectedCategory(null); }}
            >
              ⭐ Favoriler ({favorites.length})
            </button>
          )}
        </div>

        <div className="category-filter">
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`category-btn ${selectedCategory === cat.name ? 'active' : ''}`}
              style={{ borderColor: cat.color }}
              onClick={() => {
                setViewMode('category')
                setSelectedCategory(cat.name)
              }}
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>

        <div className="channels-scroll">
          {filteredChannels.length === 0 ? (
            <div className="empty-channels">
              <p>📺</p>
              <span>Kanal bulunamadı</span>
            </div>
          ) : (
            filteredChannels.map((channel, idx) => (
              <div
                key={channel.id}
                id={`channel-${channel.id}`}
                className={`channel-item-enhanced ${selectedChannel?.id === channel.id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedChannel(channel)
                  setShowSidebar(false)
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
                {user && favorites.includes(channel.id) && (
                  <span className="favorite-badge">⭐</span>
                )}
              </div>
            ))
          )}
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
              <h3 className="settings-section-title">Görünüm</h3>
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

              <h3 className="settings-section-title">{t.performance}</h3>
              <div className="setting-item">
                <label>{t.videoPlayer}</label>
                <select
                  value={settings.videoPlayer}
                  onChange={(e) => handleSettingChange('videoPlayer', e.target.value)}
                >
                  <option value="exoplayer">ExoPlayer</option>
                  <option value="videojsplayer">Video.js</option>
                  <option value="nativeplayer">Native</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
