export function slugifyText(input: string, maxLen = 72): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
}

export function buildPortfolioSlug(project: {
  slug?: string | null
  title?: string | null
  id?: string | null
}): string {
  const existing = (project.slug || '').trim().toLowerCase()
  if (existing && /^[a-z0-9-]+$/.test(existing)) {
    return existing
  }
  const base = slugifyText(project.title || 'project', 60) || 'project'
  const idPart = (project.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase()
  return idPart ? `${base}-${idPart}` : base
}
