import { sign } from 'node:crypto'

const drive = 'https://www.googleapis.com/drive/v3/files'
const audience = 'https://oauth2.googleapis.com/token'
const types = new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif'])
const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url')
let token, expires = 0, album, pending

async function accessToken(credentials) {
  const now = Math.floor(Date.now() / 1000)
  if (token && now < expires) return token
  const payload = encode({alg:'RS256',typ:'JWT'}) + '.' + encode({
    iss: credentials.client_email, aud: audience, iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/drive.readonly'
  })
  const signature = sign('RSA-SHA256', Buffer.from(payload), credentials.private_key)
  const response = await fetch(audience, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: payload + '.' + signature.toString('base64url')
    })
  })
  if (!response.ok) throw Error('Google authentication ' + response.status)
  const data = await response.json()
  expires = now + data.expires_in - 90
  return token = data.access_token
}

async function list(folder, headers) {
  const files = new Map()
  const params = new URLSearchParams({
    q: "'" + folder + "' in parents and trashed = false and mimeType contains 'image/'",
    orderBy: 'name_natural', pageSize: '1000', fields:'nextPageToken,files(id,mimeType,version)',
    supportsAllDrives:'true', includeItemsFromAllDrives:'true'
  })
  do {
    const response = await fetch(drive + '?' + params, {headers})
    if (!response.ok) throw Error('Google listing ' + response.status)
    const data = await response.json()
    for (const file of data.files) if (types.has(file.mimeType)) files.set(file.id, file)
    if (!data.nextPageToken) break
    params.set('pageToken',data.nextPageToken)
  } while (true)
  return {folder, files, until:Date.now()+30000}
}

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response(null,{status:405})
    const id = new URL(request.url).searchParams.get('id')
    const {DRIVE_FOLDER_ID:folder, GOOGLE_SERVICE_ACCOUNT_JSON:key} = process.env
    if (!folder && !key && id === null) {
      return Response.json({photos:[1,2,3].map(i => '/assets/demo-' + i + '.svg')})
    }
    if (!folder || !/^[\w-]+$/.test(folder) || !key) return new Response(null,{status:503})
    try {
      const headers = {Authorization:'Bearer ' + await accessToken(JSON.parse(key))}
      if (album?.folder !== folder || Date.now() >= album.until) {
        pending ??= list(folder,headers).finally(() => { pending = undefined })
        album = await pending
      }
      if (id === null) {
        const photos = Array.from(album.files.values(), f => '/api/photos?id=' + encodeURIComponent(f.id) + '&v=' + f.version)
        return Response.json({photos},{headers:{'Cache-Control':'no-store'}})
      }
      // Only serve files that belong to this album, even if the account can see more.
      const file = album.files.get(id)
      if (!file) return new Response(null,{status:404})
      const media = await fetch(drive + '/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true',{headers})
      if (!media.ok) return new Response(null,{status:502})
      return new Response(media.body,{headers:{
        'Content-Type':file.mimeType,'Cache-Control':'private, max-age=60',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"
      }})
    } catch (error) {
      console.error(/^Google (listing|authentication) \d+$/.test(error.message) ? error.message : 'Drive configuration or connection error')
      return new Response(null,{status:502})
    }
  }
}
