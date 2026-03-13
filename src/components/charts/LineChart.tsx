/**
 * LineChart Component
 * Line chart for progress over time using visx with tooltip support
 */

import { useMemo, useCallback, useState } from 'react'
import { Group } from '@visx/group'
import { LinePath, AreaClosed } from '@visx/shape'
import { scaleLinear, scalePoint } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows } from '@visx/grid'
import { curveMonotoneX } from '@visx/curve'
import { LinearGradient } from '@visx/gradient'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

export interface LineChartDataPoint {
  label: string
  value: number
}

export interface LineChartSeries {
  name: string
  data: LineChartDataPoint[]
  color: string
}

interface LineChartProps {
  series: LineChartSeries[]
  width: number
  height: number
  showGrid?: boolean
  showArea?: boolean
  showDots?: boolean
  showLegend?: boolean
  showTooltip?: boolean
  yAxisLabel?: string
  minValue?: number
  maxValue?: number
}

interface TooltipData {
  seriesName: string
  label: string
  value: number
  color: string
}

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '8px 12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

export function LineChart({
  series,
  width,
  height,
  showGrid = true,
  showArea = true,
  showDots = true,
  showLegend = true,
  showTooltip: enableTooltip = true,
  yAxisLabel,
  minValue,
  maxValue: maxValueProp,
}: LineChartProps) {
  const margin = { top: 20, right: showLegend ? 120 : 30, bottom: 50, left: 50 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const {
    showTooltip,
    hideTooltip,
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
  } = useTooltip<TooltipData>()

  // Get all unique labels for x-axis
  const labels = useMemo(() => {
    const allLabels = new Set<string>()
    series.forEach((s) => s.data.forEach((d) => allLabels.add(d.label)))
    return Array.from(allLabels)
  }, [series])

  // Calculate min/max values
  const allValues = useMemo(
    () => series.flatMap((s) => s.data.map((d) => d.value)),
    [series]
  )

  const calculatedMinValue = useMemo(
    () => minValue ?? Math.min(...allValues) * 0.9,
    [allValues, minValue]
  )

  const calculatedMaxValue = useMemo(
    () => maxValueProp ?? Math.max(...allValues) * 1.1,
    [allValues, maxValueProp]
  )

  const xScale = useMemo(
    () =>
      scalePoint({
        domain: labels,
        range: [0, innerWidth],
        padding: 0.5,
      }),
    [labels, innerWidth]
  )

  const yScale = useMemo(
    () =>
      scaleLinear({
        domain: [calculatedMinValue, calculatedMaxValue],
        range: [innerHeight, 0],
        nice: true,
      }),
    [calculatedMinValue, calculatedMaxValue, innerHeight]
  )

  const getX = useCallback(
    (d: LineChartDataPoint) => xScale(d.label) ?? 0,
    [xScale]
  )

  const getY = useCallback(
    (d: LineChartDataPoint) => yScale(d.value) ?? 0,
    [yScale]
  )

  const handleMouseOver = useCallback(
    (event: React.MouseEvent, d: LineChartDataPoint, s: LineChartSeries) => {
      if (!enableTooltip) return
      const coords = localPoint(event)
      showTooltip({
        tooltipData: {
          seriesName: s.name,
          label: d.label,
          value: d.value,
          color: s.color,
        },
        tooltipLeft: (coords?.x ?? 0) + margin.left,
        tooltipTop: (coords?.y ?? 0) + margin.top,
      })
    },
    [enableTooltip, showTooltip, margin]
  )

  if (width < 10 || height < 10) return null

  return (
    <div className="relative">
      <svg width={width} height={height}>
        {/* Gradients for area fills */}
        {series.map((s, i) => (
          <LinearGradient
            key={`gradient-${i}`}
            id={`area-gradient-${i}`}
            from={s.color}
            to={s.color}
            fromOpacity={0.3}
            toOpacity={0}
          />
        ))}

        <Group left={margin.left} top={margin.top}>
          {/* Grid */}
          {showGrid && (
            <GridRows
              scale={yScale}
              width={innerWidth}
              stroke="#e5e7eb"
              strokeDasharray="3,3"
              numTicks={5}
            />
          )}

          {/* Areas */}
          {showArea &&
            series.map((s, i) => (
              <AreaClosed
                key={`area-${i}`}
                data={s.data}
                x={getX}
                y={getY}
                yScale={yScale}
                curve={curveMonotoneX}
                fill={`url(#area-gradient-${i})`}
              />
            ))}

          {/* Lines */}
          {series.map((s, i) => (
            <LinePath
              key={`line-${i}`}
              data={s.data}
              x={getX}
              y={getY}
              stroke={s.color}
              strokeWidth={2.5}
              curve={curveMonotoneX}
              className="transition-all duration-200"
            />
          ))}

          {/* Dots */}
          {showDots &&
            series.map((s, seriesIndex) =>
              s.data.map((d, pointIndex) => (
                <circle
                  key={`dot-${seriesIndex}-${pointIndex}`}
                  cx={getX(d)}
                  cy={getY(d)}
                  r={5}
                  fill="#fff"
                  stroke={s.color}
                  strokeWidth={2}
                  className="transition-all duration-200 cursor-pointer hover:r-8"
                  onMouseOver={(e) => handleMouseOver(e, d, s)}
                  onMouseOut={hideTooltip}
                />
              ))
            )}

          {/* Y Axis */}
          <AxisLeft
            scale={yScale}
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
            label={yAxisLabel}
            labelProps={{
              fill: '#6b7280',
              fontSize: 12,
              textAnchor: 'middle',
            }}
          />

          {/* X Axis */}
          <AxisBottom
            top={innerHeight}
            scale={xScale}
            stroke="#e5e7eb"
            tickStroke="#e5e7eb"
            tickLabelProps={() => ({
              fill: '#6b7280',
              fontSize: 11,
              textAnchor: 'middle',
            })}
          />
        </Group>
      </svg>

      {/* Legend */}
      {showLegend && series.length > 1 && (
        <div
          className="absolute top-1/2 -translate-y-1/2 flex flex-col gap-3"
          style={{ right: 10 }}
        >
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-2 text-xs">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-muted-foreground">{s.name}</span>
            </div>
          ))}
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
              <span className="font-semibold text-gray-900">{tooltipData.seriesName}</span>
            </div>
            <div className="text-gray-600">{tooltipData.label}</div>
            <div className="font-bold text-gray-900">{tooltipData.value}</div>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
