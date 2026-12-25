'use client'

import dynamic from 'next/dynamic'

import { Skeleton } from '@/components/ui/skeleton'

/**
 * 富文本编辑器（Tiptap + ProseMirror）体积较大：按需加载，不进入首屏 bundle。
 * 只能在客户端渲染，所以放在 'use client' 文件里用 ssr: false。
 */
const loading = () => <Skeleton className="h-64 w-full rounded-lg" />

export const RichTextEditor = dynamic(() => import('./rich-text-editor').then((mod) => mod.RichTextEditor), { ssr: false, loading })
export const RichTextView = dynamic(() => import('./rich-text-editor').then((mod) => mod.RichTextView), { ssr: false, loading: () => <Skeleton className="h-24 w-full rounded-lg" /> })

/** Markdown：react-markdown 解析器同样按需加载 */
export const MarkdownEditor = dynamic(() => import('./markdown-editor').then((mod) => mod.MarkdownEditor), { ssr: false, loading })
export const MarkdownView = dynamic(() => import('./markdown-editor').then((mod) => mod.MarkdownView), { ssr: false, loading: () => <Skeleton className="h-24 w-full rounded-lg" /> })

export type { RichTextValue } from './rich-text-editor'
