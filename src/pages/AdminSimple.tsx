import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function AdminSimple() {
  const adminSections = [
    {
      id: 'channels',
      title: 'Kanallar',
      icon: '📺',
      description: 'Kanal ekle, düzenle veya sil',
      link: '/admin/channels',
      color: '#9333ea'
    },
    {
      id: 'playlists',
      title: 'Playlist',
      icon: '📋',
      description: 'Xtream Codes & M3U yönetimi',
      link: '/admin/playlists',
      color: '#a855f7'
    },
    {
      id: 'bouquets',
      title: 'Buketler',
      icon: '📦',
      description: 'Kanal paketlerini yönet',
      link: '/admin/bouquets',
      color: '#7e22ce'
    },
    {
      id: 'devices',
      title: 'Cihazlar',
      icon: '📱',
      description: 'Cihaz aktivasyonu ve yönetimi',
      link: '/admin/devices',
      color: '#c084fc'
    },
    {
      id: 'activation',
      title: 'Aktivasyon',
      icon: '🔑',
      description: 'Kod oluştur ve manuel aktivasyon',
      link: '/admin/activation',
      color: '#d8b4fe'
    },
    {
      id: 'settings',
      title: 'Ayarlar',
      icon: '⚙️',
      description: 'APK ve sistem ayarları',
      link: '/settings',
      color: '#e9d5ff'
    }
  ]

  return (
    <div className="admin-simple">
      <div className="admin-simple-header">
        <h1>⭐ Yönetim Paneli</h1>
        <p>SAS Player yönetim merkezi</p>
      </div>

      <div className="admin-grid">
        {adminSections.map((section) => (
          <Link
            key={section.id}
            to={section.link}
            className="admin-card"
            style={{ borderColor: section.color }}
          >
            <div className="admin-card-icon" style={{ background: `${section.color}20` }}>
              <span style={{ fontSize: '3rem' }}>{section.icon}</span>
            </div>
            <div className="admin-card-content">
              <h2 style={{ color: section.color }}>{section.title}</h2>
              <p>{section.description}</p>
            </div>
            <div className="admin-card-arrow" style={{ color: section.color }}>→</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
