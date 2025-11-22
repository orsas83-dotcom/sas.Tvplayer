import { useEffect, useState } from 'react'
import { supabase, Device, Subscription } from '../lib/supabase'

type DeviceWithSubscription = Device & {
  subscription?: Subscription
}

export default function Devices() {
  const [devices, setDevices] = useState<DeviceWithSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    loadUser()
  }, [])

  useEffect(() => {
    if (user) {
      loadDevices()
    }
  }, [user])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
  }

  async function loadDevices() {
    try {
      setLoading(true)

      const { data: devicesData, error: devicesError } = await supabase
        .from('devices')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (devicesError) throw devicesError

      const devicesWithSubs = await Promise.all(
        (devicesData || []).map(async (device) => {
          const { data: subData } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('device_id', device.id)
            .eq('is_active', true)
            .order('end_date', { ascending: false })
            .limit(1)
            .maybeSingle()

          return {
            ...device,
            subscription: subData || undefined
          }
        })
      )

      setDevices(devicesWithSubs)
    } catch (err) {
      alert('Cihazlar yüklenemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'))
    } finally {
      setLoading(false)
    }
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

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  function getDaysRemaining(endDate: string) {
    const end = new Date(endDate)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }

  function getStatusBadge(subscription?: Subscription) {
    if (!subscription) {
      return <span className="status-badge inactive">Abonelik Yok</span>
    }

    const daysRemaining = getDaysRemaining(subscription.end_date)

    if (daysRemaining < 0) {
      return <span className="status-badge expired">Süresi Dolmuş</span>
    } else if (daysRemaining <= 7) {
      return <span className="status-badge warning">{daysRemaining} Gün Kaldı</span>
    } else {
      return <span className="status-badge active">Aktif</span>
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="devices-page">
      <div className="devices-header">
        <div>
          <h1>Cihazlarım</h1>
          <p>Kayıtlı cihazlarınızı ve abonelik durumlarını görüntüleyin</p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📱</div>
          <h2>Henüz kayıtlı cihaz yok</h2>
          <p>Cihaz eklemek için aktivasyon sayfasını kullanın</p>
        </div>
      ) : (
        <div className="devices-grid">
          {devices.map((device) => (
            <div key={device.id} className="device-card">
              <div className="device-card-header">
                <div className="device-icon">📺</div>
                <div className="device-info">
                  <h3>{device.device_name || 'İsimsiz Cihaz'}</h3>
                  <p className="device-model">{device.device_model || 'Android TV'}</p>
                </div>
                {getStatusBadge(device.subscription)}
              </div>

              <div className="device-card-body">
                <div className="device-detail">
                  <span className="detail-label">MAC Adresi:</span>
                  <span className="detail-value mac-address">{device.mac_address}</span>
                </div>

                {device.subscription && (
                  <>
                    <div className="device-detail">
                      <span className="detail-label">Paket:</span>
                      <span className="detail-value">{device.subscription.plan_name}</span>
                    </div>

                    <div className="device-detail">
                      <span className="detail-label">Başlangıç:</span>
                      <span className="detail-value">{formatDate(device.subscription.start_date)}</span>
                    </div>

                    <div className="device-detail">
                      <span className="detail-label">Bitiş:</span>
                      <span className="detail-value">{formatDate(device.subscription.end_date)}</span>
                    </div>

                    {device.subscription.is_active && (
                      <div className="days-remaining">
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${Math.max(0, Math.min(100, (getDaysRemaining(device.subscription.end_date) / 30) * 100))}%`
                            }}
                          ></div>
                        </div>
                        <span className="days-text">
                          {getDaysRemaining(device.subscription.end_date)} gün kaldı
                        </span>
                      </div>
                    )}
                  </>
                )}

                <div className="device-detail">
                  <span className="detail-label">Aktivasyon:</span>
                  <span className="detail-value">
                    {device.activated_at ? formatDate(device.activated_at) : 'Aktif değil'}
                  </span>
                </div>
              </div>

              <div className="device-card-footer">
                <button
                  className="btn-delete"
                  onClick={() => deleteDevice(device.id)}
                >
                  Cihazı Kaldır
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
