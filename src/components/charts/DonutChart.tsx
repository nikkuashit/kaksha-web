/**
 * DonutChart Component
 * Displays subject contribution as a donut/pie chart using visx with tooltip
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { Pie } from '@visx/shape'
import { scaleOrdinal } from '@visx/scale'
import { Text } from '@visx/text'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

export interface DonutChartData {
  label: string
  value: number
  color?: string
}

interface DonutChartProps {
  data: DonutChartData[]
  width: number
  height: number
  innerRadius?: number
  showLabels?: boolean
  showLegend?: boolean
  showTooltip?: boolean
  legendPosition?: 'right' | 'bottom'
  centerLabel?: string
  centerValue?: string | number
  /** Formats a slice's raw value in the tooltip (e.g. as currency). Defaults to the number as is. */
  formatValue?: (value: number) => string
}

interface TooltipData {
  label: string
  value: number
  color: string
  percent: number
}

const defaultColors = [
  '#10b981', // emerald-500
  '#3b82f6', // blue-500
  '#f59e0b', // amber-500
  '#8b5cf6', // violet-500
  '#ef4444', // red-500
  '#06b6d4', // cyan-500
  '#ec4899', // pink-500
  '#84cc16', // lime-500
  '#f97316', // orange-500
  '#6366f1', // indigo-500
]

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '8px 12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

export function DonutChart({
  data,
  width,
  height,
  innerRadius: innerRadiusProp,
  showLabels = false,
  showLegend = true,
  showTooltip: enableTooltip = true,
  legendPosition = 'bottom',
  centerLabel,
  centerValue,
  formatValue,
}: DonutChartProps) {
  // Calculate chart dimensions based on legend position
  const legendHeight = showLegend && legendPosition === 'bottom' ? 80 : 0
  const legendWidth = showLegend && legendPosition === 'right' ? 140 : 0

  const margin = { top: 10, right: 10, bottom: 10, left: 10 }
  const chartWidth = width - margin.left - margin.right - legendWidth
  const chartHeight = height - margin.top - margin.bottom - legendHeight
  const radius = Math.min(chartWidth, chartHeight) / 2
  const innerRadius = innerRadiusProp ?? radius * 0.55
  const centerX = margin.left + chartWidth / 2
  const centerY = margin.top + chartHeight / 2

  const {
    showTooltip,
    hideTooltip,
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
  } = useTooltip<TooltipData>()

  const total = useMemo(() => data.reduce((sum, d) => sum + d.value, 0), [data])

  const colorScale = useMemo(
    () =>
      scaleOrdinal({
        domain: data.map((d) => d.label),
        range: data.map((d, i) => d.color || defaultColors[i % defaultColors.length]),
      }),
    [data]
  )

  const getArcLabel = (d: DonutChartData) => {
    const percent = ((d.value / total) * 100).toFixed(1)
    return `${percent}%`
  }

  const handleMouseOver = useCallback(
    (event: React.MouseEvent, d: DonutChartData, color: string) => {
      if (!enableTooltip) {return}
      const coords = localPoint(event)
      showTooltip({
        tooltipData: {
          label: d.label,
          value: d.value,
          color,
          percent: Math.round((d.value / total) * 100),
        },
        tooltipLeft: coords?.x ?? 0,
        tooltipTop: coords?.y ?? 0,
      })
    },
    [enableTooltip, showTooltip, total]
  )

  if (width < 10 || height < 10) {return null}

  return (
    <div className="relative">
      <div className={`flex ${legendPosition === 'right' ? 'flex-row' : 'flex-col'} items-center`}>
        <svg width={chartWidth + margin.left + margin.right} height={chartHeight + margin.top + margin.bottom}>
          <Group top={centerY} left={centerX}>
            <Pie
              data={data}
              pieValue={(d) => d.value}
              outerRadius={radius}
              innerRadius={innerRadius}
              cornerRadius={3}
              padAngle={0.02}
            >
              {(pie) =>
                pie.arcs.map((arc, index) => {
                  const [centroidX, centroidY] = pie.path.centroid(arc)
                  const hasSpaceForLabel = arc.endAngle - arc.startAngle >= 0.4
                  const arcPath = pie.path(arc) || ''
                  const arcFill = colorScale(arc.data.label)

                  return (
                    <g key={`arc-${index}`}>
                      <path
                        d={arcPath}
                        fill={arcFill}
                        stroke="#fff"
                        strokeWidth={2}
                        className="transition-all duration-200 hover:opacity-80 cursor-pointer"
                        onMouseOver={(e) => handleMouseOver(e, arc.data, arcFill)}
                        onMouseOut={hideTooltip}
                      />
                      {showLabels && hasSpaceForLabel && (
                        <Text
                          x={centroidX}
                          y={centroidY}
                          dy=".33em"
                          fontSize={10}
                          fontWeight={600}
                          textAnchor="middle"
                          fill="#fff"
                        >
                          {getArcLabel(arc.data)}
                        </Text>
                      )}
                    </g>
                  )
                })
              }
            </Pie>
            {/* Center content */}
            {(centerLabel || centerValue) && (
              <>
                {centerValue && (
                  <Text
                    textAnchor="middle"
                    verticalAnchor="middle"
                    y={centerLabel ? -8 : 0}
                    fontSize={Math.min(20, radius * 0.35)}
                    fontWeight={700}
                    fill="#1f2937"
                  >
                    {centerValue}
                  </Text>
                )}
                {centerLabel && (
                  <Text
                    textAnchor="middle"
                    verticalAnchor="middle"
                    y={centerValue ? 12 : 0}
                    fontSize={11}
                    fill="#6b7280"
                  >
                    {centerLabel}
                  </Text>
                )}
              </>
            )}
          </Group>
        </svg>

        {/* Legend - Right Position */}
        {showLegend && legendPosition === 'right' && (
          <div className="flex flex-col gap-1.5 pl-4" style={{ width: legendWidth }}>
            {data.map((d, i) => {
              const percent = ((d.value / total) * 100).toFixed(0)
              return (
                <div key={d.label} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: d.color || defaultColors[i % defaultColors.length] }}
                  />
                  <span className="text-muted-foreground truncate flex-1" title={d.label}>
                    {d.label.length > 10 ? `${d.label.substring(0, 10)}...` : d.label}
                  </span>
                  <span className="font-medium text-foreground text-[10px]">{percent}%</span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Legend - Bottom Position */}
      {showLegend && legendPosition === 'bottom' && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-3 px-2">
          {data.map((d, i) => {
            const percent = ((d.value / total) * 100).toFixed(0)
            return (
              <div key={d.label} className="flex items-center gap-1.5 text-xs">
                <div
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: d.color || defaultColors[i % defaultColors.length] }}
                />
                <span className="text-muted-foreground" title={d.label}>
                  {d.label.length > 8 ? `${d.label.substring(0, 8)}..` : d.label}
                </span>
                <span className="font-semibold text-foreground">{percent}%</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Tooltip */}
      {enableTooltip && tooltipOpen && tooltipData && (
        <TooltipWithBounds
          top={tooltipTop}
          left={tooltipLeft}
          style={tooltipStyles}
        >
          <div className="text-xs">
            <div className="flex items-center gap-2 mb-1">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: tooltipData.color }}
              />
              <span className="font-semibold text-gray-900">{tooltipData.label}</span>
            </div>
            <div className="text-gray-600">Value: {formatValue ? formatValue(tooltipData.value) : tooltipData.value}</div>
            <div className="font-bold text-gray-900">{tooltipData.percent}%</div>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
