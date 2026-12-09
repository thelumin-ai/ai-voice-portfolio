function extractStringMessage(value: unknown, depth = 0): string | null {
  if (depth > 4 || value === null || value === undefined) return null

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || trimmed === '[object Object]' || trimmed === '{}') return null
    return trimmed
  }

  if (Array.isArray(value)) {
    const parts = value
      .map((item) => extractStringMessage(item, depth + 1))
      .filter((item): item is string => Boolean(item))
    return parts.length > 0 ? parts.join('; ') : null
  }

  if (value instanceof Error) {
    const msg = value.message?.trim()
    if (msg) return msg
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>

    // Prefer direct human-readable fields over raw JSON wrapper strings
    const directCandidates = [
      record.errorMsg,
      record.msg,
      record.errorDetail,
      record.message,
    ]
    for (const candidate of directCandidates) {
      if (typeof candidate === 'string') {
        const trimmed = candidate.trim()
        if (
          trimmed &&
          trimmed !== '[object Object]' &&
          trimmed !== '{}' &&
          !(trimmed.startsWith('{') && trimmed.endsWith('}'))
        ) {
          return trimmed
        }
      } else if (Array.isArray(candidate)) {
        const joined = extractStringMessage(candidate, depth + 1)
        if (joined) return joined
      }
    }

    const nestedCandidates = [
      record.error,
      record.details,
      record.sourceError,
      record.cause,
      record.message,
    ]
    for (const nested of nestedCandidates) {
      const extracted = extractStringMessage(nested, depth + 1)
      if (extracted) return extracted
    }
  }

  return null
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  return extractStringMessage(error) || fallback
}
