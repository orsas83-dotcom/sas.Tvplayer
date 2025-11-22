import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Channel = {
  id: string
  name: string
  logo_url: string | null
  stream_url: string
  category: string
  is_active: boolean
  order_index: number
  created_at: string
  updated_at: string
}

export type Playlist = {
  id: string
  user_id: string
  name: string
  created_at: string
  updated_at: string
}

export type PlaylistChannel = {
  id: string
  playlist_id: string
  channel_id: string
  order_index: number
  created_at: string
}

export type Device = {
  id: string
  mac_address: string
  device_name: string | null
  device_model: string | null
  user_id: string | null
  activation_code: string | null
  is_activated: boolean
  activated_at: string | null
  created_at: string
  updated_at: string
}

export type Subscription = {
  id: string
  device_id: string
  user_id: string
  plan_name: string
  start_date: string
  end_date: string
  is_active: boolean
  auto_renew: boolean
  price: number
  created_at: string
  updated_at: string
}

export type ActivationCode = {
  id: string
  code: string
  duration_days: number
  user_id: string | null
  device_id: string | null
  is_used: boolean
  used_at: string | null
  created_at: string
  expires_at: string
}

export type ApkVersion = {
  id: string
  version_name: string
  version_code: number
  download_url: string
  changelog: string | null
  is_latest: boolean
  min_android_version: number
  file_size: number
  created_at: string
}

export type DeviceLog = {
  id: string
  device_id: string
  action: string
  ip_address: string | null
  user_agent: string | null
  metadata: Record<string, any>
  created_at: string
}

export type Bouquet = {
  id: string
  name: string
  description: string | null
  icon: string
  order_index: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type BouquetChannel = {
  id: string
  bouquet_id: string
  channel_id: string
  order_index: number
  created_at: string
}

export type Favorite = {
  id: string
  user_id: string
  channel_id: string
  created_at: string
}

export type Category = {
  id: string
  name: string
  icon: string
  color: string
  order_index: number
  created_at: string
}

export type XtreamAccount = {
  id: string
  user_id: string
  name: string
  server_url: string
  username: string
  password: string
  is_active: boolean
  last_sync: string | null
  created_at: string
  updated_at: string
}

export type Playlist = {
  id: string
  user_id: string
  name: string
  type: 'm3u' | 'xtream' | 'manual'
  url: string | null
  xtream_account_id: string | null
  content: string | null
  is_active: boolean
  last_updated: string | null
  created_at: string
  updated_at: string
}
