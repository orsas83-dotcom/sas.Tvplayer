import { useEffect, useState } from 'react'
import { supabase, Channel } from '../lib/supabase'

export default function Admin() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    logo_url: '',
    stream_url: '',
    category: 'General',
    is_active: true
  })

  useEffect(() => {
    loadChannels()
  }, [])

  async function loadChannels() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('channels')
        .select('*')
        .order('order_index')

      if (error) throw error
      setChannels(data || [])
    } catch (err) {
      alert('Kanallar yüklenemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    try {
      if (editingChannel) {
        const { error } = await supabase
          .from('channels')
          .update(formData)
          .eq('id', editingChannel.id)

        if (error) throw error
        alert('Kanal güncellendi')
      } else {
        const { error } = await supabase
          .from('channels')
          .insert([{ ...formData, order_index: channels.length }])

        if (error) throw error
        alert('Kanal eklendi')
      }

      setFormData({ name: '', logo_url: '', stream_url: '', category: 'General', is_active: true })
      setEditingChannel(null)
      setShowAddForm(false)
      loadChannels()
    } catch (err) {
      alert('İşlem başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Bu kanalı silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('channels')
        .delete()
        .eq('id', id)

      if (error) throw error
      alert('Kanal silindi')
      loadChannels()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function toggleActive(channel: Channel) {
    try {
      const { error } = await supabase
        .from('channels')
        .update({ is_active: !channel.is_active })
        .eq('id', channel.id)

      if (error) throw error
      loadChannels()
    } catch (err) {
      alert('Güncelleme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  function startEdit(channel: Channel) {
    setEditingChannel(channel)
    setFormData({
      name: channel.name,
      logo_url: channel.logo_url || '',
      stream_url: channel.stream_url,
      category: channel.category,
      is_active: channel.is_active
    })
    setShowAddForm(true)
  }

  function cancelEdit() {
    setEditingChannel(null)
    setFormData({ name: '', logo_url: '', stream_url: '', category: 'General', is_active: true })
    setShowAddForm(false)
  }

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Kanal Yönetimi</h1>
        <button
          className="btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? 'İptal' : '+ Yeni Kanal Ekle'}
        </button>
      </div>

      {showAddForm && (
        <div className="channel-form-card">
          <h2>{editingChannel ? 'Kanal Düzenle' : 'Yeni Kanal Ekle'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Kanal Adı *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Logo URL</label>
              <input
                type="url"
                value={formData.logo_url}
                onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                placeholder="https://example.com/logo.png"
              />
            </div>

            <div className="form-group">
              <label>Stream URL *</label>
              <input
                type="url"
                value={formData.stream_url}
                onChange={(e) => setFormData({ ...formData, stream_url: e.target.value })}
                placeholder="https://example.com/stream.m3u8"
                required
              />
            </div>

            <div className="form-group">
              <label>Kategori</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="General">Genel</option>
                <option value="News">Haber</option>
                <option value="Sports">Spor</option>
                <option value="Entertainment">Eğlence</option>
                <option value="Movies">Film</option>
                <option value="Series">Dizi</option>
                <option value="Kids">Çocuk</option>
                <option value="Music">Müzik</option>
              </select>
            </div>

            <div className="form-group-checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                />
                Aktif
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary">
                {editingChannel ? 'Güncelle' : 'Ekle'}
              </button>
              <button type="button" className="btn-secondary" onClick={cancelEdit}>
                İptal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="channels-table">
        <table>
          <thead>
            <tr>
              <th>Logo</th>
              <th>Kanal Adı</th>
              <th>Kategori</th>
              <th>Stream URL</th>
              <th>Durum</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((channel) => (
              <tr key={channel.id}>
                <td>
                  {channel.logo_url ? (
                    <img src={channel.logo_url} alt={channel.name} className="table-logo" />
                  ) : (
                    <div className="table-logo-placeholder">{channel.name.charAt(0)}</div>
                  )}
                </td>
                <td>{channel.name}</td>
                <td><span className="category-badge">{channel.category}</span></td>
                <td className="url-cell">{channel.stream_url}</td>
                <td>
                  <button
                    className={`status-badge ${channel.is_active ? 'active' : 'inactive'}`}
                    onClick={() => toggleActive(channel)}
                  >
                    {channel.is_active ? 'Aktif' : 'Pasif'}
                  </button>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      className="btn-edit"
                      onClick={() => startEdit(channel)}
                      title="Düzenle"
                    >
                      ✏️
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(channel.id)}
                      title="Sil"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
