import { Channel } from '../lib/supabase'

interface ChannelListProps {
  channels: Channel[]
  selectedChannel: Channel | null
  onSelectChannel: (channel: Channel) => void
  onAddToPlaylist?: (channel: Channel) => void
}

export default function ChannelList({
  channels,
  selectedChannel,
  onSelectChannel,
  onAddToPlaylist
}: ChannelListProps) {
  const categories = Array.from(new Set(channels.map(c => c.category)))

  return (
    <div className="channel-list">
      <div className="channel-list-header">
        <h2>Kanallar</h2>
        <span className="channel-count">{channels.length} kanal</span>
      </div>

      {categories.map(category => {
        const categoryChannels = channels.filter(c => c.category === category)
        return (
          <div key={category} className="channel-category">
            <h3 className="category-title">{category}</h3>
            <div className="channels">
              {categoryChannels.map(channel => (
                <div
                  key={channel.id}
                  className={`channel-item ${selectedChannel?.id === channel.id ? 'active' : ''}`}
                  onClick={() => onSelectChannel(channel)}
                >
                  <div className="channel-logo">
                    {channel.logo_url ? (
                      <img src={channel.logo_url} alt={channel.name} />
                    ) : (
                      <div className="logo-placeholder">{channel.name.charAt(0)}</div>
                    )}
                  </div>
                  <div className="channel-info">
                    <div className="channel-name">{channel.name}</div>
                    <div className="channel-category-badge">{channel.category}</div>
                  </div>
                  {onAddToPlaylist && (
                    <button
                      className="add-to-playlist-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        onAddToPlaylist(channel)
                      }}
                      title="Playlist'e ekle"
                    >
                      +
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
