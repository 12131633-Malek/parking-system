async function derivePasswordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt,
    iterations: 600_000,
    hash: 'SHA-256',
  }, key, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

export async function createPasswordCredential(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: Array.from(salt), hash: await derivePasswordHash(password, salt) }
}

export async function matchesPassword(password, credential) {
  const hash = await derivePasswordHash(password, Uint8Array.from(credential.salt))
  return hash === credential.hash
}
