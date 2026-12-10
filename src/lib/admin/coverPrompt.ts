/**
 * Synthesizes clean, art-directed editorial cover image prompts from blog post
 * or portfolio project fields so AI cover generation always has a strong visual
 * prompt even when an LLM omits `coverImagePrompt` or when editing existing posts.
 */

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTopHeadings(md: string, max = 3): string[] {
  const headings: string[] = []
  const regex = /^#{2,3}\s+(.+)$/gm
  let match: RegExpExecArray | null = null
  while ((match = regex.exec(md)) !== null && headings.length < max) {
    const clean = match[1].replace(/[*_`[\]()]/g, '').trim()
    if (clean && !/^sources?\b/i.test(clean)) {
      headings.push(clean)
    }
  }
  return headings
}

export function buildCoverPromptFromBlog(input: {
  title?: string | null
  excerpt?: string | null
  content?: string | null
}): string {
  const title = (input.title || '').trim()
  const excerpt = (input.excerpt || '').trim()
  const content = (input.content || '').trim()

  if (!title && !excerpt && !content) {
    return ''
  }

  const headings = content ? extractTopHeadings(content, 3) : []
  const bodySnippet =
    !excerpt && content ? stripMarkdown(content).slice(0, 220) : ''

  const contextParts: string[] = []
  if (title) contextParts.push(`Article topic: "${title}".`)
  if (excerpt) contextParts.push(`Summary: ${excerpt.slice(0, 240)}.`)
  else if (bodySnippet) contextParts.push(`Key focus: ${bodySnippet}.`)
  if (headings.length > 0) {
    contextParts.push(`Core themes: ${headings.join('; ')}.`)
  }

  return [
    'Create a high-craft widescreen (16:9) editorial cover illustration for a modern AI voice automation & engineering publication.',
    ...contextParts,
    'Visual direction: sleek dark architectural lighting with luminous electric blue, violet, and subtle emerald accents, refined 3D glassmorphic forms and acoustic waveform motifs, shallow depth of field, ultra-clean magazine art direction.',
    'Strict rule: NO text, NO words, NO letters, NO numbers, NO logos, NO watermarks anywhere in the image.',
  ].join(' ')
}

export function buildCoverPromptFromPortfolio(input: {
  title?: string | null
  industryTag?: string | null
  description?: string | null
}): string {
  const title = (input.title || '').trim()
  const industry = (input.industryTag || '').trim()
  const desc = (input.description || '').trim()

  if (!title && !industry && !desc) {
    return ''
  }

  const contextParts: string[] = []
  if (title) contextParts.push(`Case study project: "${title}".`)
  if (industry) contextParts.push(`Industry domain: ${industry}.`)
  if (desc) contextParts.push(`Concept: ${desc.slice(0, 240)}.`)

  return [
    'Create a sleek widescreen (16:9) product showcase hero visual for an enterprise AI voice agent case study.',
    ...contextParts,
    'Visual direction: dark obsidian studio aesthetic, translucent frosted glass geometry, subtle glowing acoustic voice waves, crisp electric blue and cyan rim lighting, premium SaaS product photography look.',
    'Strict rule: NO text, NO words, NO letters, NO UI labels, NO watermarks.',
  ].join(' ')
}
