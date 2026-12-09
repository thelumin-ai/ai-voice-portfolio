'use client'

import React, { useMemo, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpDown,
  Check,
  Cpu,
  Edit3,
  Layers,
  LayoutGrid,
  Loader2,
  Mic,
  Plug,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Workflow,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { useAdminPreferencesSnapshot } from '@/components/admin/AdminPreferencesContext'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusFilterTabs,
  AdminStatusToggle,
  type StatusFilterValue,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import { SortableItem, type TechItem } from './SortableItem'
import {
  createTechItem,
  deleteTechItem,
  setTechItemStatus,
  updateTechItem,
  updateTechStackOrder,
} from './actions'

const PRESET_CATEGORIES = [
  'Voice & Chat Infrastructure',
  'Automation Engines',
  'Voice & Text Generation',
  'Core Intelligence',
  'CRM & Integrations',
]

const CATEGORY_META: Record<string, { color: string; icon: LucideIcon }> = {
  'Voice & Chat Infrastructure': { color: '#3b82f6', icon: Mic },
  'Automation Engines': { color: '#8b5cf6', icon: Workflow },
  'Voice & Text Generation': { color: '#06b6d4', icon: Sparkles },
  'Core Intelligence': { color: '#10b981', icon: Cpu },
  'CRM & Integrations': { color: '#f59e0b', icon: Plug },
}

const FALLBACK_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899']

function getCategoryMeta(category: string): { color: string; icon: LucideIcon } {
  const trimmed = category.trim()
  if (CATEGORY_META[trimmed]) return CATEGORY_META[trimmed]
  let hash = 0
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) % FALLBACK_COLORS.length
  }
  return {
    color: FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length],
    icon: Layers,
  }
}

function getToolMonogram(name: string): string {
  const cleaned = name.replace(/\.(ai|io|js|com)$/i, '').trim()
  if (!cleaned) return 'T'
  const words = cleaned.split(/[\s/&_-]+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function hasSafeIconUrl(url?: string | null): boolean {
  const trimmed = (url || '').trim()
  return Boolean(trimmed) && (isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//')))
}

export function SortableList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: TechItem[]
  hasFetchError?: boolean
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const preferences = useAdminPreferencesSnapshot()

  const [items, setItems] = useState<TechItem[]>(initialItems)
  const [prevInitial, setPrevInitial] = useState<TechItem[]>(initialItems)
  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems)
    setItems(initialItems)
  }

  // Filters & view state
  const [viewMode, setViewMode] = useState<'grouped' | 'reorder'>('grouped')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false)

  // Inline quick-add per category
  const [inlineAddCategory, setInlineAddCategory] = useState<string | null>(null)
  const [inlineAddName, setInlineAddName] = useState('')
  const [isInlineAdding, setIsInlineAdding] = useState(false)

  // Quick-Edit / Create Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<TechItem | null>(null)
  const [modalName, setModalName] = useState('')
  const [modalCategory, setModalCategory] = useState(PRESET_CATEGORIES[0])
  const [modalCustomCat, setModalCustomCat] = useState(false)
  const [modalIconUrl, setModalIconUrl] = useState('')
  const [modalStatus, setModalStatus] = useState<'published' | 'draft' | 'archived'>('published')
  const [isSavingModal, setIsSavingModal] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<TechItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const allCategories = useMemo(() => {
    const seen = new Set<string>()
    const ordered: string[] = []
    for (const item of items) {
      const cat = (item.category || 'Other Tools').trim()
      if (!seen.has(cat)) {
        seen.add(cat)
        ordered.push(cat)
      }
    }
    return ordered
  }, [items])

  const modalCategoryChoices = useMemo(() => {
    const set = new Set<string>([...PRESET_CATEGORIES, ...allCategories])
    return Array.from(set)
  }, [allCategories])

  const statusCounts = useMemo(
    () =>
      items.reduce(
        (acc, item) => {
          acc.all += 1
          const st = (item.status || 'draft').toLowerCase()
          if (st === 'published') acc.published += 1
          else if (st === 'archived') acc.archived += 1
          else acc.draft += 1
          return acc
        },
        { all: 0, published: 0, draft: 0, archived: 0 }
      ),
    [items]
  )

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of items) {
      const cat = (item.category || 'Other Tools').trim()
      map[cat] = (map[cat] || 0) + 1
    }
    return map
  }, [items])

  const query = searchQuery.trim().toLowerCase()
  const isFiltered = query.length > 0 || statusFilter !== 'all' || activeCategory !== 'all'

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const st = (item.status || 'draft').toLowerCase()
        const cat = (item.category || 'Other Tools').trim()
        if (statusFilter !== 'all' && st !== statusFilter) return false
        if (activeCategory !== 'all' && cat !== activeCategory) return false
        if (!query) return true
        return (
          (item.name || '').toLowerCase().includes(query) ||
          cat.toLowerCase().includes(query)
        )
      }),
    [items, statusFilter, activeCategory, query]
  )

  const groupedCategories = useMemo(() => {
    const map = new Map<string, TechItem[]>()
    for (const item of filteredItems) {
      const cat = (item.category || 'Other Tools').trim()
      const arr = map.get(cat) || []
      arr.push(item)
      map.set(cat, arr)
    }
    return Array.from(map.entries()).map(([category, tools]) => ({
      category,
      tools,
      liveCount: tools.filter((t) => (t.status || 'draft').toLowerCase() === 'published').length,
    }))
  }, [filteredItems])

  const openQuickCreate = (presetCategory?: string) => {
    const defaultCat = presetCategory || PRESET_CATEGORIES[0]
    setEditingItem(null)
    setModalName('')
    setModalCategory(defaultCat)
    setModalCustomCat(!modalCategoryChoices.includes(defaultCat))
    setModalIconUrl('')
    setModalStatus('published')
    setModalOpen(true)
  }

  const openQuickEdit = (item: TechItem) => {
    const cat = (item.category || PRESET_CATEGORIES[0]).trim()
    setEditingItem(item)
    setModalName(item.name || '')
    setModalCategory(cat)
    setModalCustomCat(!modalCategoryChoices.includes(cat))
    setModalIconUrl(item.icon_url || '')
    setModalStatus(
      item.status === 'draft' || item.status === 'archived' ? item.status : 'published'
    )
    setModalOpen(true)
  }

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = modalName.trim()
    const trimmedCategory = modalCategory.trim()
    if (!trimmedName) {
      toast.error('Please enter a tool name')
      return
    }
    if (!trimmedCategory) {
      toast.error('Please pick or enter a category')
      return
    }

    setIsSavingModal(true)
    try {
      const payload = {
        name: trimmedName,
        category: trimmedCategory,
        icon_url: modalIconUrl.trim(),
        status: modalStatus,
        display_order: editingItem
          ? typeof editingItem.display_order === 'number'
            ? editingItem.display_order
            : 0
          : items.length,
      }

      if (editingItem) {
        const res = await updateTechItem(editingItem.id, payload)
        if (res?.error) {
          toast.error(res.error)
          return
        }
        setItems((prev) =>
          prev.map((row) =>
            row.id === editingItem.id
              ? {
                  ...row,
                  ...(res.data || payload),
                }
              : row
          )
        )
        toast.success(`Updated "${trimmedName}"`)
      } else {
        const res = await createTechItem(payload)
        if (res?.error) {
          toast.error(res.error)
          return
        }
        if (res.data) {
          setItems((prev) => [...prev, res.data as TechItem])
        }
        toast.success(`Added "${trimmedName}" to ${trimmedCategory}`)
      }
      setModalOpen(false)
      router.refresh()
    } finally {
      setIsSavingModal(false)
    }
  }

  const handleInlineAddSubmit = async (category: string) => {
    const trimmed = inlineAddName.trim()
    if (!trimmed) return
    setIsInlineAdding(true)
    try {
      const res = await createTechItem({
        name: trimmed,
        category,
        icon_url: '',
        status: 'published',
        display_order: items.length,
      })
      if (res?.error) {
        toast.error(res.error)
        return
      }
      if (res.data) {
        setItems((prev) => [...prev, res.data as TechItem])
      }
      setInlineAddName('')
      toast.success(`Added "${trimmed}" to ${category}`)
      router.refresh()
    } finally {
      setIsInlineAdding(false)
    }
  }

  const handleToggleStatus = async (item: TechItem, nextStatus: 'published' | 'draft') => {
    const res = await setTechItemStatus(item.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row)))
    toast.success(`"${item.name || 'Tool'}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await deleteTechItem(deleteTarget.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id))
        toast.success(`Deleted "${deleteTarget.name || 'Tool'}"`)
        setDeleteTarget(null)
        router.refresh()
      }
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (isFiltered) return
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const previousItems = items
    const updatedItems = arrayMove(items, oldIndex, newIndex).map((item, index) => ({
      ...item,
      display_order: index,
    }))

    setItems(updatedItems)
    setIsUpdatingOrder(true)

    try {
      const res = await updateTechStackOrder(
        updatedItems.map((i) => ({ id: i.id, display_order: i.display_order ?? 0 }))
      )
      if (res?.error) {
        setItems(previousItems)
        toast.error(res.error)
      } else {
        toast.success('Tech stack order updated')
      }
    } catch {
      setItems(previousItems)
      toast.error('Failed to update order')
    } finally {
      setIsUpdatingOrder(false)
    }
  }

  if (items.length === 0) {
    if (hasFetchError) {
      return (
        <div className="adm-surface adm-card-pad text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load tech stack tools.
        </div>
      )
    }
    return (
      <div className="adm-surface adm-card-pad">
        <AdminEmptyState
          icon={Wrench}
          title="No tech stack items in database yet"
          description="Click Import Website Defaults above to load the 20 live homepage tools across 5 categories, or add your first tool directly."
          action={
            <Button size="sm" onClick={() => openQuickCreate()}>
              <Plus className="w-4 h-4 mr-2" />
              Add First Tool
            </Button>
          }
        />
      </div>
    )
  }

  const activeModalMeta = getCategoryMeta(modalCategory || 'Tools')

  return (
    <div className="space-y-5">
      {/* Friendly Filter & Controls Bar */}
      <div className="adm-surface p-3.5 sm:p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search tech stack tools"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools or categories (e.g. Vapi, n8n, OpenAI)..."
              className="adm-input pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
            <AdminStatusFilterTabs
              value={statusFilter}
              onChange={setStatusFilter}
              counts={statusCounts}
            />

            <div
              role="group"
              aria-label="Switch tech stack layout"
              className="inline-flex items-center rounded-xl border border-adm-border bg-adm-surface-2/80 p-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                aria-pressed={viewMode === 'grouped'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'grouped'
                    ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
                    : 'text-adm-muted hover:text-adm-text'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>By Category</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('reorder')}
                aria-pressed={viewMode === 'reorder'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'reorder'
                    ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
                    : 'text-adm-muted hover:text-adm-text'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Reorder</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Quick-Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-adm-border">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by category">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                activeCategory === 'all'
                  ? 'border-adm-accent bg-adm-accent-soft text-adm-accent'
                  : 'border-adm-border bg-adm-surface-2/50 text-adm-muted hover:text-adm-text'
              }`}
            >
              <span>All Categories</span>
              <span className="text-[11px] opacity-80 adm-num">{items.length}</span>
            </button>

            {allCategories.map((cat) => {
              const meta = getCategoryMeta(cat)
              const active = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory((prev) => (prev === cat ? 'all' : cat))}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? 'border-adm-accent bg-adm-accent-soft text-adm-text'
                      : 'border-adm-border bg-adm-surface-2/50 text-adm-muted hover:text-adm-text'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span>{cat}</span>
                  <span className="text-[11px] opacity-75 adm-num">{categoryCounts[cat] || 0}</span>
                </button>
              )
            })}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              openQuickCreate(activeCategory !== 'all' ? activeCategory : undefined)
            }
            className="h-8 text-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Quick Add Tool
          </Button>
        </div>

        {viewMode === 'reorder' && isFiltered && (
          <p className="text-xs text-adm-warn-text">
            Clear search, status, and category filters to drag-and-drop reorder tools.
          </p>
        )}
      </div>

      {/* Empty Search Result */}
      {filteredItems.length === 0 ? (
        <div className="adm-surface p-10 text-center space-y-3">
          <p className="text-sm text-adm-muted">No tools match your current filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setActiveCategory('all')
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : viewMode === 'grouped' ? (
        /* Category-Grouped Studio Boards (Mirrors Public Homepage!) */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
          {groupedCategories.map(({ category, tools, liveCount }) => {
            const meta = getCategoryMeta(category)
            const CatIcon = meta.icon
            const isAddingHere = inlineAddCategory === category

            return (
              <section
                key={category}
                aria-label={category}
                className="adm-surface-elevated overflow-hidden flex flex-col"
              >
                {/* Colored Category Accent Header */}
                <div className="h-[3px] w-full" style={{ backgroundColor: meta.color }} />
                <div className="px-4 py-3.5 border-b border-adm-border bg-adm-surface-2/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${meta.color}1c`,
                        borderColor: `${meta.color}38`,
                        color: meta.color,
                      }}
                    >
                      <CatIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-adm-text truncate">{category}</h2>
                      <p className="text-[11px] text-adm-subtle adm-num">
                        {tools.length} tool{tools.length === 1 ? '' : 's'} · {liveCount} live
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openQuickCreate(category)}
                    title={`Add tool with logo to ${category}`}
                    aria-label={`Add tool with logo to ${category}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-adm-border bg-adm-surface text-adm-muted hover:text-adm-accent hover:border-adm-accent/40 transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Friendly Tool Rows inside this Category */}
                <div className="p-3 space-y-2">
                  {tools.map((tool) => {
                    const toolName = tool.name?.trim() || 'Unnamed Tool'
                    const safeIcon = hasSafeIconUrl(tool.icon_url)

                    return (
                      <div
                        key={tool.id}
                        className="group flex items-center justify-between gap-2.5 rounded-xl border border-adm-border/80 bg-adm-surface-2/40 px-3 py-2.5 hover:border-adm-accent/45 hover:bg-adm-surface-2/85 transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => openQuickEdit(tool)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left focus:outline-none"
                          title="Click to edit name, logo, or category"
                        >
                          <div
                            className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden"
                            style={{
                              backgroundColor: safeIcon ? 'var(--adm-surface)' : `${meta.color}18`,
                              borderColor: `${meta.color}35`,
                              color: meta.color,
                            }}
                          >
                            {safeIcon ? (
                              <Image
                                src={tool.icon_url!.trim()}
                                alt={toolName}
                                width={20}
                                height={20}
                                unoptimized
                                className="w-5 h-5 object-contain"
                              />
                            ) : (
                              <span className="text-[11px] font-bold tracking-tight">
                                {getToolMonogram(toolName)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-adm-text group-hover:text-adm-accent transition-colors truncate">
                              {toolName}
                            </p>
                            <p className="text-[10px] text-adm-subtle truncate">
                              {safeIcon ? 'Custom logo' : 'Click to edit or add logo'}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <AdminStatusToggle
                            status={tool.status}
                            itemLabel={toolName}
                            onToggle={(next) => handleToggleStatus(tool, next)}
                          />
                          <button
                            type="button"
                            onClick={() => openQuickEdit(tool)}
                            aria-label={`Edit ${toolName}`}
                            title="Quick edit"
                            className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tool)}
                            aria-label={`Delete ${toolName}`}
                            title="Delete tool"
                            className="p-1.5 rounded-lg text-adm-muted hover:text-adm-danger-text hover:bg-adm-danger-bg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Inline Instant Add Footnote */}
                <div className="px-3 pb-3 pt-1 mt-auto">
                  {isAddingHere ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        handleInlineAddSubmit(category)
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-adm-accent/50 bg-adm-surface p-1.5"
                    >
                      <input
                        type="text"
                        value={inlineAddName}
                        onChange={(e) => setInlineAddName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setInlineAddCategory(null)
                            setInlineAddName('')
                          }
                        }}
                        placeholder="Tool name (e.g. Deepgram)..."
                        aria-label={`New tool name for ${category}`}
                        autoFocus
                        disabled={isInlineAdding}
                        className="flex-1 min-w-0 bg-transparent px-2 py-1 text-xs text-adm-text placeholder:text-adm-subtle focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isInlineAdding || !inlineAddName.trim()}
                        className="h-7 px-2.5 text-xs shrink-0"
                      >
                        {isInlineAdding ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          'Add'
                        )}
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          setInlineAddCategory(null)
                          setInlineAddName('')
                        }}
                        aria-label="Cancel quick add"
                        className="p-1 rounded-md text-adm-muted hover:text-adm-text"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setInlineAddCategory(category)
                        setInlineAddName('')
                      }}
                      className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-adm-border py-2 text-xs font-medium text-adm-muted hover:border-adm-accent/50 hover:text-adm-accent hover:bg-adm-accent-soft/40 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add tool to {category}</span>
                    </button>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        /* Drag-to-Reorder List View */
        <div
          className={`adm-surface adm-card-pad space-y-3 ${
            isUpdatingOrder ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <p className="text-xs text-adm-muted pb-1">
            Drag handles on the left to adjust display order across your website.
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredItems.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredItems.map((item) => (
                <SortableItem
                  key={item.id}
                  id={item.id}
                  item={item}
                  reorderDisabled={isFiltered}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Instant Quick-Add / Quick-Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          data-mode={preferences.mode}
          data-accent={preferences.accent}
          data-density={preferences.density}
          className="admin-root w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar bg-adm-surface border border-adm-border rounded-2xl p-0 text-adm-text shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-adm-border bg-adm-surface-2/50">
            <div>
              <DialogTitle className="text-base font-bold text-adm-text">
                {editingItem ? 'Edit Tool' : 'Add Tech Stack Tool'}
              </DialogTitle>
              <DialogDescription className="text-xs text-adm-muted mt-0.5">
                {editingItem
                  ? 'Update name, category, logo, or visibility right here.'
                  : 'Add a tool or create a new category — appears live immediately.'}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveModal} className="p-5 space-y-5">
            {/* Live Homepage Badge Preview */}
            <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-adm-subtle">
                  Live Homepage Preview
                </span>
                <span
                  className="font-medium truncate max-w-[60%]"
                  style={{ color: activeModalMeta.color }}
                >
                  {modalCategory || 'Category'}
                </span>
              </div>
              <div className="rounded-lg border border-adm-border bg-adm-surface px-3.5 py-2.5 flex items-center gap-3">
                {hasSafeIconUrl(modalIconUrl) ? (
                  <Image
                    src={modalIconUrl.trim()}
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    className="w-5 h-5 object-contain shrink-0"
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeModalMeta.color }}
                  />
                )}
                <span className="text-sm font-medium text-adm-text truncate">
                  {modalName.trim() || 'Tool Name'}
                </span>
              </div>
            </div>

            {/* Tool Name */}
            <div className="space-y-1.5">
              <label htmlFor="quick-tech-name" className="adm-label">
                Tool Name <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="quick-tech-name"
                type="text"
                value={modalName}
                onChange={(e) => setModalName(e.target.value)}
                placeholder="e.g. Vapi.ai, ElevenLabs, n8n, HubSpot"
                className="adm-input"
                autoFocus
              />
            </div>

            {/* Category Quick-Pick Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="adm-label">
                  Category <span className="text-adm-danger-text">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setModalCustomCat((prev) => !prev)
                    if (!modalCustomCat) setModalCategory('')
                    else setModalCategory(PRESET_CATEGORIES[0])
                  }}
                  className="text-xs font-medium text-adm-accent hover:underline"
                >
                  {modalCustomCat ? 'Choose preset category' : '+ New custom category'}
                </button>
              </div>

              {modalCustomCat ? (
                <input
                  type="text"
                  value={modalCategory}
                  onChange={(e) => setModalCategory(e.target.value)}
                  placeholder="Type a new category name..."
                  className="adm-input"
                />
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {modalCategoryChoices.map((cat) => {
                    const meta = getCategoryMeta(cat)
                    const selected = modalCategory === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setModalCategory(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                          selected
                            ? 'border-adm-accent bg-adm-accent-soft text-adm-text ring-1 ring-adm-accent/30'
                            : 'border-adm-border bg-adm-surface-2/50 text-adm-muted hover:text-adm-text'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>{cat}</span>
                        {selected && <Check className="w-3 h-3 text-adm-accent" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Status Pills */}
            <div className="space-y-1.5">
              <span className="adm-label">Visibility</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'published', label: 'Published' },
                    { id: 'draft', label: 'Draft' },
                    { id: 'archived', label: 'Archived' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setModalStatus(st.id)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition-all ${
                      modalStatus === st.id
                        ? 'border-adm-accent bg-adm-accent-soft text-adm-accent'
                        : 'border-adm-border bg-adm-surface-2/50 text-adm-muted hover:text-adm-text'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Logo Upload */}
            <div className="pt-2 border-t border-adm-border">
              <AdminImageUpload
                label="Tool Logo / Icon (Optional)"
                hint="Upload a crisp PNG/WebP logo or paste an icon URL."
                folder="icons"
                prefix="icon"
                aspect="square"
                allowManualUrl
                value={modalIconUrl}
                onChange={setModalIconUrl}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-adm-border">
              {editingItem ? (
                <Link
                  href={`/admin/tech-stack/${editingItem.id}`}
                  className="text-xs text-adm-subtle hover:text-adm-accent transition-colors"
                >
                  Open full page editor →
                </Link>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSavingModal}>
                  {isSavingModal ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Saving...
                    </>
                  ) : editingItem ? (
                    'Save Changes'
                  ) : (
                    'Add Tool'
                  )}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete tech stack item?"
        description={`This will permanently remove "${deleteTarget?.name || 'this tool'}" from your tech stack.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
