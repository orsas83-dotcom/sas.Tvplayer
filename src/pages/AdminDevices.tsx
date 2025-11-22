import { useEffect, useState } from 'react'
import { supabase, Device, Subscription, ActivationCode } from '../lib/supabase'

type DeviceWithDetails = Device & {
  subscription?: Subscription
  subscriptions?: Subscription[]
}

export default function AdminDevices() {
  const [devices, setDevices] = useState<DeviceWithDetails[]>([])
  const [codes, setCodes] = useState<ActivationCode[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'devices' | 'codes' | 'manual'>('devices')
  const [showCodeForm, setShowCodeForm] = useState(false)
  const [newCodeData, setNewCodeData] = useState({
    duration_days: 365,
    quantity: 1
  })
  const [manualActivation, setManualActivation] = useState({
    mac_address: '',
    device_name: '',
    duration_days: 365
  })

  const durationOptions = [
    { value: 7, label: '7 Gün' },
    { value: 30, label: '1 Ay' },
    { value: 90, label: '3 Ay' },
    { value: 180, label: '6 Ay' },
    { value: 365, label: '1 Yıl' },
    { value: 730, label: '2 Yıl' },
    { value: 1095, label: '3 Yıl' },
    { value: 1825, label: '5 Yıl' },
    { value: 3650, label: '10 Yıl' },
    { value: 7300, label: '20 Yıl' },
    { value: 10950, label: '30 Yıl' },
    { value: 18250, label: '50 Yıl' }
  ]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      await Promise.all([loadDevices(), loadCodes()])
    } finally {
      setLoading(false)
    }
  }

  async function loadDevices() {
    const { data: devicesData, error: devicesError } = await supabase
      .from('devices')
      .select('*')
      .order('created_at', { ascending: false })

    if (devicesError) throw devicesError

    const devicesWithSubs = await Promise.all(
      (devicesData || []).map(async (device) => {
        const { data: subsData } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('device_id', device.id)
          .order('end_date', { ascending: false })

        const activeSub = subsData?.find(s => s.is_active)

        return {
          ...device,
          subscription: activeSub,
          subscriptions: subsData || []
        }
      })
    )

    setDevices(devicesWithSubs)
  }

  async function loadCodes() {
    const { data, error } = await supabase
      .from('activation_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    setCodes(data || [])
  }

  async function generateCodes(e: React.FormEvent) {
    e.preventDefault()

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Oturum açmanız gerekiyor')

      const codes = []
      for (let i = 0; i < newCodeData.quantity; i++) {
        const code = generateRandomCode()
        codes.push({
          code,
          duration_days: newCodeData.duration_days,
          user_id: user.id,
          is_used: false
        })
      }

      const { error } = await supabase
        .from('activation_codes')
        .insert(codes)

      if (error) throw error

      alert(`${newCodeData.quantity} adet kod başarıyla oluşturuldu`)
      setShowCodeForm(false)
      setNewCodeData({ duration_days: 365, quantity: 1 })
      loadCodes()
    } catch (err) {
      alert('Kod oluşturma başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  function generateRandomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  async function deleteDevice(id: string) {
    if (!confirm('Bu cihazı silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('devices')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadDevices()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function deleteCode(id: string) {
    if (!confirm('Bu kodu silmek istediğinizden emin misiniz?')) return

    try {
      const { error } = await supabase
        .from('activation_codes')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadCodes()
    } catch (err) {
      alert('Silme başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  async function handleManualActivation(e: React.FormEvent) {
    e.preventDefault()

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Oturum açmanız gerekiyor')

      const cleanMac = manualActivation.mac_address.toUpperCase().replace(/[^A-F0-9]/g, '')

      if (cleanMac.length !== 12) {
        throw new Error('MAC adresi 12 karakter olmalıdır')
      }

      const { data: existingDevice } = await supabase
        .from('devices')
        .select('*')
        .eq('mac_address', cleanMac)
        .maybeSingle()

      let deviceId: string

      if (existingDevice) {
        deviceId = existingDevice.id
        const { error: updateError } = await supabase
          .from('devices')
          .update({
            is_activated: true,
            activated_at: new Date().toISOString(),
            device_name: manualActivation.device_name || existingDevice.device_name,
            user_id: user.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', deviceId)

        if (updateError) throw updateError
      } else {
        const { data: newDevice, error: insertError } = await supabase
          .from('devices')
          .insert([{
            mac_address: cleanMac,
            device_name: manualActivation.device_name || 'Manuel Aktivasyon',
            is_activated: true,
            activated_at: new Date().toISOString(),
            user_id: user.id
          }])
          .select()
          .single()

        if (insertError) throw insertError
        deviceId = newDevice.id
      }

      const endDate = new Date()
      endDate.setDate(endDate.getDate() + manualActivation.duration_days)

      const { error: subError } = await supabase
        .from('subscriptions')
        .insert([{
          device_id: deviceId,
          user_id: user.id,
          plan_name: `${formatDuration(manualActivation.duration_days)} Abonelik`,
          start_date: new Date().toISOString(),
          end_date: endDate.toISOString(),
          is_active: true,
          price: 0
        }])

      if (subError) throw subError

      alert('Cihaz başarıyla aktifleştirildi!')
      setManualActivation({ mac_address: '', device_name: '', duration_days: 365 })
      loadDevices()
    } catch (err) {
      alert('Aktivasyon başarısız: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  function getDaysRemaining(endDate: string) {
    const end = new Date(endDate)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }

  function formatDuration(days: number) {
    if (days >= 365) {
      const years = Math.floor(days / 365)
      return `${years} Yıl`
    } else if (days >= 30) {
      const months = Math.floor(days / 30)
      return `${months} Ay`
    }
    return `${days} Gün`
  }

  const activeDevices = devices.filter(d => d.subscription?.is_active).length
  const expiredDevices = devices.filter(d => {
    if (!d.subscription) return false
    return getDaysRemaining(d.subscription.end_date) < 0
  }).length
  const unusedCodes = codes.filter(c => !c.is_used).length

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="admin-devices-page">
      <div className="admin-devices-header">
        <h1>Cihaz Yönetimi</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{devices.length}</div>
          <div className="stat-label">Toplam Cihaz</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{activeDevices}</div>
          <div className="stat-label">Aktif Cihaz</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{expiredDevices}</div>
          <div className="stat-label">Süresi Dolan</div>
        </div>
        <div className="stat-card primary">
          <div className="stat-value">{unusedCodes}</div>
          <div className="stat-label">Kullanılmayan Kod</div>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'devices' ? 'active' : ''}`}
          onClick={() => setActiveTab('devices')}
        >
          Cihazlar ({devices.length})
        </button>
        <button
          className={`tab ${activeTab === 'codes' ? 'active' : ''}`}
          onClick={() => setActiveTab('codes')}
        >
          Aktivasyon Kodları ({codes.length})
        </button>
        <button
          className={`tab ${activeTab === 'manual' ? 'active' : ''}`}
          onClick={() => setActiveTab('manual')}
        >
          Manuel Aktivasyon
        </button>
      </div>

      {activeTab === 'manual' ? (
        <div className="manual-activation-section">
          <div className="manual-activation-card">
            <h2>Manuel MAC Adresi Aktivasyonu</h2>
            <p className="section-description">Bir MAC adresini doğrudan aktifleştirin ve abonelik oluşturun</p>

            <form onSubmit={handleManualActivation} className="manual-activation-form">
              <div className="form-group">
                <label>MAC Adresi *</label>
                <input
                  type="text"
                  value={manualActivation.mac_address}
                  onChange={(e) => setManualActivation({ ...manualActivation, mac_address: e.target.value })}
                  placeholder="AA:BB:CC:DD:EE:FF veya AABBCCDDEEFF"
                  required
                />
                <span className="form-hint">Cihazın MAC adresini girin (12 hexadecimal karakter)</span>
              </div>

              <div className="form-group">
                <label>Cihaz Adı (Opsiyonel)</label>
                <input
                  type="text"
                  value={manualActivation.device_name}
                  onChange={(e) => setManualActivation({ ...manualActivation, device_name: e.target.value })}
                  placeholder="Örn: Müşteri X - Salon TV"
                />
              </div>

              <div className="form-group">
                <label>Abonelik Süresi *</label>
                <select
                  value={manualActivation.duration_days}
                  onChange={(e) => setManualActivation({ ...manualActivation, duration_days: parseInt(e.target.value) })}
                >
                  {durationOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn-primary btn-large">
                Cihazı Aktifleştir
              </button>
            </form>

            <div className="info-box">
              <h3>Bilgi</h3>
              <ul>
                <li>Bu işlem MAC adresini doğrudan aktif hale getirir</li>
                <li>Aktivasyon kodu kullanılmaz, direkt abonelik oluşturulur</li>
                <li>Eğer MAC adresi zaten kayıtlıysa, mevcut kayıt güncellenir</li>
                <li>Yeni bir abonelik otomatik olarak eklenir</li>
              </ul>
            </div>
          </div>
        </div>
      ) : activeTab === 'devices' ? (
        <div className="devices-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>MAC Adresi</th>
                <th>Cihaz Adı</th>
                <th>Model</th>
                <th>Durum</th>
                <th>Paket</th>
                <th>Bitiş Tarihi</th>
                <th>Kalan Süre</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => {
                const daysRemaining = device.subscription
                  ? getDaysRemaining(device.subscription.end_date)
                  : null

                return (
                  <tr key={device.id}>
                    <td><code className="mac-code">{device.mac_address}</code></td>
                    <td>{device.device_name || '-'}</td>
                    <td>{device.device_model || '-'}</td>
                    <td>
                      {device.subscription?.is_active && daysRemaining && daysRemaining > 0 ? (
                        <span className="status-badge active">Aktif</span>
                      ) : device.subscription ? (
                        <span className="status-badge expired">Süresi Dolmuş</span>
                      ) : (
                        <span className="status-badge inactive">Abonelik Yok</span>
                      )}
                    </td>
                    <td>{device.subscription?.plan_name || '-'}</td>
                    <td>
                      {device.subscription ? formatDate(device.subscription.end_date) : '-'}
                    </td>
                    <td>
                      {daysRemaining !== null ? (
                        <span className={daysRemaining < 7 ? 'text-danger' : daysRemaining < 30 ? 'text-warning' : ''}>
                          {daysRemaining > 0 ? `${daysRemaining} gün` : 'Dolmuş'}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      <button
                        className="btn-icon btn-delete"
                        onClick={() => deleteDevice(device.id)}
                        title="Sil"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="codes-section">
          <div className="codes-header">
            <button
              className="btn-primary"
              onClick={() => setShowCodeForm(!showCodeForm)}
            >
              {showCodeForm ? 'İptal' : '+ Yeni Kod Oluştur'}
            </button>
          </div>

          {showCodeForm && (
            <div className="code-form-card">
              <form onSubmit={generateCodes}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Süre</label>
                    <select
                      value={newCodeData.duration_days}
                      onChange={(e) => setNewCodeData({ ...newCodeData, duration_days: parseInt(e.target.value) })}
                    >
                      {durationOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Adet</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newCodeData.quantity}
                      onChange={(e) => setNewCodeData({ ...newCodeData, quantity: parseInt(e.target.value) })}
                    />
                  </div>
                  <button type="submit" className="btn-primary">Oluştur</button>
                </div>
              </form>
            </div>
          )}

          <div className="codes-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Kod</th>
                  <th>Süre</th>
                  <th>Durum</th>
                  <th>Oluşturma Tarihi</th>
                  <th>Kullanım Tarihi</th>
                  <th>Son Kullanma</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((code) => (
                  <tr key={code.id}>
                    <td><code className="activation-code">{code.code}</code></td>
                    <td>{formatDuration(code.duration_days)}</td>
                    <td>
                      {code.is_used ? (
                        <span className="status-badge inactive">Kullanılmış</span>
                      ) : new Date(code.expires_at) < new Date() ? (
                        <span className="status-badge expired">Süresi Dolmuş</span>
                      ) : (
                        <span className="status-badge active">Kullanılabilir</span>
                      )}
                    </td>
                    <td>{formatDate(code.created_at)}</td>
                    <td>{code.used_at ? formatDate(code.used_at) : '-'}</td>
                    <td>{formatDate(code.expires_at)}</td>
                    <td>
                      {!code.is_used && (
                        <button
                          className="btn-icon btn-delete"
                          onClick={() => deleteCode(code.id)}
                          title="Sil"
                        >
                          🗑️
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
