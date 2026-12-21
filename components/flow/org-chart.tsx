'use client'

import '@xyflow/react/dist/style.css'

import { Handle, Position, ReactFlow, ReactFlowProvider, type Edge, type Node, type NodeProps } from '@xyflow/react'
import { useMemo } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getInitials } from '@/lib/format'
import { layoutLayers } from '@/lib/flow/graph'

export type OrgPerson = { id: string; name: string; title: string; parentId?: string }

type PersonData = { name: string; title: string }
type PersonNode = Node<PersonData, 'person'>

function PersonView({ data }: NodeProps<PersonNode>) {
  return (
    <div className="org-node">
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Avatar size="sm">
        <AvatarFallback>{getInitials(data.name)}</AvatarFallback>
      </Avatar>
      <div className="org-node__text">
        <span className="org-node__name" title={data.name}>
          {data.name}
        </span>
        <span className="org-node__title" title={data.title}>
          {data.title}
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </div>
  )
}

const nodeTypes = { person: PersonView }

/**
 * 组织架构图：只读，按层级自动布局。
 * 不拦截页面滚动（滚轮仍然滚动页面）；拖动画布可平移，Ctrl / ⌘ + 滚轮或触屏捏合缩放。
 */
export function OrgChart({ people }: { people: OrgPerson[] }) {
  const { t } = useI18n()

  const { nodes, edges } = useMemo(() => {
    const links = people.flatMap((person) => (person.parentId ? [{ source: person.parentId, target: person.id }] : []))
    const positions = layoutLayers(people, links, { nodeWidth: 188, nodeHeight: 60, gapX: 32, gapY: 56 })
    const nodes: PersonNode[] = people.map((person) => ({
      id: person.id,
      type: 'person',
      position: positions[person.id] ?? { x: 0, y: 0 },
      data: { name: person.name, title: person.title },
      draggable: false,
      selectable: false,
    }))
    const edges: Edge[] = links.map((link) => ({ id: `${link.source}->${link.target}`, ...link, type: 'smoothstep' }))
    return { nodes, edges }
  }, [people])

  return (
    <div className="org-chart" role="group" aria-label={t('editors.org.label', { count: people.length })}>
      {/* 图形本身对读屏器不可读，提供等价的文字层级 */}
      <ul className="sr-only">
        {people.map((person) => (
          <li key={person.id}>
            {person.name}，{person.title}
            {person.parentId ? t('editors.org.reportsTo', { name: people.find((item) => item.id === person.parentId)?.name ?? '' }) : ''}
          </li>
        ))}
      </ul>
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.3}
          maxZoom={1.4}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
        />
      </ReactFlowProvider>
    </div>
  )
}
