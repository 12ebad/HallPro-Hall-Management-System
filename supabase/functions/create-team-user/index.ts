import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? ''

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return json({ error: 'Edge Function is missing Supabase environment variables.' }, 500)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader) {
    return json({ error: 'Missing Authorization header.' }, 401)
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser()

  if (userError || !user) {
    return json({ error: 'You must be signed in.' }, 401)
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: callerProfile, error: callerError } = await adminClient
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle()

  if (callerError) {
    return json({ error: 'Could not verify admin permissions. Apply the team users migration first.' }, 500)
  }
  if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.is_active === false) {
    return json({ error: 'Only active admins can create users.' }, 403)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const role = typeof body.role === 'string' ? body.role : ''

  if (!name) return json({ error: 'Name is required.' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'A valid email is required.' }, 400)
  }
  if (password.length < 6) {
    return json({ error: 'Password must be at least 6 characters.' }, 400)
  }
  if (!['admin', 'manager', 'staff'].includes(role)) {
    return json({ error: 'Role must be admin, manager, or staff.' }, 400)
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  })

  if (createError || !created.user) {
    return json({ error: createError?.message ?? 'Could not create user.' }, 400)
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .upsert(
      {
        id: created.user.id,
        email,
        full_name: name,
        role,
        is_active: true,
      },
      { onConflict: 'id' }
    )
    .select('id, email, full_name, role, is_active')
    .single()

  if (profileError || !profile) {
    await adminClient.auth.admin.deleteUser(created.user.id)
    return json({ error: profileError?.message ?? 'Could not assign a role to the new user.' }, 500)
  }

  return json({ user: profile }, 201)
})
