'use client'

import '@xyflow/react/dist/style.css'

import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import { AlertTriangleIcon, CircleAlertIcon, CircleCheckIcon, FlagIcon, GitBranchIcon, LayoutPanelTopIcon, ListChecksIcon, PlayIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { useMemo, useRef } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { layoutLayers, validateFlow, type FlowKind } from '@/lib/flow/graph'
import { cn } from '@/lib/utils'

export type FlowNodeData = { label: string; kind: FlowKind }
export type FlowNode = Node<FlowNodeData, 'flow'>

const KIND_ICON = { start: PlayIcon, task: ListChecksIcon, decision: GitBranchIcon, end: FlagIcon } as const
const KINDS: FlowKind[] = ['start', 'task', 'decision', 'end']

function FlowNodeView({ data, selected }: NodeProps<FlowNode>) {
  const Icon = KIND_ICON[data.kind]
  return (
    <div className="flow-node" data-kind={data.kind} data-selected={selected || undefined}>
      {data.kind !== 'start' ? <Handle type="target" position={Position.Top} /> : null}
      <Icon className="flow-node__icon" aria-hidden="true" />
      <span className="flow-node__label" title={data.label}>
        {data.label}
      </span>
      {data.kind !== 'end' ? <Handle type="source" position={Position.Bottom} /> : null}
    </div>
  )
}

const nodeTypes = { flow: FlowNodeView }
const edgeDefaults = { type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } } as const

/** 外部提供的初始流程；坐标缺省时自动分层布局 */
export type FlowDefinition = { nodes: { id: string; kind: FlowKind; label: string; x?: number; y?: number }[]; edges: { source: string; target: string }[] }

function toNodes(definition: FlowDefinition): FlowNode[] {
  const auto = layoutLayers(definition.nodes, definition.edges)
  return definition.nodes.map((node) => ({
    id: node.id,
    type: 'flow',
    position: { x: node.x ?? auto[node.id]?.x ?? 0, y: node.y ?? auto[node.id]?.y ?? 0 },
    data: { label: node.label, kind: node.kind },
  }))
}

function toEdges(definition: FlowDefinition): Edge[] {
  return definition.edges.map((edge) => ({ id: `${edge.source}->${edge.target}`, source: edge.source, target: edge.target, ...edgeDefaults }))
}

function Editor({ initial }: { initial: FlowDefinition }) {
  const { t } = useI18n()
  const { fitView } = useReactFlow()
  const counter = useRef(initial.nodes.length)
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(toNodes(initial))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toEdges(initial))

  const graph = useMemo(() => nodes.map((node) => ({ id: node.id, kind: node.data.kind })), [nodes])
  const issues = useMemo(() => validateFlow(graph, edges), [graph, edges])
  const selected = nodes.filter((node) => node.selected)
  const current = selected.length === 1 ? selected[0] : undefined

  const connect = (connection: Connection) => setEdges((list) => addEdge({ ...connection, ...edgeDefaults }, list))

  const addNode = (kind: FlowKind) => {
    counter.current += 1
    const id = `n${counter.current}`
    const bottom = nodes.reduce((max, node) => Math.max(max, node.position.y), -80)
    const anchor = current?.position.x ?? nodes[0]?.position.x ?? 0
    setNodes((list) => [
      ...list.map((node) => ({ ...node, selected: false })),
      { id, type: 'flow', position: { x: anchor, y: bottom + 140 }, data: { label: t(`editors.flow.defaultLabel.${kind}`), kind }, selected: true },
    ])
  }

  const updateCurrent = (patch: Partial<FlowNodeData>) =>
    current && setNodes((list) => list.map((node) => (node.id === current.id ? { ...node, data: { ...node.data, ...patch } } : node)))

  const removeSelected = () => {
    const ids = new Set(selected.map((node) => node.id))
    if (!ids.size) return
    setNodes((list) => list.filter((node) => !ids.has(node.id)))
    setEdges((list) => list.filter((edge) => !ids.has(edge.source) && !ids.has(edge.target)))
  }

  const autoLayout = () => {
    const positions = layoutLayers(graph, edges)
    setNodes((list) => list.map((node) => ({ ...node, position: positions[node.id] ?? node.position })))
    requestAnimationFrame(() => fitView({ duration: 300, padding: 0.2 }))
  }

  const focusIssue = (nodeIds: string[]) => setNodes((list) => list.map((node) => ({ ...node, selected: nodeIds.includes(node.id) })))

  const outgoing = current ? edges.filter((edge) => edge.source === current.id) : []
  const targets = current ? nodes.filter((node) => node.id !== current.id && node.data.kind !== 'start' && !outgoing.some((edge) => edge.target === node.id)) : []
  const labelOf = (id: string) => nodes.find((node) => node.id === id)?.data.label ?? id

  const aria = {
    'node.a11yDescription.default': t('editors.flow.aria.node'),
    'node.a11yDescription.keyboardDisabled': t('editors.flow.aria.node'),
    'controls.ariaLabel': t('editors.flow.aria.controls'),
    'controls.zoomIn.ariaLabel': t('editors.flow.aria.zoomIn'),
    'controls.zoomOut.ariaLabel': t('editors.flow.aria.zoomOut'),
    'controls.fitView.ariaLabel': t('editors.flow.aria.fit'),
    'controls.interactive.ariaLabel': t('editors.flow.aria.lock'),
    'minimap.ariaLabel': t('editors.flow.aria.minimap'),
  }

  return (
    <div className="flow-editor">
      <div className="flow-editor__main">
        <div className="flow-editor__toolbar" role="toolbar" aria-label={t('editors.flow.toolbar')}>
            <Button type="button" variant="outline" size="sm" onClick={() => addNode('task')}>
              <PlusIcon data-icon="inline-start" />
              {t('editors.flow.kind.task')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => addNode('decision')}>
              <PlusIcon data-icon="inline-start" />
              {t('editors.flow.kind.decision')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => addNode('end')}>
              <PlusIcon data-icon="inline-start" />
              {t('editors.flow.kind.end')}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={autoLayout}>
              <LayoutPanelTopIcon data-icon="inline-start" />
              {t('editors.flow.autoLayout')}
            </Button>
        </div>
      <div className="flow-editor__canvas" role="group" aria-label={t('editors.flow.label')}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={connect}
          defaultEdgeOptions={edgeDefaults}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.3}
          maxZoom={1.6}
          // 滚轮不劫持页面滚动：按住 Ctrl / ⌘ 再滚轮才缩放，触屏双指捏合缩放
          zoomOnScroll={false}
          preventScrolling={false}
          deleteKeyCode={['Delete', 'Backspace']}
          proOptions={{ hideAttribution: true }}
          ariaLabelConfig={aria}
        >
          <Background gap={20} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable className="flow-editor__minimap" style={{ width: 120, height: 80 }} />
        </ReactFlow>
      </div>
      </div>

      <aside className="flow-editor__side" aria-label={t('editors.flow.sideLabel')}>
        <section className="flow-side__section">
          <h3 className="flow-side__title">{t('editors.flow.properties')}</h3>
          {current ? (
            <div className="flow-side__form">
              <div className="flow-side__field">
                <Label htmlFor="flow-node-name">{t('editors.flow.name')}</Label>
                <Input id="flow-node-name" value={current.data.label} maxLength={20} onChange={(event) => updateCurrent({ label: event.target.value })} />
              </div>
              <div className="flow-side__field">
                <Label htmlFor="flow-node-kind">{t('editors.flow.type')}</Label>
                <Select value={current.data.kind} onValueChange={(kind) => kind && updateCurrent({ kind: kind as FlowKind })} items={KINDS.map((kind) => ({ value: kind, label: t(`editors.flow.kind.${kind}`) }))}>
                  <SelectTrigger id="flow-node-kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {KINDS.map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {t(`editors.flow.kind.${kind}`)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {/* 连线只能靠鼠标拖拽是无障碍缺口，这里提供键盘与读屏器可用的等价操作 */}
              <div className="flow-side__field">
                <Label htmlFor="flow-connect">{t('editors.flow.connectTo')}</Label>
                <Select
                  value=""
                  onValueChange={(target) => target && current && setEdges((list) => addEdge({ source: current.id, target, sourceHandle: null, targetHandle: null, ...edgeDefaults }, list))}
                  items={targets.map((node) => ({ value: node.id, label: node.data.label }))}
                  disabled={current.data.kind === 'end' || !targets.length}
                >
                  <SelectTrigger id="flow-connect" className="w-full">
                    <SelectValue placeholder={t('editors.flow.pickTarget')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {targets.map((node) => (
                        <SelectItem key={node.id} value={node.id}>
                          {node.data.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              {outgoing.length ? (
                <ul className="flow-side__edges" aria-label={t('editors.flow.outgoing')}>
                  {outgoing.map((edge) => (
                    <li key={edge.id} className="flow-side__edge">
                      <span className="flow-side__edge-name" title={labelOf(edge.target)}>
                        {labelOf(edge.target)}
                      </span>
                      <Button type="button" variant="ghost" size="icon-xs" aria-label={t('editors.flow.removeEdge', { name: labelOf(edge.target) })} onClick={() => setEdges((list) => list.filter((item) => item.id !== edge.id))}>
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Button type="button" variant="outline" size="sm" onClick={removeSelected}>
                <Trash2Icon data-icon="inline-start" />
                {t('editors.flow.deleteNode')}
              </Button>
            </div>
          ) : (
            <p className="flow-side__empty">{selected.length > 1 ? t('editors.flow.multi', { count: selected.length }) : t('editors.flow.pick')}</p>
          )}
        </section>

        <section className="flow-side__section">
          <h3 className="flow-side__title">{t('editors.flow.check')}</h3>
          {issues.length ? (
            <ul className="flow-side__issues">
              {issues.map((issue) => {
                const Icon = issue.severity === 'error' ? CircleAlertIcon : AlertTriangleIcon
                const body = (
                  <>
                    <Icon aria-hidden="true" className={cn('flow-side__issue-icon', issue.severity === 'error' ? 'text-destructive' : 'text-warning')} />
                    <span className="text-wrap-allowed">
                      <span className="sr-only">{t(`editors.flow.severity.${issue.severity}`)}：</span>
                      {t(`editors.flow.issues.${issue.code}`)}
                    </span>
                  </>
                )
                return (
                  <li key={issue.code}>
                    {issue.nodeIds.length ? (
                      <button type="button" className="flow-side__issue" onClick={() => focusIssue(issue.nodeIds)}>
                        {body}
                      </button>
                    ) : (
                      <div className="flow-side__issue">{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="flow-side__ok" role="status">
              <CircleCheckIcon aria-hidden="true" />
              {t('editors.flow.valid')}
            </p>
          )}
        </section>
      </aside>
    </div>
  )
}

/**
 * 流程图编辑器（React Flow）：拖拽节点、拖线连接、Delete 删除、自动分层布局、实时流程校验。
 * 键盘 / 读屏器：Tab 聚焦节点，方向键移动，右侧面板可重命名、改类型、增删连线；校验问题可点击定位。
 * 保存前请在服务端用同一个 validateFlow 再校验一次。
 */
export function FlowEditor({ initial }: { initial: FlowDefinition }) {
  return (
    <ReactFlowProvider>
      <Editor initial={initial} />
    </ReactFlowProvider>
  )
}
