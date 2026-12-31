// Bridge's own server: it alerts Bridge about new contractors and holds their private documents.
const URL = 'https://project--17898e1d-6062-442c-860d-e011fca0f802.lovable.app/api/public/contractor-application'

async function send(method, user) {
  const response = await fetch(URL, { method, headers: { Authorization: `Bearer ${await user.getIdToken()}` } })
  if (!response.ok) throw new Error(`Bridge server returned ${response.status}`)
}

export const announceApplication = user => send('POST', user)
export const removeApplication = user => send('DELETE', user)
