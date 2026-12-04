'use server'

import { createPublicClient } from '@/lib/supabase/public'
import { requireAdmin } from '@/lib/auth/admin'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  HeroContent,
  AboutContent,
  ProblemContent,
  defaultHeroContent,
  defaultAboutContent,
  defaultProblemContent,
} from './defaults'

const heroContentSchema = z.object({
  badge: z.string().trim().max(120),
  headline: z.string().trim().min(1, 'Headline is required').max(300),
  subtext: z.string().trim().max(1000),
  cta_primary: z.string().trim().max(80),
  cta_secondary: z.string().trim().max(80),
})

const aboutContentSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  title: z.string().trim().max(160),
  bio: z.array(z.string().trim().max(2000)).max(10),
  skills: z.array(z.string().trim().max(120)).max(20),
  cta_text: z.string().trim().max(80),
  linkedin_text: z.string().trim().max(80),
})

const problemContentSchema = z.object({
  headline: z.string().trim().min(1, 'Headline is required').max(300),
  description: z.string().trim().max(2000),
  solution_title: z.string().trim().max(200),
  solution_text: z.string().trim().max(2000),
})

export async function getContentSettings() {
  try {
    const supabase = createPublicClient()

    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', ['hero_content', 'about_content', 'problem_content'])

    if (error) {
      console.error('Error fetching content settings:', error)
      return { hero: defaultHeroContent, about: defaultAboutContent, problem: defaultProblemContent }
    }

    let hero = defaultHeroContent
    let about = defaultAboutContent
    let problem = defaultProblemContent

    data?.forEach((row) => {
      if (row.setting_key === 'hero_content' && row.setting_value) {
        hero = { ...defaultHeroContent, ...row.setting_value }
      }
      if (row.setting_key === 'about_content' && row.setting_value) {
        about = { ...defaultAboutContent, ...row.setting_value }
      }
      if (row.setting_key === 'problem_content' && row.setting_value) {
        problem = { ...defaultProblemContent, ...row.setting_value }
      }
    })

    return { hero, about, problem }
  } catch (error) {
    console.error('Exception in getContentSettings:', error)
    return { hero: defaultHeroContent, about: defaultAboutContent, problem: defaultProblemContent }
  }
}

export async function getAdminContentSettings(): Promise<{
  hero: HeroContent
  about: AboutContent
  problem: ProblemContent
  error?: string
}> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return {
      hero: defaultHeroContent,
      about: defaultAboutContent,
      problem: defaultProblemContent,
      error: 'Unauthorized',
    }
  }

  const { data, error } = await auth.supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['hero_content', 'about_content', 'problem_content'])

  if (error) {
    console.error('Error fetching admin content settings:', error)
    return {
      hero: defaultHeroContent,
      about: defaultAboutContent,
      problem: defaultProblemContent,
      error: error.message || 'Failed to fetch content settings',
    }
  }

  let hero = defaultHeroContent
  let about = defaultAboutContent
  let problem = defaultProblemContent

  data?.forEach((row) => {
    if (row.setting_key === 'hero_content' && row.setting_value) {
      hero = { ...defaultHeroContent, ...row.setting_value }
    }
    if (row.setting_key === 'about_content' && row.setting_value) {
      about = { ...defaultAboutContent, ...row.setting_value }
    }
    if (row.setting_key === 'problem_content' && row.setting_value) {
      problem = { ...defaultProblemContent, ...row.setting_value }
    }
  })

  return { hero, about, problem }
}

export async function updateHeroContent(content: HeroContent) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = heroContentSchema.safeParse(content)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid hero content' }
  }

  const { error } = await auth.supabase
    .from('site_settings')
    .upsert(
      {
        setting_key: 'hero_content',
        setting_value: parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )

  if (error) {
    console.error('Error updating hero content:', error)
    return { error: 'Failed to update hero content' }
  }

  revalidatePath('/')
  revalidatePath('/admin/content')
  return { success: true }
}

export async function updateAboutContent(content: AboutContent) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = aboutContentSchema.safeParse(content)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid about content' }
  }

  const { error } = await auth.supabase
    .from('site_settings')
    .upsert(
      {
        setting_key: 'about_content',
        setting_value: parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )

  if (error) {
    console.error('Error updating about content:', error)
    return { error: 'Failed to update about content' }
  }

  revalidatePath('/')
  revalidatePath('/admin/content')
  return { success: true }
}

export async function updateProblemContent(content: ProblemContent) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = problemContentSchema.safeParse(content)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid problem content' }
  }

  const { error } = await auth.supabase
    .from('site_settings')
    .upsert(
      {
        setting_key: 'problem_content',
        setting_value: parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )

  if (error) {
    console.error('Error updating problem content:', error)
    return { error: 'Failed to update problem content' }
  }

  revalidatePath('/')
  revalidatePath('/admin/content')
  return { success: true }
}
