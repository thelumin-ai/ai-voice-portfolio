'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit,
  ExternalLink,
  Loader2,
  PenSquare,
  RotateCcw,
  Search,
  Trash2,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminViewToggle } from '@/components/admin/AdminCharts'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusFilterTabs,
  AdminStatusToggle,
  type StatusFilterValue,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import { deleteBlogPost, duplicateBlogPost, setBlogPostStatus } from './actions'

interface BlogPost {
  id: string
  title?: string | null
  slug?: string | null
  excerpt?: string | null
  cover_image_url?: string | null
  author?: string | null
  status?: string | null
  created_at?: string | null
  published_at?: string | null
}

const PAGE_SIZE = 10

function formatDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

export function BlogList({
  initialPosts,
  hasFetchError = false,
}: {
  initialPosts: BlogPost[]
  hasFetchError?: boolean
}) {
  const router = useRouter()
  const [posts, setPosts] = useState(initialPosts)
  const [prevInitial, setPrevInitial] = useState(initialPosts)
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const [viewMode, setViewMode] = useState<'visual' | 'list'>('visual')
  const [page, setPage] = useState(1)
  const toast = useAdminToast()

  const handleToggleStatus = async (post: BlogPost, nextStatus: 'published' | 'draft') => {
    const res = await setBlogPostStatus(post.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p)))
    toast.success(`"${post.title || 'Post'}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDuplicate = async (post: BlogPost) => {
    setDuplicatingId(post.id)
    try {
      const res = await duplicateBlogPost(post.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        if (res.data) {
          setPosts((prev) => [res.data as BlogPost, ...prev])
        }
        toast.success(`Duplicated "${post.title || 'Post'}" as Draft`)
        router.refresh()
      }
    } finally {
      setDuplicatingId(null)
    }
  }

  if (prevInitial !== initialPosts) {
    setPrevInitial(initialPosts)
    setPosts(initialPosts)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const result = await deleteBlogPost(deleteTarget.id)
      if (result.success) {
        setPosts((prev) => prev.filter((post) => post.id !== deleteTarget.id))
        toast.success(`Deleted "${deleteTarget.title || 'post'}"`)
        setDeleteTarget(null)
      } else {
        toast.error(result.error || 'Failed to delete blog post')
      }
    } catch {
      toast.error('Failed to delete blog post')
    } finally {
      setIsDeleting(false)
    }
  }

  if (posts.length === 0) {
    if (hasFetchError) {
      return (
        <div className="adm-surface adm-card-pad text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load blog posts.
        </div>
      )
    }
    return (
      <div className="adm-surface adm-card-pad">
        <AdminEmptyState
          icon={Edit}
          title="No blog posts yet"
          description="Create your first article or generate one with the built-in AI News Writer."
          action={
            <Button asChild size="sm">
              <Link href="/admin/blog/new">
                <PenSquare className="w-4 h-4 mr-2" />
                Write Post
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  const query = searchQuery.trim().toLowerCase()
  const filteredPosts = posts.filter((post) => {
    const normalizedStatus = (post.status || 'draft').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
    if (!query) return true
    return (
      (post.title || '').toLowerCase().includes(query) ||
      (post.slug || '').toLowerCase().includes(query)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const statusCounts = posts.reduce(
    (acc, post) => {
      acc.all += 1
      const st = (post.status || 'draft').toLowerCase()
      if (st === 'published') acc.published += 1
      else if (st === 'archived') acc.archived += 1
      else acc.draft += 1
      return acc
    },
    { all: 0, published: 0, draft: 0, archived: 0 }
  )

  return (
    <div className="space-y-4">
      <div className="adm-surface p-3 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search blog posts"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Search posts by title or slug..."
            className="adm-input pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
          <AdminStatusFilterTabs
            value={statusFilter}
            onChange={(next) => {
              setStatusFilter(next)
              setPage(1)
            }}
            counts={statusCounts}
          />
          <AdminViewToggle mode={viewMode} onChange={setViewMode} variant="grid-list" />
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="adm-surface p-8 text-center space-y-3">
          <p className="text-sm text-adm-muted">No blog posts match your current filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setPage(1)
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : viewMode === 'visual' ? (
        /* Visual Editorial Card Gallery */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedPosts.map((post) => {
            const titleLabel = post.title || 'Untitled Post'
            const slugLabel = post.slug || ''
            const cover = post.cover_image_url?.trim() || ''
            const hasSafeCover =
              Boolean(cover) &&
              (isSafeHttpUrl(cover) || (cover.startsWith('/') && !cover.startsWith('//')))

            return (
              <article
                key={post.id}
                className="group adm-visual-card flex flex-col overflow-hidden"
              >
                {/* Cover Artwork */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-adm-border bg-adm-surface-2">
                  {hasSafeCover ? (
                    <Image
                      src={cover}
                      alt={titleLabel}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{
                        backgroundImage:
                          'radial-gradient(ellipse 80% 70% at 25% 20%, var(--adm-accent-soft), transparent 70%), linear-gradient(135deg, rgba(139,92,246,0.14), rgba(16,185,129,0.08))',
                      }}
                    >
                      <div className="w-11 h-11 rounded-2xl border border-adm-border bg-adm-surface/80 backdrop-blur-sm flex items-center justify-center text-adm-accent shadow-sm">
                        <PenSquare className="w-5 h-5" />
                      </div>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent" />
                  <div className="absolute top-3 right-3 z-10">
                    <AdminStatusToggle
                      status={post.status}
                      itemLabel={titleLabel}
                      onToggle={(nextStatus) => handleToggleStatus(post, nextStatus)}
                    />
                  </div>
                  {slugLabel && (
                    <span className="absolute bottom-2.5 left-3 right-3 truncate text-[11px] font-mono text-white/90 drop-shadow">
                      /blog/{slugLabel}
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-2 leading-snug"
                    >
                      {titleLabel}
                    </Link>
                    <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed">
                      {post.excerpt?.trim() || 'No excerpt added yet — open the editor to add a summary.'}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-adm-border">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-adm-subtle">
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="w-3 h-3 shrink-0" />
                        <span className="truncate">{post.author?.trim() || 'Abimbola'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0 adm-num">
                        <Calendar className="w-3 h-3" />
                        {formatDate(post.published_at || post.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
                        <Link href={`/admin/blog/${post.id}`}>
                          <Edit className="h-3.5 w-3.5 mr-1.5" />
                          Edit Post
                        </Link>
                      </Button>
                      <div className="flex items-center gap-1">
                        {post.status === 'published' && slugLabel && (
                          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                            <a
                              href={`/blog/${slugLabel}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${titleLabel}`}
                              title="Open live article"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={duplicatingId === post.id}
                          aria-label={`Duplicate ${titleLabel}`}
                          title="Duplicate as draft"
                          onClick={() => handleDuplicate(post)}
                        >
                          {duplicatingId === post.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                          aria-label={`Delete ${titleLabel}`}
                          onClick={() => setDeleteTarget(post)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {paginatedPosts.map((post) => {
              const titleLabel = post.title || 'Untitled Post'
              const slugLabel = post.slug || ''
              return (
                <div
                  key={post.id}
                  className="adm-surface p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="font-semibold text-sm text-adm-text hover:text-adm-accent transition-colors line-clamp-2"
                      >
                        {titleLabel}
                      </Link>
                      {slugLabel && (
                        <span className="text-xs text-adm-subtle font-mono mt-0.5 block truncate">
                          /blog/{slugLabel}
                        </span>
                      )}
                    </div>
                    <AdminStatusToggle
                      status={post.status}
                      itemLabel={titleLabel}
                      onToggle={(nextStatus) => handleToggleStatus(post, nextStatus)}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-adm-border">
                    <span className="text-xs text-adm-muted">{formatDate(post.created_at)}</span>
                    <div className="flex items-center gap-1.5">
                      {post.status === 'published' && slugLabel && (
                        <Button variant="outline" size="icon" asChild>
                          <a
                            href={`/blog/${slugLabel}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${titleLabel}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={duplicatingId === post.id}
                        aria-label={`Duplicate ${titleLabel}`}
                        title="Duplicate as draft"
                        onClick={() => handleDuplicate(post)}
                      >
                        {duplicatingId === post.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                      <Button variant="outline" size="icon" asChild>
                        <Link href={`/admin/blog/${post.id}`} aria-label={`Edit ${titleLabel}`}>
                          <Edit className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Delete ${titleLabel}`}
                        onClick={() => setDeleteTarget(post)}
                        className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block adm-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-adm-border bg-adm-surface-2/60">
                    <th className="py-3.5 px-5 text-xs font-semibold text-adm-muted uppercase tracking-wider">
                      Title
                    </th>
                    <th className="py-3.5 px-5 text-xs font-semibold text-adm-muted uppercase tracking-wider">
                      Created
                    </th>
                    <th className="py-3.5 px-5 text-xs font-semibold text-adm-muted uppercase tracking-wider">
                      Status
                    </th>
                    <th className="py-3.5 px-5 text-xs font-semibold text-adm-muted uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-adm-border">
                  {paginatedPosts.map((post) => {
                    const titleLabel = post.title || 'Untitled Post'
                    const slugLabel = post.slug || ''
                    return (
                      <tr key={post.id} className="hover:bg-adm-surface-2/40 transition-colors">
                        <td className="py-3.5 px-5">
                          <Link
                            href={`/admin/blog/${post.id}`}
                            className="font-semibold text-adm-text hover:text-adm-accent transition-colors block truncate max-w-md"
                          >
                            {titleLabel}
                          </Link>
                          {slugLabel && (
                            <span className="text-xs text-adm-subtle font-mono mt-0.5 block truncate max-w-md">
                              /blog/{slugLabel}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-sm text-adm-muted whitespace-nowrap">
                          {formatDate(post.created_at)}
                        </td>
                        <td className="py-3.5 px-5">
                          <AdminStatusToggle
                            status={post.status}
                            itemLabel={titleLabel}
                            onToggle={(nextStatus) => handleToggleStatus(post, nextStatus)}
                          />
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {post.status === 'published' && slugLabel && (
                              <Button variant="outline" size="icon" asChild>
                                <a
                                  href={`/blog/${slugLabel}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`View ${titleLabel}`}
                                  title="Open live article"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={duplicatingId === post.id}
                              aria-label={`Duplicate ${titleLabel}`}
                              title="Duplicate as draft"
                              onClick={() => handleDuplicate(post)}
                            >
                              {duplicatingId === post.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                            <Button variant="outline" size="icon" asChild>
                              <Link href={`/admin/blog/${post.id}`} aria-label={`Edit ${titleLabel}`} title="Edit">
                                <Edit className="h-4 w-4" />
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label={`Delete ${titleLabel}`}
                              onClick={() => setDeleteTarget(post)}
                              className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-adm-muted">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filteredPosts.length)} of {filteredPosts.length}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Prev
            </Button>
            <span className="font-mono px-2">
              Page {currentPage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete blog post?"
        description={`This will permanently remove "${deleteTarget?.title || 'this post'}" from your blog.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
