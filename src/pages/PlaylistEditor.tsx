import { useState, useEffect } from 'react'
import { supabase, XtreamAccount, Playlist } from '../lib/supabase'

export default function PlaylistEditor() {
  const [xtreamAccounts, setXtreamAccounts] = useState<XtreamAccount[]>([])
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [activeTab, setActiveTab] = useState<'xtream' | 'm3u'>('xtream')
  const [loading, setLoading] = useState(true)

  const [xtreamForm, setXtreamForm] = useState({
    name: '',
    server_url: '',
    username: '',
    password: ''
  })

  const [m3uForm, setM3uForm] = useState({
    name: '',
    url: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      await Promise.all([loadXtreamAccounts(), loadPlaylists()])
    } finally {
      setLoading(false)
    }
  }

  async function loadXtreamAccounts() {
    const { data, error } = await supabase
      .from('xtream_accounts')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    setXtreamAccounts(data || [])
  }

  async function loadPlaylists() {
    const { data, error } = await supabase
      .from('playlists')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    setPlaylists(data || [])
  }

  async function handleXtreamSubmit(e: React.FormEvent) {
    e.preventDefault()

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Oturum açmanız gerekiyor')

      const { error } = await supabase
        .from('xtream_accounts')
        .insert([{
          user_id: user.id,
          ...xtreamForm
        }])

      if (error) throw error

      alert('Xtream Codes hesabı başarıyla eklendi!')
      setXtreamForm({ name: '', server_url: '', username: '', password: '' })
      loadXtreamAccounts()
    } catch (err) {
      alert('Hata: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function handleM3uSubmit(e: React.FormEvent) {
    e.preventDefault()

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Oturum açmanız gerekiyor')

      const { error } = await supabase
        .from('playlists')
        .insert([{
          user_id: user.id,
          name: m3uForm.name,
          type: 'm3u',
          url: m3uForm.url,
          is_active: true
        }])

      if (error) throw error

      alert('M3U playlist başarıyla eklendi!')
      setM3uForm({ name: '', url: '' })
      loadPlaylists()
    } catch (err) {
      alert('Hata: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function deleteXtreamAccount(id: string) {
    if (!confirm('Bu hesabı silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('xtream_accounts')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadXtreamAccounts()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function deletePlaylist(id: string) {
    if (!confirm('Bu playlist\'i silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('playlists')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadPlaylists()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="playlist-editor">
      <div className="page-header purple-gradient">
        <h1>📺 Playlist Yönetimi</h1>
        <p>Xtream Codes ve M3U playlist\'lerinizi yönetin</p>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'xtream' ? 'active' : ''}`}
          onClick={() => setActiveTab('xtream')}
        >
          🔌 Xtream Codes API
        </button>
        <button
          className={`tab ${activeTab === 'm3u' ? 'active' : ''}`}
          onClick={() => setActiveTab('m3u')}
        >
          📄 M3U Playlist
        </button>
      </div>

      {activeTab === 'xtream' ? (
        <div className="content-section">
          <div className="form-card purple-border">
            <h2>Yeni Xtream Codes Hesabı Ekle</h2>
            <form onSubmit={handleXtreamSubmit}>
              <div className="form-group">
                <label>Hesap Adı *</label>
                <input
                  type="text"
                  value={xtreamForm.name}
                  onChange={(e) => setXtreamForm({ ...xtreamForm, name: e.target.value })}
                  placeholder="Örn: Ana Hesabım"
                  required
                />
              </div>

              <div className="form-group">
                <label>Server URL *</label>
                <input
                  type="text"
                  value={xtreamForm.server_url}
                  onChange={(e) => setXtreamForm({ ...xtreamForm, server_url: e.target.value })}
                  placeholder="http://server.com:8080"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Kullanıcı Adı *</label>
                  <input
                    type="text"
                    value={xtreamForm.username}
                    onChange={(e) => setXtreamForm({ ...xtreamForm, username: e.target.value })}
                    placeholder="username"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Şifre *</label>
                  <input
                    type="password"
                    value={xtreamForm.password}
                    onChange={(e) => setXtreamForm({ ...xtreamForm, password: e.target.value })}
                    placeholder="password"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary btn-large">
                Hesap Ekle
              </button>
            </form>
          </div>

          <div className="accounts-list">
            <h2>Kayıtlı Hesaplar ({xtreamAccounts.length})</h2>
            {xtreamAccounts.length === 0 ? (
              <div className="empty-state">
                <p>🔌</p>
                <span>Henüz Xtream Codes hesabı eklemediniz</span>
              </div>
            ) : (
              <div className="accounts-grid">
                {xtreamAccounts.map((account) => (
                  <div key={account.id} className="account-card purple-border">
                    <div className="account-header">
                      <h3>{account.name}</h3>
                      <span className={`status-badge ${account.is_active ? 'active' : 'inactive'}`}>
                        {account.is_active ? 'Aktif' : 'Pasif'}
                      </span>
                    </div>
                    <div className="account-details">
                      <div className="detail-row">
                        <span className="label">Server:</span>
                        <span className="value">{account.server_url}</span>
                      </div>
                      <div className="detail-row">
                        <span className="label">Kullanıcı:</span>
                        <span className="value">{account.username}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteXtreamAccount(account.id)}
                      className="btn-danger btn-small"
                    >
                      Sil
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="content-section">
          <div className="form-card purple-border">
            <h2>M3U Playlist Ekle</h2>
            <form onSubmit={handleM3uSubmit}>
              <div className="form-group">
                <label>Playlist Adı *</label>
                <input
                  type="text"
                  value={m3uForm.name}
                  onChange={(e) => setM3uForm({ ...m3uForm, name: e.target.value })}
                  placeholder="Örn: Ana Liste"
                  required
                />
              </div>

              <div className="form-group">
                <label>M3U URL *</label>
                <input
                  type="text"
                  value={m3uForm.url}
                  onChange={(e) => setM3uForm({ ...m3uForm, url: e.target.value })}
                  placeholder="http://example.com/playlist.m3u8"
                  required
                />
              </div>

              <button type="submit" className="btn-primary btn-large">
                Playlist Ekle
              </button>
            </form>
          </div>

          <div className="accounts-list">
            <h2>M3U Playlists ({playlists.filter(p => p.type === 'm3u').length})</h2>
            {playlists.filter(p => p.type === 'm3u').length === 0 ? (
              <div className="empty-state">
                <p>📄</p>
                <span>Henüz M3U playlist eklemediniz</span>
              </div>
            ) : (
              <div className="accounts-grid">
                {playlists.filter(p => p.type === 'm3u').map((playlist) => (
                  <div key={playlist.id} className="account-card purple-border">
                    <div className="account-header">
                      <h3>{playlist.name}</h3>
                      <span className={`status-badge ${playlist.is_active ? 'active' : 'inactive'}`}>
                        {playlist.is_active ? 'Aktif' : 'Pasif'}
                      </span>
                    </div>
                    <div className="account-details">
                      <div className="detail-row">
                        <span className="label">URL:</span>
                        <span className="value">{playlist.url}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => deletePlaylist(playlist.id)}
                      className="btn-danger btn-small"
                    >
                      Sil
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
