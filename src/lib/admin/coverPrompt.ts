/**
 * Synthesizes photorealistic, magazine-grade (high-CTR) editorial cover image prompts
 * from blog post or portfolio project fields, avoiding abstract 3D/neon AI clichés.
 */

export type CoverImageStyle = 'editorial-photo' | 'founder-studio' | 'real-workspace'

export const COVER_IMAGE_STYLE_OPTIONS: ReadonlyArray<{
  id: CoverImageStyle
  label: string
  hint: string
}> = [
  {
    id: 'editorial-photo',
    label: 'Editorial Photo',
    hint: 'Candid magazine photo of real people in an industry scene (highest CTR)',
  },
  {
    id: 'founder-studio',
    label: 'Founder / Studio',
    hint: 'Authentic portrait of a builder or executive in a sunlit modern office',
  },
  {
    id: 'real-workspace',
    label: 'Real Workspace',
    hint: 'Natural-light close-up of real desk hardware, phone, headset & notebook',
  },
]

const ABSTRACT_SLOP_PATTERN =
  /\b(glassmorph\w*|3d\s+render|3d\s+abstract|abstract\s+art|abstract\s+waves?|acoustic\s+waveform|glowing\s+waveform|hologram|holographic|cyberpunk|neon\s+glow|glowing\s+brain|neural\s+network\s+nodes?|floating\s+icons?|sci-fi\s+robot|futuristic\s+robot|luminous\s+electric\s+blue,\s*violet)\b/i

const EXPLICIT_NON_PHOTO_PATTERN =
  /\b(watercolor|oil\s+painting|pencil\s+sketch|hand-drawn|cartoon|anime|comic\s+book|pixel\s+art|flat\s+vector|isometric\s+diagram|wireframe\s+diagram|architecture\s+diagram)\b/i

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

interface ScenePreset {
  keywords: RegExp
  scenes: Record<CoverImageStyle, string>
}

const INDUSTRY_SCENE_PRESETS: ScenePreset[] = [
  {
    keywords: /\b(real\s*estate|realtor|property|properties|brokerage|listing|homebuyer|mortgage|housing)\b/i,
    scenes: {
      'editorial-photo':
        'A sharp real estate advisor standing inside a sunlit modern glass-and-oak architectural home, smiling warmly during a live client phone call on a smartphone while holding a slim tablet, golden-hour daylight streaming across hardwood floors with residential greenery softly blurred outside.',
      'founder-studio':
        'A confident real estate brokerage founder seated in a bright contemporary office with tall windows and architectural floorplans on the wooden desk, speaking naturally on a smartphone call beside an open aluminum laptop.',
      'real-workspace':
        'A crisp natural-light editorial photograph of a real estate agent desk by a sunny window: a modern smartphone on an active call (screen softly out of focus), brass house keys, rolled architectural home blueprints, ceramic espresso cup, and open laptop on warm walnut wood.',
    },
  },
  {
    keywords: /\b(solar|roofing|hvac|plumb\w*|home\s+services?|contractor|dispatch|clean\s+energy|rooftop)\b/i,
    scenes: {
      'editorial-photo':
        'A friendly solar energy consultant in smart outdoor attire standing beside a sunlit modern residential home with rooftop solar panels visible behind them, having an engaging phone call with a homeowner while holding a clipboard tablet under warm afternoon sunlight.',
      'founder-studio':
        'A home-services operations manager inside a bright modern wood-and-glass dispatch office, wearing a sleek wireless earpiece while speaking with a customer beside an open laptop and sunlit indoor plants.',
      'real-workspace':
        'A photorealistic sunlit desk scene for a solar and home-services team: a modern smartphone beside a sleek wireless headset, rolled architectural site plans, open laptop, and matte ceramic coffee mug on natural oak wood.',
    },
  },
  {
    keywords: /\b(health\w*|medical|dental|dentist|clinic|patient|hospital|hipaa|doctor|physician|triage)\b/i,
    scenes: {
      'editorial-photo':
        'A warm, composed medical clinic coordinator at a bright contemporary reception desk with soft daylight and indoor plants, smiling genuinely during a calm live patient call while a sleek modern office phone and minimalist monitor sit neatly in frame.',
      'founder-studio':
        'A confident healthcare practice director in neat clinical attire inside a sunlit modern consultation office, speaking clearly through a lightweight wireless headset beside an organized oak desk.',
      'real-workspace':
        'A clean bright editorial photograph of a contemporary clinic workspace in morning daylight: a sleek modern desk phone handset, neatly coiled stethoscope beside an aluminum laptop, notebook, and soft sunlit greenery in the background.',
    },
  },
  {
    keywords: /\b(meeting\s+notes?|dictation|transcrib\w*|transcript|podcast|microphone|voice\s+notes?|elevenai|elevenlabs)\b/i,
    scenes: {
      'editorial-photo':
        'Two sharp startup leaders across a sunlit wooden conference table having a candid, animated business meeting while a sleek smartphone and compact tabletop studio microphone sit naturally between them, laptops open and warm coffee cups on the table.',
      'founder-studio':
        'A candid editorial portrait of a tech founder speaking warmly toward a broadcast-quality matte-black studio microphone in a sunlit acoustic wood-slat office, open laptop nearby, authentic expression and shallow depth of field.',
      'real-workspace':
        'A high-detail photorealistic close-up of a matte-black studio condenser microphone on a desk arm beside wireless over-ear headphones, a sleek smartphone, leather notebook, and open aluminum laptop bathed in warm morning window light.',
    },
  },
  {
    keywords: /\b(sales|outbound|cold\s+call\w*|sdr|pipeline|revenue|prospect\w*|closing|lead\s+qualif\w*|conversion|speed-to-lead|follow-up)\b/i,
    scenes: {
      'editorial-photo':
        'An energized sales director or startup founder in a bright glass-walled modern office overlooking a sunlit city skyline, leaning slightly forward at a clean oak desk mid-conversation on a smartphone call with a genuine confident smile and an open laptop nearby.',
      'founder-studio':
        'An authentic documentary portrait of a B2B founder in smart-casual attire inside a warm sunlit loft office, speaking expressively during a live prospect call with a notebook and sleek laptop open on the wooden desk.',
      'real-workspace':
        'A crisp morning-light editorial photograph of a high-output sales desk: flagship smartphone resting on an open leather notebook beside a sleek wireless headset, aluminum laptop, pen, and iced coffee glass on sunlit walnut wood.',
    },
  },
  {
    keywords: /\b(customer\s+support|helpdesk|support\s+team|ticket|receptionist|ivr|call\s+center|scheduling|appointment|booking)\b/i,
    scenes: {
      'editorial-photo':
        'A calm, smiling customer experience lead in a bright contemporary Scandinavian-style office wearing a lightweight wireless headset, speaking naturally during a live customer conversation with warm sunlight and leafy indoor plants softly blurred behind.',
      'founder-studio':
        'A candid editorial portrait of a customer operations manager at a bright sunlit studio desk with a sleek wireless headset and desktop microphone, relaxed confident demeanor and authentic natural lighting.',
      'real-workspace':
        'A bright photorealistic photograph of an inviting modern front desk: sleek office handset, minimalist wireless headset resting beside an open laptop, paper day-planner, and warm sunlight casting soft natural shadows.',
    },
  },
  {
    keywords: /\b(e-?commerce|shopify|retail|order\s+status|storefront|warehouse|logistics|shipping|fulfillment)\b/i,
    scenes: {
      'editorial-photo':
        'A sharp modern e-commerce brand founder standing in a sunlit minimalist fulfillment studio, smiling while taking a live customer call on a smartphone with neatly stacked kraft shipping boxes and bright shelving softly blurred in the background.',
      'founder-studio':
        'A candid editorial portrait of a direct-to-consumer founder seated at a bright birch studio table reviewing operations on a laptop while speaking on wireless earbuds in crisp natural daylight.',
      'real-workspace':
        'A natural-light studio photograph of an e-commerce founder desk: flagship smartphone, minimalist kraft shipping packages, stainless scissors, open aluminum laptop, and warm coffee mug on clean light wood.',
    },
  },
  {
    keywords: /\b(finance|financial|insurance|legal|law\s+firm|consulting|advisory|enterprise|boardroom|cfo|executive|competitive\s+moat)\b/i,
    scenes: {
      'editorial-photo':
        'Two sharp business executives in modern tailored attire having an engaged strategy discussion across a sunlit glass boardroom table with sleek laptops and ceramic espresso cups, soft city architecture visible through floor-to-ceiling windows.',
      'founder-studio':
        'An authoritative magazine-style portrait of an executive consultant standing near tall sunlit office windows during a focused phone call, crisp architectural daylight and authentic natural textures.',
      'real-workspace':
        'A refined photorealistic still life on an executive oak conference table in natural daylight: modern smartphone, dark leather portfolio, fountain pen, ceramic espresso cup, and closed aluminum laptop with soft glass office depth behind.',
    },
  },
  {
    keywords: /\b(webrtc|sip|telephony|latency|vapi|retell|twilio|n8n|webhook|crm|api|engineer\w*|developer|architect\w*|pipeline|infrastructure|code|llm|model)\b/i,
    scenes: {
      'editorial-photo':
        'A candid documentary photograph of a focused software engineer at a clean sunlit studio desk with a crisp dual-monitor workstation, matte-black desktop microphone, and smartphone held while testing a live voice call, warm natural window light from the side and shallow depth of field.',
      'founder-studio':
        'An authentic editorial portrait of an AI systems engineer in smart-casual attire inside a sunlit brick-and-glass studio office, holding a smartphone during a live call test beside an open laptop and desktop studio microphone.',
      'real-workspace':
        'A sharp photorealistic workstation photograph in crisp natural daylight: matte-black studio microphone on a desk arm, flagship smartphone on a minimalist dock, mechanical keyboard, aluminum laptop, and ceramic mug beside a sunny studio window.',
    },
  },
]

const DEFAULT_SCENES: Record<CoverImageStyle, string> = {
  'editorial-photo':
    'A candid magazine-grade editorial photograph of a confident business founder in a bright modern glass-and-wood studio office, engaged in a natural live phone conversation on a smartphone with an open laptop and espresso cup on the oak desk, warm natural daylight and shallow depth of field.',
  'founder-studio':
    'An authentic documentary editorial portrait of a modern technology founder in smart-casual attire seated near tall sunlit office windows with a sleek laptop and studio desk microphone nearby, warm natural light and confident expression.',
  'real-workspace':
    'A crisp natural-light editorial photograph of a modern executive desk: flagship smartphone, sleek wireless headset, aluminum laptop, open hardcover notebook, and ceramic coffee cup arranged naturally on warm oak wood with bright sunlit greenery softly blurred behind.',
}

function selectRealWorldScene(combinedText: string, style: CoverImageStyle): string {
  for (const preset of INDUSTRY_SCENE_PRESETS) {
    if (preset.keywords.test(combinedText)) {
      return preset.scenes[style]
    }
  }
  return DEFAULT_SCENES[style]
}

const PHOTOGRAPHY_DIRECTION =
  'Photography direction: authentic editorial magazine photography (Bloomberg Businessweek / Fast Company / Wired aesthetic), widescreen 16:9 composition, shot on a full-frame 35mm camera with a 50mm f/1.8 lens, natural daylight with crisp subject-background separation, rich natural skin tones and real physical textures, strong focal subject and visual contrast that stands out at blog card thumbnail size.'

const STRICT_REALISM_RULES =
  'Strict rules: MUST look like a real photograph captured on a physical camera. NO abstract art, NO 3D renders, NO glassmorphism, NO glowing neon waveforms, NO holograms, NO glowing brains, NO sci-fi robots, NO floating UI graphics, NO purple/cyan AI cliché backgrounds, and NO text, NO words, NO letters, NO numbers, NO watermarks, NO readable screens, and NO brand logos anywhere in the image.'

export function isAbstractSlopPrompt(prompt: string): boolean {
  const positiveOnly = prompt
    .replace(/\b(?:strictly\s+no|strictly\s+forbidden|avoid|never|without|not|no)\s+[^.;!\n]+/gi, ' ')
  return ABSTRACT_SLOP_PATTERN.test(positiveOnly)
}

export function buildCoverPromptFromBlog(input: {
  title?: string | null
  excerpt?: string | null
  content?: string | null
  style?: CoverImageStyle
}): string {
  const title = (input.title || '').trim()
  const excerpt = (input.excerpt || '').trim()
  const content = (input.content || '').trim()
  const style: CoverImageStyle = input.style || 'editorial-photo'

  if (!title && !excerpt && !content) {
    return ''
  }

  const headings = content ? extractTopHeadings(content, 3) : []
  const bodySnippet = !excerpt && content ? stripMarkdown(content).slice(0, 220) : ''

  const combinedText = [title, excerpt, headings.join(' '), bodySnippet].filter(Boolean).join(' ')
  const realScene = selectRealWorldScene(combinedText, style)

  const contextParts: string[] = []
  if (title) contextParts.push(`Article topic: "${title}".`)
  if (excerpt) contextParts.push(`Story context: ${excerpt.slice(0, 220)}.`)
  else if (bodySnippet) contextParts.push(`Story context: ${bodySnippet}.`)
  if (headings.length > 0) {
    contextParts.push(`Key themes: ${headings.join('; ')}.`)
  }

  return [
    'Create a candid, photorealistic widescreen (16:9) editorial photograph for a high-click-through business & AI blog cover.',
    `Real-world scene: ${realScene}`,
    ...contextParts,
    PHOTOGRAPHY_DIRECTION,
    STRICT_REALISM_RULES,
  ].join(' ')
}

export function buildCoverPromptFromPortfolio(input: {
  title?: string | null
  industryTag?: string | null
  description?: string | null
  style?: CoverImageStyle
}): string {
  const title = (input.title || '').trim()
  const industry = (input.industryTag || '').trim()
  const desc = (input.description || '').trim()
  const style: CoverImageStyle = input.style || 'editorial-photo'

  if (!title && !industry && !desc) {
    return ''
  }

  const combinedText = [title, industry, desc].filter(Boolean).join(' ')
  const realScene = selectRealWorldScene(combinedText, style)

  const contextParts: string[] = []
  if (title) contextParts.push(`Case study project: "${title}".`)
  if (industry) contextParts.push(`Industry domain: ${industry}.`)
  if (desc) contextParts.push(`Context: ${desc.slice(0, 220)}.`)

  return [
    'Create a photorealistic widescreen (16:9) editorial photograph for a real-world enterprise AI voice case study cover.',
    `Real-world scene: ${realScene}`,
    ...contextParts,
    PHOTOGRAPHY_DIRECTION,
    STRICT_REALISM_RULES,
  ].join(' ')
}

/**
 * Ensures an LLM-provided blog cover prompt produces genuine photography rather than
 * abstract 3D/holographic AI clichés. If the LLM slipped into abstract tropes, falls
 * back to our industry-matched photorealistic scene prompt built from the article.
 */
export function ensurePhotorealisticCoverPrompt(
  candidatePrompt: string | null | undefined,
  blogContext: {
    title?: string | null
    excerpt?: string | null
    content?: string | null
    style?: CoverImageStyle
  }
): string {
  const clean = (candidatePrompt || '').trim()
  if (!clean) {
    return buildCoverPromptFromBlog(blogContext)
  }
  if (/NO abstract art/i.test(clean) && !isAbstractSlopPrompt(clean)) {
    return clean
  }
  if (isAbstractSlopPrompt(clean)) {
    return buildCoverPromptFromBlog(blogContext)
  }
  return `${clean} ${PHOTOGRAPHY_DIRECTION} ${STRICT_REALISM_RULES}`
}

/**
 * Applied on `/api/generate-image` so even brief manual prompts generate authentic,
 * high-CTR photography instead of abstract 3D graphics (unless the admin explicitly
 * asks for a non-photographic style like a diagram or painting).
 */
export function enforceRealismOnImagePrompt(rawPrompt: string): string {
  const clean = rawPrompt.trim()
  if (!clean) return ''

  if (EXPLICIT_NON_PHOTO_PATTERN.test(clean)) {
    return clean
  }

  if (/NO abstract art/i.test(clean)) {
    return clean
  }

  const guard =
    ' Render as a genuine, photorealistic 16:9 widescreen editorial photograph shot on a 35mm full-frame camera (50mm f/1.8 lens) with real people or real physical objects, natural daylight, authentic textures, and strong visual contrast for high click-through. STRICTLY NO abstract art, NO 3D renders, NO glassmorphism, NO glowing neon waveforms, NO holograms, NO sci-fi robots, and NO text, NO words, NO letters, or logos anywhere in the image.'

  if (clean.length + guard.length <= 2480) {
    return `${clean}${guard}`
  }
  return `${clean.slice(0, 2480 - guard.length).trim()}${guard}`
}
