import crypto from 'node:crypto'

const ENCRYPTED_PREFIX = 'enc:v1:'
const IV_LENGTH = 12
const TAG_LENGTH = 16

function getDerivedKey(): Buffer | null {
  const raw = process.env.SECRETS_ENCRYPTION_KEY?.trim()
  if (!raw) return null
  return crypto.createHash('sha256').update(raw, 'utf8').digest()
}

export function isSecretEncryptionEnabled(): boolean {
  return getDerivedKey() !== null
}

/**
 * Encrypts a secret using AES-256-GCM when SECRETS_ENCRYPTION_KEY is configured.
 * Falls back to plaintext when the env var is unset so existing setups keep working seamlessly.
 */
export function encryptSecret(plaintext: string): string {
  const trimmed = (plaintext || '').trim()
  if (!trimmed) return ''
  if (trimmed.startsWith(ENCRYPTED_PREFIX)) return trimmed

  const key = getDerivedKey()
  if (!key) return trimmed

  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, {
    authTagLength: TAG_LENGTH,
  })
  const encrypted = Buffer.concat([cipher.update(trimmed, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return `${ENCRYPTED_PREFIX}${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`
}

/**
 * Transparently decrypts an `enc:v1:` secret if encrypted, or returns legacy plaintext untouched.
 */
export function decryptSecret(stored: string | null | undefined): string {
  if (!stored || typeof stored !== 'string') return ''
  const trimmed = stored.trim()
  if (!trimmed) return ''
  if (!trimmed.startsWith(ENCRYPTED_PREFIX)) return trimmed

  const key = getDerivedKey()
  if (!key) {
    console.error('[security] Encrypted secret encountered but SECRETS_ENCRYPTION_KEY is not set.')
    return ''
  }

  const parts = trimmed.slice(ENCRYPTED_PREFIX.length).split('.')
  if (parts.length !== 3) return ''

  try {
    const iv = Buffer.from(parts[0], 'base64url')
    const authTag = Buffer.from(parts[1], 'base64url')
    const ciphertext = Buffer.from(parts[2], 'base64url')
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
      authTagLength: TAG_LENGTH,
    })
    decipher.setAuthTag(authTag)
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()])
    return decrypted.toString('utf8').trim()
  } catch (err) {
    console.error('[security] Failed to decrypt stored secret:', err instanceof Error ? err.message : 'unknown')
    return ''
  }
}
