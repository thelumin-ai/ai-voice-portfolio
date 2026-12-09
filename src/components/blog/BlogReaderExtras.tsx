'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, List, Share2 } from 'lucide-react'
import { ShareUrlButton } from '@/components/ShareUrlButton'

export interface TocHeading {
  id: string
  text: string
  level: 2 | 3
}

export function BlogTableOfContents({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || '')

  useEffect(() => {
    if (headings.length === 0 || typeof IntersectionObserver === 'undefined') return

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el))

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting)
        if (visible?.target?.id) {
          setActiveId(visible.target.id)
        }
      },
      { rootMargin: '-88px 0px -65% 0px', threshold: 0.1 }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [headings])

  if (headings.length < 2) return null

  return (
    <nav
      aria-label="Table of contents"
      className="rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/80 dark:bg-zinc-900/70 p-5"
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-zinc-400 mb-3">
        <List className="w-3.5 h-3.5" aria-hidden="true" />
        <span>On this page</span>
      </div>
      <ul className="space-y-1.5 text-sm">
        {headings.map((heading) => {
          const isActive = activeId === heading.id
          return (
            <li key={heading.id} className={heading.level === 3 ? 'pl-3' : ''}>
              <a
                href={`#${heading.id}`}
                onClick={() => setActiveId(heading.id)}
                className={`block py-1 leading-snug transition-colors ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-gray-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                {heading.text}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function CopyCodeBlock({ children }: { children: ReactNode }) {
  const preRef = useRef<HTMLPreElement | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const text = preRef.current?.innerText || ''
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="relative group my-6">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Copied code block' : 'Copy code block'}
        className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1.5 text-xs font-semibold opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity border border-white/10"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
      <pre ref={preRef} className="overflow-x-auto">
        {children}
      </pre>
    </div>
  )
}

export function BlogShareBar({
  title,
  url,
  path,
}: {
  title: string
  url: string
  path: string
}) {
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-5 px-5 rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-zinc-200">
        <Share2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <span>Share this breakdown</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-200 hover:border-blue-500/40 transition-colors"
        >
          Share on X
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-200 hover:border-blue-500/40 transition-colors"
        >
          LinkedIn
        </a>
        <ShareUrlButton title={title} path={path} label="Copy Link" />
      </div>
    </div>
  )
}
