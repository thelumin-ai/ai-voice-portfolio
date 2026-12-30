'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export function BlogMarkdownPreview({
  content,
  emptyMessage,
}: {
  content: string
  emptyMessage: string
}) {
  if (!content.trim()) {
    return <p className="text-adm-muted italic">{emptyMessage}</p>
  }
  return <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
}
