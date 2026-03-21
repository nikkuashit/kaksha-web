/**
 * OrgChartView - Organization hierarchy view component
 */

import { useState } from 'react'
import { ChevronDown, ChevronRight, Network } from 'lucide-react'
import type { OrgChartNode } from '../../../types/hr.types'

interface OrgChartViewProps {
  orgChart: OrgChartNode[]
}

export function OrgChartView({ orgChart }: OrgChartViewProps) {
  if (orgChart.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-border p-6">
        <h3 className="text-lg font-medium mb-4">Organization Chart</h3>
        <div className="text-center py-8">
          <Network className="w-12 h-12 mx-auto text-muted-foreground/50" />
          <p className="mt-2 text-muted-foreground">No organization structure defined</p>
          <p className="text-sm text-muted-foreground">Add employees and set up reporting relationships</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-border p-6">
      <h3 className="text-lg font-medium mb-4">Organization Chart</h3>
      <div className="space-y-2">
        {orgChart.map((node) => (
          <OrgChartNodeComponent key={node.id} node={node} level={0} />
        ))}
      </div>
    </div>
  )
}

interface OrgChartNodeComponentProps {
  node: OrgChartNode
  level: number
}

function OrgChartNodeComponent({ node, level }: OrgChartNodeComponentProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2)

  const hasSubordinates = node.subordinates && node.subordinates.length > 0

  return (
    <div className={level > 0 ? 'ml-6 border-l-2 border-border pl-4' : ''}>
      <div
        className={`flex items-center gap-2 p-3 rounded-lg ${
          node.is_department_head ? 'bg-blue-50' : 'bg-muted/30'
        } hover:bg-muted/50 transition-colors cursor-pointer`}
        onClick={() => hasSubordinates && setIsExpanded(!isExpanded)}
      >
        {hasSubordinates ? (
          isExpanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )
        ) : (
          <div className="w-4" />
        )}
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-medium text-primary">
            {node.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{node.name}</p>
          <p className="text-xs text-muted-foreground truncate">
            {node.designation || 'No designation'}
            {node.department && ` • ${node.department}`}
          </p>
        </div>
        {node.is_department_head && (
          <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded flex-shrink-0">
            Head
          </span>
        )}
        {hasSubordinates && (
          <span className="px-2 py-0.5 text-xs text-muted-foreground bg-muted rounded flex-shrink-0">
            {node.subordinates.length}
          </span>
        )}
      </div>
      {isExpanded && hasSubordinates && (
        <div className="mt-1 space-y-1">
          {node.subordinates.map((child) => (
            <OrgChartNodeComponent key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  )
}
