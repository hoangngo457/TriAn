import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import api from '../api/photos.js'

const get = (query='') => api.fetch(new Request('http://localhost/api/photos'+query))
test('Demo, incomplete configuration, Drive paging and album isolation', async t => {
  delete process.env.DRIVE_FOLDER_ID
  delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  assert.equal((await (await get()).json()).photos.length,3)
  process.env.DRIVE_FOLDER_ID = 'folder_1'
  assert.equal((await get()).status,503)
  const {privateKey} = generateKeyPairSync('rsa',{modulusLength:2048})
  process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({
    client_email:'example@example.test',private_key:privateKey.export({format:'pem',type:'pkcs8'})
  })
  const mock = t.mock.method(globalThis,'fetch',async url => {
    if (url.includes('oauth2.')) return Response.json({access_token:'test',expires_in:3600})
    if (url.includes('alt=media')) return new Response('image bytes')
    const params = new URL(url).searchParams
    assert.match(params.get('q'),/'folder_1' in parents/)
    assert.equal(params.get('orderBy'),'name_natural')
    if (params.get('pageToken')) return Response.json({files:[{id:'b',version:3,mimeType:'image/png'}]})
    return Response.json({nextPageToken:'next',files:[{id:'a',version:1,mimeType:'image/jpeg'},{id:'x',mimeType:'image/svg+xml'}]})
  })
  assert.deepEqual((await (await get()).json()).photos,['/api/photos?id=a&v=1','/api/photos?id=b&v=3'])
  assert.equal((await get('?id=x')).status,404)
  assert.equal((await get('?id=other')).status,404)
  assert.equal(await (await get('?id=b')).text(),'image bytes')
  assert.equal(mock.mock.callCount(),4)
})
