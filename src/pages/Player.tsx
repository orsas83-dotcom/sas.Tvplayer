import { useEffect, useState } from 'react'
import { supabase, Channel } from '../lib/supabase'
import VideoPlayer from '../components/VideoPlayer'
import ChannelList from '../components/ChannelList'

export default function Player() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadChannels()
  }, [])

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
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kanallar yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Kanallar yükleniyor...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <button onClick={loadChannels}>Tekrar Dene</button>
      </div>
    )
  }

  return (
    <div className="player-page">
      <div className="player-container">
        {selectedChannel ? (
          <div className="video-section">
            <VideoPlayer
              src={selectedChannel.stream_url}
              poster={selectedChannel.logo_url || undefined}
            />
            <div className="now-playing">
              <h1>{selectedChannel.name}</h1>
              <span className="category-badge">{selectedChannel.category}</span>
            </div>
          </div>
        ) : (
          <div className="no-channel">
            <p>Kanal seçilmedi</p>
          </div>
        )}
      </div>

      <div className="sidebar">
        <ChannelList
          channels={channels}
          selectedChannel={selectedChannel}
          onSelectChannel={setSelectedChannel}
        />
      </div>
    </div>
  )
}
