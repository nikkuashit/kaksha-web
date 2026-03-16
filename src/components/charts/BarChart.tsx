/**
 * BarChart Component
 * Horizontal or vertical bar chart for subject comparison using visx with tooltip
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { Bar } from '@visx/shape'
import { scaleLinear, scaleBand, scaleOrdinal } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows, GridColumns } from '@visx/grid'
import { Text } from '@visx/text'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

export interface BarChartData {
  label: string
  value: number
  color?: string
}

interface BarChartProps {
  data: BarChartData[]
  width: number
  height: number
  horizontal?: boolean
  showValues?: boolean
  showGrid?: boolean
  showLegend?: boolean
  showTooltip?: boolean
  maxValue?: number
  barRadius?: number
  colorByValue?: boolean
}

interface TooltipData {
  label: string
  value: number
  color: string
  percent?: number
}

const defaultColors = [
  '#10b981', // emerald-500
  '#3b82f6', // blue-500
  '#f59e0b', // amber-500
  '#8b5cf6', // violet-500
  '#ef4444', // red-500
  '#06b6d4', // cyan-500
]

const getValueColor = (value: number, maxValue: number) => {
  const percent = (value / maxValue) * 100
  if (percent >= 90) {return '#10b981'} // emerald-500
  if (percent >= 80) {return '#3b82f6'} // blue-500
  if (percent >= 70) {return '#f59e0b'} // amber-500
  if (percent >= 60) {return '#f97316'} // orange-500
  return '#ef4444' // red-500
}

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '8px 12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

export function BarChart({
  data,
  width,
  height,
  horizontal = false,
  showValues = true,
  showGrid = true,
  showLegend = false,
  showTooltip: enableTooltip = true,
  maxValue: maxValueProp,
  barRadius = 4,
  colorByValue = false,
}: BarChartProps) {
  const legendHeight = showLegend ? 60 : 0
  const margin = { top: 20, right: 30, bottom: horizontal ? 40 : 60, left: horizontal ? 100 : 50 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom - legendHeight

  const {
    showTooltip,
    hideTooltip,
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
  } = useTooltip<TooltipData>()

  const maxValue = useMemo(
    () => maxValueProp || Math.max(...data.map((d) => d.value)) * 1.1,
    [data, maxValueProp]
  )

  const colorScale = useMemo(
    () =>
      scaleOrdinal({
        domain: data.map((d) => d.label),
        range: data.map((d, i) => d.color || defaultColors[i % defaultColors.length]),
      }),
    [data]
  )

  const xScale = useMemo(() => {
    if (horizontal) {
      return scaleLinear({
        domain: [0, maxValue],
        range: [0, innerWidth],
        nice: true,
      })
    }
    return scaleBand({
      domain: data.map((d) => d.label),
      range: [0, innerWidth],
      padding: 0.3,
    })
  }, [data, horizontal, innerWidth, maxValue])

  const yScale = useMemo(() => {
    if (horizontal) {
      return scaleBand({
        domain: data.map((d) => d.label),
        range: [0, innerHeight],
        padding: 0.3,
      })
    }
    return scaleLinear({
      domain: [0, maxValue],
      range: [innerHeight, 0],
      nice: true,
    })
  }, [data, horizontal, innerHeight, maxValue])

  const handleMouseOver = useCallback(
    (event: React.MouseEvent, d: BarChartData, color: string) => {
      if (!enableTooltip) {return}
      const coords = localPoint(event)
      showTooltip({
        tooltipData: {
          label: d.label,
          value: d.value,
          color,
          percent: maxValueProp ? Math.round((d.value / maxValueProp) * 100) : undefined,
        },
        tooltipLeft: (coords?.x ?? 0) + margin.left,
        tooltipTop: (coords?.y ?? 0) + margin.top,
      })
    },
    [enableTooltip, showTooltip, margin, maxValueProp]
  )

  if (width < 10 || height < 10) {return null}

  return (
    <div className="relative">
      <svg width={width} height={height - legendHeight}>
        <Group left={margin.left} top={margin.top}>
          {/* Grid */}
          {showGrid && (
            horizontal ? (
              <GridColumns
                scale={xScale as ReturnType<typeof scaleLinear<number>>}
                height={innerHeight}
                stroke="#e5e7eb"
                strokeDasharray="3,3"
                numTicks={5}
              />
            ) : (
              <GridRows
                scale={yScale as ReturnType<typeof scaleLinear<number>>}
                width={innerWidth}
                stroke="#e5e7eb"
                strokeDasharray="3,3"
                numTicks={5}
              />
            )
          )}

          {/* Bars */}
          {data.map((d, i) => {
            const barColor = colorByValue
              ? getValueColor(d.value, maxValue)
              : d.color || colorScale(d.label)

            if (horizontal) {
              const barHeight = (yScale as ReturnType<typeof scaleBand<string>>).bandwidth()
              const barWidth = (xScale as ReturnType<typeof scaleLinear<number>>)(d.value)
              const barY = (yScale as ReturnType<typeof scaleBand<string>>)(d.label) || 0

              return (
                <g key={`bar-${i}`}>
                  <Bar
                    x={0}
                    y={barY}
                    width={barWidth}
                    height={barHeight}
                    fill={barColor}
                    rx={barRadius}
                    className="transition-all duration-200 hover:opacity-80 cursor-pointer"
                    onMouseOver={(e) => handleMouseOver(e, d, barColor)}
                    onMouseOut={hideTooltip}
                  />
                  {showValues && (
                    <Text
                      x={barWidth + 8}
                      y={barY + barHeight / 2}
                      verticalAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill="#374151"
                    >
                      {d.value}
                    </Text>
                  )}
                </g>
              )
            } 
              const barWidth = (xScale as ReturnType<typeof scaleBand<string>>).bandwidth()
              const barHeight = innerHeight - ((yScale as ReturnType<typeof scaleLinear<number>>)(d.value) || 0)
              const barX = (xScale as ReturnType<typeof scaleBand<string>>)(d.label) || 0
              const barY = (yScale as ReturnType<typeof scaleLinear<number>>)(d.value) || 0

              return (
                <g key={`bar-${i}`}>
                  <Bar
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={barHeight}
                    fill={barColor}
                    rx={barRadius}
                    className="transition-all duration-200 hover:opacity-80 cursor-pointer"
                    onMouseOver={(e) => handleMouseOver(e, d, barColor)}
                    onMouseOut={hideTooltip}
                  />
                  {showValues && (
                    <Text
                      x={barX + barWidth / 2}
                      y={barY - 8}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill="#374151"
                    >
                      {d.value}
                    </Text>
                  )}
                </g>
              )
            
          })}

          {/* Axes */}
          {horizontal ? (
            <>
              <AxisLeft
                scale={yScale as ReturnType<typeof scaleBand<string>>}
                stroke="#e5e7eb"
                tickStroke="#e5e7eb"
                tickLabelProps={() => ({
                  fill: '#6b7280',
                  fontSize: 11,
                  textAnchor: 'end',
                  dy: '0.33em',
                  dx: -4,
                })}
                hideAxisLine
                hideTicks
              />
              <AxisBottom
                top={innerHeight}
                scale={xScale as ReturnType<typeof scaleLinear<number>>}
                stroke="#e5e7eb"
                tickStroke="#e5e7eb"
                tickLabelProps={() => ({
                  fill: '#6b7280',
                  fontSize: 11,
                  textAnchor: 'middle',
                })}
                numTicks={5}
              />
            </>
          ) : (
            <>
              <AxisLeft
                scale={yScale as ReturnType<typeof scaleLinear<number>>}
                stroke="#e5e7eb"
                tickStroke="#e5e7eb"
                tickLabelProps={() => ({
                  fill: '#6b7280',
                  fontSize: 11,
                  textAnchor: 'end',
                  dy: '0.33em',
                  dx: -4,
                })}
                numTicks={5}
                hideAxisLine
                hideTicks
              />
              <AxisBottom
                top={innerHeight}
                scale={xScale as ReturnType<typeof scaleBand<string>>}
                stroke="#e5e7eb"
                tickStroke="#e5e7eb"
                tickLabelProps={() => ({
                  fill: '#6b7280',
                  fontSize: 10,
                  textAnchor: 'middle',
                  angle: -45,
                  dy: 5,
                  dx: -10,
                })}
              />
            </>
          )}
        </Group>
      </svg>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-2 px-2">
          {data.map((d) => {
            const color = colorByValue
              ? getValueColor(d.value, maxValue)
              : d.color || colorScale(d.label)
            return (
              <div key={d.label} className="flex items-center gap-1.5 text-xs">
                <div
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="text-muted-foreground">{d.label}</span>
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
            <div className="font-bold text-gray-900">
              {tooltipData.value}
              {tooltipData.percent !== undefined && (
                <span className="text-gray-500 font-normal ml-1">({tooltipData.percent}%)</span>
              )}
            </div>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
