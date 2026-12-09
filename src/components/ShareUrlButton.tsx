'use client'

import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'

interface ShareUrlButtonProps {
  title: string
  path?: string
  compact?: boolean
  label?: string
}

export function ShareUrlButton({
  title,
  path,
  compact = false,
  label,
}: ShareUrlButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    if (typeof window === 'undefined') return
    const url = path ? new URL(path, window.location.origin).toString() : window.location.href

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // User cancelled or share unsupported — fall through to copy
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-800 dark:text-gray-200 font-medium transition-colors ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm min-h-[40px]'
      }`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          {compact ? (
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{label || (compact ? 'Copy Link' : 'Share')}</span>
        </>
      )}
    </button>
  )
}
