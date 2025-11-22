import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import PlayerWithFavorites from './pages/PlayerWithFavorites'
import AdminSimple from './pages/AdminSimple'
import Admin from './pages/Admin'
import AdminDevices from './pages/AdminDevices'
import PlaylistEditor from './pages/PlaylistEditor'
import Login from './pages/Login'
import Activate from './pages/Activate'
import Devices from './pages/Devices'
import Settings from './pages/Settings'
import './App.css'

export default function App() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null)
      })()
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <div className="app">
        <nav className="navbar">
          <div className="nav-brand">
            <span className="logo">⭐</span>
            <span className="brand-name">SAS Player</span>
          </div>
          <div className="nav-links">
            <Link to="/" className="nav-link">📺 İzle</Link>
            {user && (
              <>
                <Link to="/admin" className="nav-link">⚙️ Yönetim</Link>
              </>
            )}
          </div>
          <div className="nav-actions">
            {user ? (
              <div className="user-menu">
                <span className="user-email">{user.email}</span>
                <button onClick={handleLogout} className="btn-logout">Çıkış</button>
              </div>
            ) : (
              <Link to="/login" className="btn-login">Giriş Yap</Link>
            )}
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<PlayerWithFavorites />} />
            <Route path="/activate" element={<Activate />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/admin"
              element={user ? <AdminSimple /> : <Navigate to="/login" />}
            />
            <Route
              path="/admin/channels"
              element={user ? <Admin /> : <Navigate to="/login" />}
            />
            <Route
              path="/admin/playlists"
              element={user ? <PlaylistEditor /> : <Navigate to="/login" />}
            />
            <Route
              path="/admin/devices"
              element={user ? <AdminDevices /> : <Navigate to="/login" />}
            />
            <Route
              path="/admin/activation"
              element={user ? <AdminDevices /> : <Navigate to="/login" />}
            />
            <Route
              path="/devices"
              element={user ? <Devices /> : <Navigate to="/login" />}
            />
            <Route
              path="/settings"
              element={user ? <Settings /> : <Navigate to="/login" />}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
