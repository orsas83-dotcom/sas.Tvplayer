import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Activate() {
  const [activationCode, setActivationCode] = useState('')
  const [macAddress, setMacAddress] = useState('')
  const [deviceName, setDeviceName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      const cleanMac = macAddress.toUpperCase().replace(/[^A-F0-9]/g, '')

      if (cleanMac.length !== 12) {
        throw new Error('MAC adresi 12 karakter olmalıdır (örnek: AA:BB:CC:DD:EE:FF)')
      }

      const { data: codeData, error: codeError } = await supabase
        .from('activation_codes')
        .select('*')
        .eq('code', activationCode.toUpperCase())
        .eq('is_used', false)
        .maybeSingle()

      if (codeError) throw codeError
      if (!codeData) throw new Error('Aktivasyon kodu geçersiz veya kullanılmış')

      if (new Date(codeData.expires_at) < new Date()) {
        throw new Error('Aktivasyon kodunun süresi dolmuş')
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
            device_name: deviceName || existingDevice.device_name,
            updated_at: new Date().toISOString()
          })
          .eq('id', deviceId)

        if (updateError) throw updateError
      } else {
        const { data: newDevice, error: insertError } = await supabase
          .from('devices')
          .insert([{
            mac_address: cleanMac,
            device_name: deviceName || 'Android TV',
            is_activated: true,
            activated_at: new Date().toISOString()
          }])
          .select()
          .single()

        if (insertError) throw insertError
        deviceId = newDevice.id
      }

      const endDate = new Date()
      endDate.setDate(endDate.getDate() + codeData.duration_days)

      const { error: subError } = await supabase
        .from('subscriptions')
        .insert([{
          device_id: deviceId,
          user_id: codeData.user_id,
          plan_name: `${codeData.duration_days} Günlük Paket`,
          start_date: new Date().toISOString(),
          end_date: endDate.toISOString(),
          is_active: true,
          price: 0
        }])

      if (subError) throw subError

      const { error: codeUpdateError } = await supabase
        .from('activation_codes')
        .update({
          is_used: true,
          used_at: new Date().toISOString(),
          device_id: deviceId
        })
        .eq('id', codeData.id)

      if (codeUpdateError) throw codeUpdateError

      setMessage({
        type: 'success',
        text: `Aktivasyon başarılı! Cihazınız ${codeData.duration_days} gün boyunca aktif olacak.`
      })
      setActivationCode('')
      setMacAddress('')
      setDeviceName('')

    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Aktivasyon başarısız'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="activate-page">
      <div className="activate-container">
        <div className="activate-card">
          <div className="activate-header">
            <h1>Cihaz Aktivasyonu</h1>
            <p>TV veya Android Box'ınızı aktifleştirin</p>
          </div>

          <div className="info-box" style={{marginBottom: '1.5rem', background: 'linear-gradient(135deg, #10b981, #059669)', borderColor: '#10b981'}}>
            <h3 style={{color: 'white'}}>🎁 7 Günlük Ücretsiz Deneme</h3>
            <p style={{color: 'rgba(255,255,255,0.9)', margin: 0}}>
              İlk aktivasyonda otomatik olarak 7 günlük ücretsiz deneme başlar.
              Tüm özelliklere erişebilir, kredi kartı gerekmez!
            </p>
          </div>

          <form onSubmit={handleActivate} className="activate-form">
            <div className="form-group">
              <label>Aktivasyon Kodu *</label>
              <input
                type="text"
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                placeholder="XXXXXX"
                maxLength={6}
                required
                className="code-input"
              />
              <span className="form-hint">6 karakterli aktivasyon kodunuzu girin</span>
            </div>

            <div className="form-group">
              <label>MAC Adresi *</label>
              <input
                type="text"
                value={macAddress}
                onChange={(e) => setMacAddress(e.target.value)}
                placeholder="AA:BB:CC:DD:EE:FF"
                required
              />
              <span className="form-hint">Cihazınızın MAC adresini girin</span>
            </div>

            <div className="form-group">
              <label>Cihaz Adı (Opsiyonel)</label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="Örn: Oturma Odası TV"
              />
            </div>

            {message && (
              <div className={`alert alert-${message.type}`}>
                {message.text}
              </div>
            )}

            <button type="submit" className="btn-activate" disabled={loading}>
              {loading ? 'Aktivasyon yapılıyor...' : 'Aktivasyon Yap'}
            </button>
          </form>

          <div className="help-section">
            <h3>MAC Adresini Nasıl Bulurum?</h3>
            <ul>
              <li><strong>Android TV:</strong> Ayarlar → Ağ ve İnternet → WiFi → Gelişmiş</li>
              <li><strong>Android Box:</strong> Ayarlar → Hakkında → Durum</li>
              <li><strong>Smart TV:</strong> Ayarlar → Ağ → Ağ Durumu</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
