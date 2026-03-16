/**
 * RadarChart Component
 * Spider/radar chart for showing strengths across multiple dimensions using visx with tooltip
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { Line } from '@visx/shape'
import { Point } from '@visx/point'
import { Text } from '@visx/text'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

export interface RadarChartData {
  label: string
  value: number
  fullMark?: number
}

interface RadarChartProps {
  data: RadarChartData[]
  width: number
  height: number
  color?: string
  fillOpacity?: number
  levels?: number
  showLabels?: boolean
  showValues?: boolean
  showLegend?: boolean
  showTooltip?: boolean
}

interface TooltipData {
  label: string
  value: number
  fullMark: number
  percent: number
}

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '8px 12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

export function RadarChart({
  data,
  width,
  height,
  color = '#10b981',
  fillOpacity = 0.25,
  levels = 5,
  showLabels = true,
  showValues = false,
  showLegend = false,
  showTooltip: enableTooltip = true,
}: RadarChartProps) {
  const legendHeight = showLegend ? 40 : 0
  const margin = { top: 40, right: 40, bottom: 40, left: 40 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom - legendHeight
  const radius = Math.min(innerWidth, innerHeight) / 2
  const centerX = margin.left + innerWidth / 2
  const centerY = margin.top + innerHeight / 2

  const {
    showTooltip,
    hideTooltip,
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
  } = useTooltip<TooltipData>()

  const maxValue = useMemo(
    () => Math.max(...data.map((d) => d.fullMark || d.value)),
    [data]
  )

  const angleSlice = useMemo(() => (Math.PI * 2) / data.length, [data.length])

  const rScale = useMemo(
    () =>
      scaleLinear({
        domain: [0, maxValue],
        range: [0, radius],
      }),
    [maxValue, radius]
  )

  // Generate points for the data polygon
  const points = useMemo(
    () =>
      data.map((d, i) => {
        const angle = i * angleSlice - Math.PI / 2
        const r = rScale(d.value) || 0
        return new Point({
          x: r * Math.cos(angle),
          y: r * Math.sin(angle),
        })
      }),
    [data, angleSlice, rScale]
  )

  // Generate path for polygon
  const polygonPath = useMemo(() => {
    if (points.length === 0) {return ''}
    return (
      `${points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ') 
      } Z`
    )
  }, [points])

  // Generate grid circles
  const gridCircles = useMemo(
    () =>
      Array.from({ length: levels }, (_, i) => ({
        radius: (radius / levels) * (i + 1),
        value: Math.round((maxValue / levels) * (i + 1)),
      })),
    [levels, radius, maxValue]
  )

  const handleMouseOver = useCallback(
    (event: React.MouseEvent, d: RadarChartData) => {
      if (!enableTooltip) {return}
      const coords = localPoint(event)
      const fullMark = d.fullMark || maxValue
      showTooltip({
        tooltipData: {
          label: d.label,
          value: d.value,
          fullMark,
          percent: Math.round((d.value / fullMark) * 100),
        },
        tooltipLeft: (coords?.x ?? 0) + margin.left,
        tooltipTop: (coords?.y ?? 0) + margin.top,
      })
    },
    [enableTooltip, showTooltip, margin, maxValue]
  )

  if (width < 10 || height < 10) {return null}

  return (
    <div className="relative">
      <svg width={width} height={height - legendHeight}>
        <Group top={centerY} left={centerX}>
          {/* Grid circles */}
          {gridCircles.map((circle, i) => (
            <circle
              key={`grid-${i}`}
              cx={0}
              cy={0}
              r={circle.radius}
              fill="none"
              stroke="#e5e7eb"
              strokeWidth={1}
              strokeDasharray={i === levels - 1 ? 'none' : '3,3'}
            />
          ))}

          {/* Axis lines */}
          {data.map((_, i) => {
            const angle = i * angleSlice - Math.PI / 2
            const x = radius * Math.cos(angle)
            const y = radius * Math.sin(angle)
            return (
              <Line
                key={`axis-${i}`}
                from={{ x: 0, y: 0 }}
                to={{ x, y }}
                stroke="#e5e7eb"
                strokeWidth={1}
              />
            )
          })}

          {/* Data polygon - filled area */}
          <path
            d={polygonPath}
            fill={color}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={2}
            className="transition-all duration-300"
          />

          {/* Data points */}
          {points.map((point, i) => (
            <circle
              key={`point-${i}`}
              cx={point.x}
              cy={point.y}
              r={6}
              fill="#fff"
              stroke={color}
              strokeWidth={2}
              className="transition-all duration-200 cursor-pointer hover:r-8"
              onMouseOver={(e) => handleMouseOver(e, data[i])}
              onMouseOut={hideTooltip}
            />
          ))}

          {/* Labels */}
          {showLabels &&
            data.map((d, i) => {
              const angle = i * angleSlice - Math.PI / 2
              const labelRadius = radius + 20
              const x = labelRadius * Math.cos(angle)
              const y = labelRadius * Math.sin(angle)

              // Determine text anchor based on position
              let textAnchor: 'start' | 'middle' | 'end' = 'middle'
              if (Math.cos(angle) > 0.1) {textAnchor = 'start'}
              else if (Math.cos(angle) < -0.1) {textAnchor = 'end'}

              return (
                <Text
                  key={`label-${i}`}
                  x={x}
                  y={y}
                  textAnchor={textAnchor}
                  verticalAnchor="middle"
                  fontSize={11}
                  fill="#374151"
                  fontWeight={500}
                >
                  {d.label}
                </Text>
              )
            })}

          {/* Values on points */}
          {showValues &&
            data.map((d, i) => {
              const angle = i * angleSlice - Math.PI / 2
              const r = rScale(d.value) || 0
              const x = (r + 15) * Math.cos(angle)
              const y = (r + 15) * Math.sin(angle)

              return (
                <Text
                  key={`value-${i}`}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  fontSize={10}
                  fill={color}
                  fontWeight={600}
                >
                  {d.value}
                </Text>
              )
            })}
        </Group>
      </svg>

      {/* Legend */}
      {showLegend && (
        <div className="flex justify-center items-center gap-4 mt-2">
          <div className="flex items-center gap-2 text-xs">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
            <span className="text-muted-foreground">Performance Score</span>
          </div>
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
            <div className="font-semibold text-gray-900 mb-1">{tooltipData.label}</div>
            <div className="text-gray-600">
              Score: <span className="font-bold text-gray-900">{tooltipData.value}</span> / {tooltipData.fullMark}
            </div>
            <div className="font-bold" style={{ color }}>
              {tooltipData.percent}%
            </div>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
