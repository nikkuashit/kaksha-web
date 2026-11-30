/**
 * PerformanceChart Component
 * Subject performance bar chart using visx
 */

import { useMemo } from 'react'
import { Bar } from '@visx/shape'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows } from '@visx/grid'
import type { SubjectPerformance } from '@/types/parentDashboard.types'

interface PerformanceChartProps {
  data: SubjectPerformance[]
  width?: number
  height?: number
}

export function PerformanceChart({
  data,
  width = 500,
  height = 300,
}: PerformanceChartProps) {
  // Margins
  const margin = { top: 20, right: 20, bottom: 60, left: 50 }
  const xMax = width - margin.left - margin.right
  const yMax = height - margin.top - margin.bottom

  // Accessors
  const getSubject = (d: SubjectPerformance) => d.subject_name
  const getAverage = (d: SubjectPerformance) => d.average

  // Scales
  const xScale = useMemo(
    () =>
      scaleBand<string>({
        range: [0, xMax],
        domain: data.map(getSubject),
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
            angle: -45,
            dx: -10,
            dy: 5,
          }}
        />
        <AxisLeft
          scale={yScale}
          numTicks={5}
          label="Average Score"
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
          const subject = getSubject(d)
          const barWidth = xScale.bandwidth()
          const barHeight = yMax - (yScale(getAverage(d)) ?? 0)
          const barX = xScale(subject)
          const barY = yMax - barHeight

          // Color based on average
          const color =
            d.average >= 90
              ? '#10b981' // emerald-500
              : d.average >= 75
                ? '#3b82f6' // blue-500
                : d.average >= 60
                  ? '#f59e0b' // amber-500
                  : '#ef4444' // red-500

          return (
            <g key={`bar-${subject}`}>
              <Bar
                x={barX}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={color}
                className="hover:opacity-80 transition-opacity"
              />
              <text
                x={(barX ?? 0) + barWidth / 2}
                y={(barY ?? 0) - 5}
                fontSize={11}
                fontWeight="bold"
                fill="#374151"
                textAnchor="middle"
              >
                {d.average.toFixed(1)}
              </text>
            </g>
          )
        })}
      </Group>
    </svg>
  )
}
