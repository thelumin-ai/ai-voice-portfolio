'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Copy,
  ExternalLink,
  FileAudio,
  FileText,
  FileVideo,
  HardDrive,
  ImageIcon,
  Search,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminConfirmDialog, AdminEmptyState } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deleteMediaFile, type MediaAssetItem } from './actions'

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isImageAsset(asset: MediaAssetItem): boolean {
  if (asset.mimeType.startsWith('image/')) return true
  return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(asset.name)
}

function isAudioAsset(asset: MediaAssetItem): boolean {
  if (asset.mimeType.startsWith('audio/')) return true
  return /\.(mp3|wav|ogg|m4a|webm)$/i.test(asset.name)
}

function isVideoAsset(asset: MediaAssetItem): boolean {
  if (asset.mimeType.startsWith('video/')) return true
  return /\.(mp4|mov|mkv)$/i.test(asset.name)
}

export function MediaLibraryClient({ initialAssets }: { initialAssets: MediaAssetItem[] }) {
  const router = useRouter()
  const toast = useAdminToast()
  const [assets, setAssets] = useState(initialAssets)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [folderFilter, setFolderFilter] = useState('all')
  const [onlyUnused, setOnlyUnused] = useState(false)
  const [copiedPath, setCopiedPath] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const folders = useMemo(() => {
    const set = new Set<string>()
    assets.forEach((a) => set.add(a.folder))
    return ['all', ...Array.from(set).sort()]
  }, [assets])

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase()
    return assets.filter((asset) => {
      if (folderFilter !== 'all' && asset.folder !== folderFilter) return false
      if (onlyUnused && asset.inUse) return false
      if (!q) return true
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.folder.toLowerCase().includes(q) ||
        asset.usedBy.some((u) => u.toLowerCase().includes(q))
      )
    })
  }, [assets, deferredSearch, folderFilter, onlyUnused])

  const totalBytes = assets.reduce((sum, a) => sum + (a.size || 0), 0)
  const unusedCount = assets.filter((a) => !a.inUse).length

  const handleCopyUrl = async (asset: MediaAssetItem) => {
    try {
      await navigator.clipboard.writeText(asset.publicUrl)
      setCopiedPath(asset.path)
      toast.success('Copied public URL')
      window.setTimeout(() => setCopiedPath((prev) => (prev === asset.path ? null : prev)), 1800)
    } catch {
      toast.error('Failed to copy URL')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await deleteMediaFile(deleteTarget.path)
      if (res.success) {
        setAssets((prev) => prev.filter((a) => a.path !== deleteTarget.path))
        toast.success(`Deleted "${deleteTarget.name}"`)
        setDeleteTarget(null)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to delete file')
      }
    } finally {
      setIsDeleting(false)
    }
  }

  if (assets.length === 0) {
    return (
      <div className="adm-surface adm-card-pad">
        <AdminEmptyState
          icon={ImageIcon}
          title="No uploaded media files yet"
          description="Images, audio recordings, and video demos uploaded through Portfolio, Blog, Use Cases, or Settings will appear here."
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Storage Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="adm-surface p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-adm-accent-soft text-adm-accent flex items-center justify-center shrink-0">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-adm-muted">Total Stored</p>
            <p className="text-lg font-bold text-adm-text">
              {assets.length} files · {formatBytes(totalBytes)}
            </p>
          </div>
        </div>
        <div className="adm-surface p-4">
          <p className="text-xs text-adm-muted">Referenced by Site</p>
          <p className="text-lg font-bold text-adm-success-text mt-0.5">
            {assets.length - unusedCount} active
          </p>
        </div>
        <div className="adm-surface p-4">
          <p className="text-xs text-adm-muted">Potentially Unused (Orphans)</p>
          <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
            {unusedCount} unused
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="adm-surface p-3.5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, folder, or linked record..."
            aria-label="Search media files"
            className="adm-input pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Filter by folder"
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="adm-input w-auto text-xs py-1.5"
          >
            {folders.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'All Folders' : `Folder: ${f}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyUnused((prev) => !prev)}
            aria-pressed={onlyUnused}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              onlyUnused
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-adm-border bg-adm-surface-2 text-adm-muted hover:text-adm-text'
            }`}
          >
            Unused Only ({unusedCount})
          </button>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="adm-surface p-10 text-center text-sm text-adm-muted">
          No media assets match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((asset) => {
            const isImg = isImageAsset(asset)
            const isAud = isAudioAsset(asset)
            const isVid = isVideoAsset(asset)
            return (
              <div
                key={asset.path}
                className="adm-surface overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40 bg-adm-surface-2 border-b border-adm-border flex items-center justify-center overflow-hidden">
                    {isImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={asset.publicUrl}
                        alt={asset.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : isAud ? (
                      <div className="flex flex-col items-center gap-2 text-adm-muted">
                        <FileAudio className="w-10 h-10 text-adm-accent" />
                        <span className="text-xs font-medium">Audio File</span>
                      </div>
                    ) : isVid ? (
                      <div className="flex flex-col items-center gap-2 text-adm-muted">
                        <FileVideo className="w-10 h-10 text-adm-accent" />
                        <span className="text-xs font-medium">Video File</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-adm-muted">
                        <FileText className="w-10 h-10 text-adm-muted" />
                        <span className="text-xs font-medium">{asset.mimeType || 'Asset'}</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-semibold uppercase tracking-wide">
                        {asset.folder}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          asset.inUse
                            ? 'bg-emerald-950/85 text-emerald-300 border-emerald-500/40'
                            : 'bg-amber-950/85 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {asset.inUse ? `In Use (${asset.usedBy.length})` : 'Unused'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <p
                      className="text-sm font-semibold text-adm-text truncate"
                      title={asset.name}
                    >
                      {asset.name}
                    </p>
                    <p className="text-xs text-adm-muted">
                      {formatBytes(asset.size)}
                      {asset.updatedAt
                        ? ` · ${new Date(asset.updatedAt).toLocaleDateString()}`
                        : ''}
                    </p>
                    {asset.usedBy.length > 0 && (
                      <p className="text-[11px] text-adm-subtle line-clamp-2">
                        Used by: {asset.usedBy.join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-adm-border bg-adm-surface-2/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(asset)}
                    >
                      {copiedPath === asset.path ? (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1 text-adm-success-text" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          Copy URL
                        </>
                      )}
                    </Button>
                    <Button type="button" size="icon" variant="outline" asChild>
                      <a
                        href={asset.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${asset.name} in new tab`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setDeleteTarget(asset)}
                    aria-label={`Delete ${asset.name}`}
                    className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete media file?"
        description={
          deleteTarget?.inUse
            ? `Warning: "${deleteTarget.name}" is currently referenced by ${deleteTarget.usedBy.join(', ')}. Deleting it may cause broken images or media links.`
            : `This will permanently remove "${deleteTarget?.name || 'this file'}" from Supabase Storage.`
        }
        confirmLabel="Delete File"
        destructive
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
