'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Calendar, ChevronLeft, ChevronRight, Search, User, X } from 'lucide-react'
import { SafeImage } from '@/components/SafeImage'

export interface BlogIndexItem {
  id: string
  title: string
  slug: string
  excerpt: string
  author: string
  coverImageUrl: string | null
  formattedDate: string
}

const PAGE_SIZE = 8

export function BlogIndexClient({ posts }: { posts: BlogIndexItem[] }) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return posts
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q)
    )
  }, [posts, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      {posts.length > 2 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-gray-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search articles, CRM, n8n, Shopify, AI agents..."
              aria-label="Search blog articles"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 text-sm text-black dark:text-white placeholder:text-gray-500 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setPage(1)
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-500 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="text-xs font-medium text-gray-600 dark:text-zinc-400">
            Showing {visible.length} of {filtered.length}{' '}
            {filtered.length === 1 ? 'article' : 'articles'}
          </p>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl">
          <p className="text-gray-700 dark:text-zinc-300 font-medium mb-3">
            No articles matched &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setPage(1)
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visible.map((post) => (
            <Link
              href={`/blog/${post.slug}`}
              key={post.id}
              className="group flex flex-col bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all duration-300 shadow-sm dark:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {post.coverImageUrl ? (
                <div className="relative w-full h-48 overflow-hidden bg-gray-100 dark:bg-zinc-800">
                  <SafeImage
                    src={post.coverImageUrl}
                    alt={post.title || 'Blog post cover'}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              ) : (
                <div className="w-full h-48 bg-gradient-to-br from-blue-600/10 via-indigo-500/10 to-purple-500/10 flex items-center justify-center">
                  <span
                    className="text-blue-700/50 dark:text-blue-400/50 text-4xl font-bold tracking-tight"
                    aria-hidden="true"
                  >
                    AI
                  </span>
                </div>
              )}

              <div className="p-6 flex flex-col flex-grow">
                <h2 className="text-xl sm:text-2xl font-bold text-black dark:text-white mb-3 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6 flex-grow line-clamp-3 text-sm sm:text-base">
                  {post.excerpt}
                </p>

                <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mt-auto pt-4 border-t border-black/5 dark:border-white/5">
                  <div className="flex items-center">
                    <User className="w-4 h-4 mr-2" aria-hidden="true" />
                    {post.author}
                  </div>
                  {post.formattedDate && (
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                      {post.formattedDate}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Blog pagination"
          className="flex items-center justify-center gap-3 pt-4"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-semibold text-gray-800 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-blue-500/40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <span className="text-sm font-medium text-gray-600 dark:text-zinc-400 px-2">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-semibold text-gray-800 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-blue-500/40 transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
