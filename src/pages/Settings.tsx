import { useEffect, useState } from 'react'
import { supabase, ApkVersion } from '../lib/supabase'

export default function Settings() {
  const [apkVersions, setApkVersions] = useState<ApkVersion[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    version_name: '',
    version_code: 1,
    download_url: '',
    changelog: '',
    min_android_version: 21,
    file_size: 0,
    is_latest: false
  })

  useEffect(() => {
    loadApkVersions()
  }, [])

  async function loadApkVersions() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('apk_versions')
        .select('*')
        .order('version_code', { ascending: false })

      if (error) throw error
      setApkVersions(data || [])
    } catch (err) {
      alert('APK versiyonları yüklenemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    try {
      if (formData.is_latest) {
        await supabase
          .from('apk_versions')
          .update({ is_latest: false })
          .eq('is_latest', true)
      }

      const { error } = await supabase
        .from('apk_versions')
        .insert([formData])

      if (error) throw error

      alert('APK versiyonu eklendi')
      setFormData({
        version_name: '',
        version_code: 1,
        download_url: '',
        changelog: '',
        min_android_version: 21,
        file_size: 0,
        is_latest: false
      })
      setShowAddForm(false)
      loadApkVersions()
    } catch (err) {
      alert('İşlem başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function setAsLatest(id: string) {
    try {
      await supabase
        .from('apk_versions')
        .update({ is_latest: false })
        .eq('is_latest', true)

      const { error } = await supabase
        .from('apk_versions')
        .update({ is_latest: true })
        .eq('id', id)

      if (error) throw error
      loadApkVersions()
    } catch (err) {
      alert('Güncelleme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function deleteVersion(id: string) {
    if (!confirm('Bu versiyonu silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('apk_versions')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadApkVersions()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const latestVersion = apkVersions.find(v => v.is_latest)

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>Ayarlar & APK Yönetimi</h1>
      </div>

      <div className="settings-section">
        <div className="section-header">
          <h2>Android APK İndirme</h2>
          <p>TV ve Android Box cihazlar için uygulama indirme linkleri</p>
        </div>

        {latestVersion && (
          <div className="apk-download-card">
            <div className="apk-icon">📱</div>
            <div className="apk-info">
              <h3>IPTV Player Android App</h3>
              <p className="version">Versiyon {latestVersion.version_name}</p>
              <p className="details">
                {formatFileSize(latestVersion.file_size)} •
                Min. Android {latestVersion.min_android_version}+
              </p>
              {latestVersion.changelog && (
                <div className="changelog">
                  <strong>Yenilikler:</strong>
                  <p>{latestVersion.changelog}</p>
                </div>
              )}
            </div>
            <a
              href={latestVersion.download_url}
              className="btn-download"
              download
              target="_blank"
              rel="noopener noreferrer"
            >
              APK İndir
            </a>
          </div>
        )}

        <div className="info-box" style={{marginBottom: '1.5rem', background: 'linear-gradient(135deg, #10b981, #059669)', borderColor: '#10b981'}}>
          <h3 style={{color: 'white'}}>🎁 7 Günlük Ücretsiz Deneme</h3>
          <ul>
            <li style={{color: 'rgba(255,255,255,0.9)'}}>Yeni cihazlar otomatik 7 günlük deneme alır</li>
            <li style={{color: 'rgba(255,255,255,0.9)'}}>İlk aktivasyonda deneme başlar</li>
            <li style={{color: 'rgba(255,255,255,0.9)'}}>Tüm özellikler deneme süresince kullanılabilir</li>
            <li style={{color: 'rgba(255,255,255,0.9)'}}>Kredi kartı gerekmez</li>
          </ul>
        </div>

        <div className="installation-guide">
          <h3>Kurulum Talimatları</h3>
          <div className="info-box" style={{marginBottom: '1rem', background: '#eff6ff', borderColor: '#3b82f6'}}>
            <p style={{margin: 0, color: '#1e40af'}}>
              <strong>📱 Minimum Gereksinimler:</strong> Android 7.0 (Nougat) ve üzeri
            </p>
          </div>
          <ol>
            <li>APK dosyasını Android cihazınıza indirin</li>
            <li>Ayarlar → Güvenlik → Bilinmeyen Kaynaklar'ı etkinleştirin</li>
            <li>İndirilen APK dosyasını açın ve yükleyin</li>
            <li>Uygulamayı açın - 7 günlük deneme otomatik başlar</li>
          </ol>
        </div>

        <div className="launcher-info-section">
          <h3>⭐ Android TV Launcher Modu</h3>
          <p>SAS Player, Android TV ve TV Box cihazlarında launcher (ana ekran) olarak ayarlanabilir</p>

          <div className="launcher-features">
            <div className="launcher-feature">
              <h4>🎯 Otomatik Başlatma</h4>
              <p>Cihaz açıldığında direkt IPTV oynatıcı başlar</p>
            </div>

            <div className="launcher-feature">
              <h4>🚀 Hızlı Erişim</h4>
              <p>Home tuşu ile doğrudan player'a dönüş</p>
            </div>

            <div className="launcher-feature">
              <h4>🎮 Kumanda Desteği</h4>
              <p>Tüm TV kumanda tuşları ile tam kontrol</p>
            </div>

            <div className="launcher-feature">
              <h4>🔒 Kiosk Modu</h4>
              <p>Sadece IPTV kullanımı için ideal</p>
            </div>
          </div>

          <div className="info-box" style={{marginTop: '1.5rem', borderColor: 'white'}}>
            <h3 style={{color: 'white'}}>Launcher Olarak Ayarlama</h3>
            <ul>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>Uygulamayı yükledikten sonra Home tuşuna basın</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>"Launcher seçin" menüsünde SAS Player'ı seçin</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>"Her zaman" veya "Varsayılan" olarak ayarlayın</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>Cihaz artık SAS Player ile başlayacak</li>
            </ul>
          </div>

          <div className="info-box" style={{marginTop: '1.5rem', borderColor: 'white'}}>
            <h3 style={{color: 'white'}}>🎮 Uzaktan Kumanda Tuşları</h3>
            <ul>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>↑↓ Ok Tuşları - Kanal değiştir</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>←→ Ok Tuşları - Kanal listesini aç/kapa</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>Channel +/- - Bir sonraki/önceki kanal</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>OK/Enter - Oynat/Duraklat</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>Back/Geri - Listeye dön</li>
              <li style={{color: 'rgba(255,255,255,0.9)'}}>Menu - Ayarlar menüsü</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <div className="section-header">
          <h2>APK Versiyon Yönetimi</h2>
          <button
            className="btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? 'İptal' : '+ Yeni Versiyon Ekle'}
          </button>
        </div>

        {showAddForm && (
          <div className="form-card">
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Versiyon Adı *</label>
                  <input
                    type="text"
                    value={formData.version_name}
                    onChange={(e) => setFormData({ ...formData, version_name: e.target.value })}
                    placeholder="1.0.0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Versiyon Kodu *</label>
                  <input
                    type="number"
                    value={formData.version_code}
                    onChange={(e) => setFormData({ ...formData, version_code: parseInt(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>İndirme URL *</label>
                <input
                  type="url"
                  value={formData.download_url}
                  onChange={(e) => setFormData({ ...formData, download_url: e.target.value })}
                  placeholder="https://example.com/app.apk"
                  required
                />
              </div>

              <div className="form-group">
                <label>Değişiklik Notları</label>
                <textarea
                  value={formData.changelog}
                  onChange={(e) => setFormData({ ...formData, changelog: e.target.value })}
                  placeholder="Bu versiyondaki yenilikler..."
                  rows={3}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Min. Android Versiyonu</label>
                  <input
                    type="number"
                    value={formData.min_android_version}
                    onChange={(e) => setFormData({ ...formData, min_android_version: parseInt(e.target.value) })}
                  />
                </div>

                <div className="form-group">
                  <label>Dosya Boyutu (bytes)</label>
                  <input
                    type="number"
                    value={formData.file_size}
                    onChange={(e) => setFormData({ ...formData, file_size: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-group-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.is_latest}
                    onChange={(e) => setFormData({ ...formData, is_latest: e.target.checked })}
                  />
                  En son versiyon olarak işaretle
                </label>
              </div>

              <button type="submit" className="btn-primary">Ekle</button>
            </form>
          </div>
        )}

        <div className="versions-list">
          {apkVersions.map((version) => (
            <div key={version.id} className="version-card">
              <div className="version-header">
                <div>
                  <h3>Versiyon {version.version_name}</h3>
                  <p className="version-code">Kod: {version.version_code}</p>
                </div>
                {version.is_latest && (
                  <span className="badge-latest">Güncel</span>
                )}
              </div>

              <div className="version-details">
                <p><strong>Boyut:</strong> {formatFileSize(version.file_size)}</p>
                <p><strong>Min. Android:</strong> {version.min_android_version}+</p>
                <p><strong>Yayın Tarihi:</strong> {formatDate(version.created_at)}</p>
                {version.changelog && (
                  <p className="changelog-text"><strong>Notlar:</strong> {version.changelog}</p>
                )}
              </div>

              <div className="version-actions">
                <a
                  href={version.download_url}
                  className="btn-secondary btn-sm"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  İndir
                </a>
                {!version.is_latest && (
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => setAsLatest(version.id)}
                  >
                    Güncel Yap
                  </button>
                )}
                <button
                  className="btn-delete btn-sm"
                  onClick={() => deleteVersion(version.id)}
                >
                  Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="settings-section">
        <div className="section-header">
          <h2>API Bilgileri</h2>
          <p>Android uygulaması için API endpoint'leri</p>
        </div>

        <div className="api-info-card">
          <div className="api-endpoint">
            <h4>Cihaz Doğrulama API</h4>
            <code>{import.meta.env.VITE_SUPABASE_URL}/functions/v1/device-auth</code>
            <p className="api-method">POST</p>
            <div className="api-example">
              <strong>Request Body:</strong>
              <pre>{JSON.stringify({ mac_address: 'AA:BB:CC:DD:EE:FF', app_version: '1.0.0' }, null, 2)}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
