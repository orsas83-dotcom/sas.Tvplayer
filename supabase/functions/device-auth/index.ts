import { createClient } from 'npm:@supabase/supabase-js@2.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { mac_address, app_version } = await req.json()

    if (!mac_address) {
      return new Response(
        JSON.stringify({ error: 'MAC address is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    const cleanMac = mac_address.toUpperCase().replace(/[^A-F0-9]/g, '')

    const { data: device, error: deviceError } = await supabase
      .from('devices')
      .select('*, subscriptions(*)')
      .eq('mac_address', cleanMac)
      .eq('is_activated', true)
      .maybeSingle()

    if (deviceError) throw deviceError

    if (!device) {
      return new Response(
        JSON.stringify({
          authenticated: false,
          message: 'Device not activated. Please activate your device first.',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    const activeSub = device.subscriptions?.find((sub: any) => {
      const endDate = new Date(sub.end_date)
      const now = new Date()
      return sub.is_active && endDate > now
    })

    if (!activeSub) {
      return new Response(
        JSON.stringify({
          authenticated: false,
          message: 'No active subscription. Please renew your subscription.',
          device: {
            mac_address: device.mac_address,
            device_name: device.device_name,
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    await supabase.from('device_logs').insert({
      device_id: device.id,
      action: 'login',
      metadata: { app_version },
    })

    const { data: channels } = await supabase
      .from('channels')
      .select('*')
      .eq('is_active', true)
      .order('order_index')

    return new Response(
      JSON.stringify({
        authenticated: true,
        device: {
          id: device.id,
          mac_address: device.mac_address,
          device_name: device.device_name,
          device_model: device.device_model,
        },
        subscription: {
          plan_name: activeSub.plan_name,
          end_date: activeSub.end_date,
        },
        channels: channels || [],
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
