/**
 * AttendanceChart Component
 * Monthly attendance trend chart using visx
 */

import { useMemo } from 'react'
import { Bar } from '@visx/shape'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows } from '@visx/grid'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'
import { localPoint } from '@visx/event'
import type { MonthlyTrend } from '@/types/parentDashboard.types'

interface AttendanceChartProps {
  data: MonthlyTrend[]
  width?: number
  height?: number
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'rgba(0, 0, 0, 0.9)',
  color: 'white',
  padding: '8px 12px',
  borderRadius: '4px',
  fontSize: '12px',
}

export function AttendanceChart({
  data,
  width = 500,
  height = 300,
}: AttendanceChartProps) {
  const {
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
    showTooltip,
    hideTooltip,
  } = useTooltip<MonthlyTrend>()

  // Margins
  const margin = { top: 20, right: 20, bottom: 40, left: 50 }
  const xMax = width - margin.left - margin.right
  const yMax = height - margin.top - margin.bottom

  // Accessors
  const getMonth = (d: MonthlyTrend) => MONTH_NAMES[d.month - 1]
  const getPercentage = (d: MonthlyTrend) => d.percentage

  // Scales
  const xScale = useMemo(
    () =>
      scaleBand<string>({
        range: [0, xMax],
        domain: data.map(getMonth),
        padding: 0.3,
      }),
    [xMax, data]
  )

  const yScale = useMemo(
    () =>
      scaleLinear<number>({
        range: [yMax, 0],
        domain: [0, 100],
        nice: true,
      }),
    [yMax]
  )

  const handleMouseOver = (event: React.MouseEvent, datum: MonthlyTrend) => {
    const coords = localPoint((event.target as SVGElement).ownerSVGElement ?? (event.currentTarget as Element), event)
    showTooltip({
      tooltipData: datum,
      tooltipLeft: coords?.x,
      tooltipTop: coords?.y,
    })
  }

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-muted-foreground"
        style={{ width, height }}
      >
        No data available
      </div>
    )
  }

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <Group left={margin.left} top={margin.top}>
          <GridRows
            scale={yScale}
            width={xMax}
            strokeDasharray="3,3"
            stroke="#e5e7eb"
            strokeOpacity={0.5}
          />
          <AxisBottom
            top={yMax}
            scale={xScale}
            tickLabelProps={{
              fontSize: 11,
              textAnchor: 'middle',
              fill: '#6b7280',
            }}
          />
          <AxisLeft
            scale={yScale}
            numTicks={5}
            label="Attendance %"
            labelProps={{
              fontSize: 12,
              textAnchor: 'middle',
              fill: '#6b7280',
            }}
            tickLabelProps={{
              fontSize: 11,
              textAnchor: 'end',
              fill: '#6b7280',
            }}
          />
          {data.map((d) => {
            const month = getMonth(d)
            const barWidth = xScale.bandwidth()
            const barHeight = yMax - (yScale(getPercentage(d)) ?? 0)
            const barX = xScale(month)
            const barY = yMax - barHeight

            // Color based on percentage
            const color =
              d.percentage >= 90
                ? '#10b981' // emerald-500
                : d.percentage >= 75
                  ? '#3b82f6' // blue-500
                  : d.percentage >= 60
                    ? '#f59e0b' // amber-500
                    : '#ef4444' // red-500

            return (
              <Bar
                key={`bar-${month}`}
                x={barX}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={color}
                onMouseMove={(event) => handleMouseOver(event, d)}
                onMouseLeave={hideTooltip}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              />
            )
          })}
        </Group>
      </svg>

      {tooltipOpen && tooltipData && (
        <TooltipWithBounds
          top={tooltipTop}
          left={tooltipLeft}
          style={tooltipStyles}
        >
          <div>
            <strong>{MONTH_NAMES[tooltipData.month - 1]}</strong>
          </div>
          <div>Present: {tooltipData.present}/{tooltipData.total}</div>
          <div>Percentage: {tooltipData.percentage.toFixed(1)}%</div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
