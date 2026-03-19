/**
 * GaugeChart Component
 * Semi-circular gauge chart for showing percentage/score using visx with tooltip
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { Arc } from '@visx/shape'
import { Text } from '@visx/text'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

interface GaugeChartProps {
  value: number
  maxValue?: number
  width: number
  height: number
  label?: string
  showValue?: boolean
  showTooltip?: boolean
  colorScheme?: 'default' | 'grade' | 'custom'
  customColor?: string
  thickness?: number
}

interface TooltipData {
  value: number
  maxValue: number
  percent: number
  grade: string
}

const getGradeColor = (percent: number) => {
  if (percent >= 90) {return '#10b981'} // emerald-500
  if (percent >= 80) {return '#3b82f6'} // blue-500
  if (percent >= 70) {return '#f59e0b'} // amber-500
  if (percent >= 60) {return '#f97316'} // orange-500
  return '#ef4444' // red-500
}

const getGradeLabel = (percent: number) => {
  if (percent >= 90) {return 'Excellent'}
  if (percent >= 80) {return 'Very Good'}
  if (percent >= 70) {return 'Good'}
  if (percent >= 60) {return 'Satisfactory'}
  if (percent >= 50) {return 'Pass'}
  return 'Needs Improvement'
}

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '8px 12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

export function GaugeChart({
  value,
  maxValue = 100,
  width,
  height,
  label,
  showValue = true,
  showTooltip: enableTooltip = true,
  colorScheme = 'grade',
  customColor,
  thickness = 24,
}: GaugeChartProps) {
  const margin = { top: 20, right: 20, bottom: 40, left: 20 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  // For semi-circle, we need enough height to show the arc
  const radius = Math.min(innerWidth / 2, innerHeight)
  const centerX = width / 2
  const centerY = margin.top + radius

  const {
    showTooltip,
    hideTooltip,
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
  } = useTooltip<TooltipData>()

  const percent = useMemo(() => Math.min((value / maxValue) * 100, 100), [value, maxValue])

  const fillColor = useMemo(() => {
    if (colorScheme === 'custom' && customColor) {return customColor}
    if (colorScheme === 'grade') {return getGradeColor(percent)}
    return '#10b981'
  }, [colorScheme, customColor, percent])

  // visx Arc angles: 0 = top (12 o'clock), positive = clockwise
  // For a semi-circle (speedometer style, opening downward):
  // Start at left (9 o'clock) = -π/2, end at right (3 o'clock) = π/2
  const startAngle = -Math.PI / 2  // Left side (9 o'clock)
  const endAngle = Math.PI / 2     // Right side (3 o'clock)

  // Value angle - interpolate between start and end based on percentage
  // At 0%: valueAngle = -π/2 (left)
  // At 100%: valueAngle = π/2 (right)
  const valueAngle = startAngle + (Math.PI * percent) / 100

  const handleMouseOver = useCallback(
    (event: React.MouseEvent) => {
      if (!enableTooltip) {return}
      const coords = localPoint(event)
      showTooltip({
        tooltipData: {
          value,
          maxValue,
          percent: Math.round(percent),
          grade: getGradeLabel(percent),
        },
        tooltipLeft: coords?.x ?? 0,
        tooltipTop: coords?.y ?? 0,
      })
    },
    [enableTooltip, showTooltip, value, maxValue, percent]
  )

  if (width < 10 || height < 10) {return null}

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <Group top={centerY} left={centerX}>
          {/* Background arc - full semi-circle */}
          <Arc
            innerRadius={radius - thickness}
            outerRadius={radius}
            startAngle={startAngle}
            endAngle={endAngle}
            fill="#e5e7eb"
            cornerRadius={2}
          />

          {/* Value arc */}
          {percent > 0 && (
            <Arc
              innerRadius={radius - thickness}
              outerRadius={radius}
              startAngle={startAngle}
              endAngle={valueAngle}
              fill={fillColor}
              cornerRadius={thickness / 3}
              className="transition-all duration-500 cursor-pointer"
              onMouseOver={handleMouseOver}
              onMouseOut={hideTooltip}
            />
          )}

          {/* Invisible larger arc for better hover area */}
          <Arc
            innerRadius={radius - thickness - 10}
            outerRadius={radius + 10}
            startAngle={startAngle}
            endAngle={endAngle}
            fill="transparent"
            className="cursor-pointer"
            onMouseOver={handleMouseOver}
            onMouseOut={hideTooltip}
          />

          {/* Center content - positioned inside the arc */}
          {showValue && (
            <>
              <Text
                x={0}
                y={-thickness / 2}
                textAnchor="middle"
                verticalAnchor="middle"
                fontSize={Math.max(20, radius / 3)}
                fontWeight={700}
                fill="#1f2937"
              >
                {`${Math.round(percent)}%`}
              </Text>
              {colorScheme === 'grade' && (
                <Text
                  x={0}
                  y={-thickness / 2 + 24}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  fontSize={11}
                  fill={fillColor}
                  fontWeight={600}
                >
                  {getGradeLabel(percent)}
                </Text>
              )}
            </>
          )}

          {/* Min/Max labels at the ends of the arc */}
          <Text
            x={-(radius - thickness / 2)}
            y={12}
            textAnchor="middle"
            fontSize={11}
            fill="#9ca3af"
          >
            0
          </Text>
          <Text
            x={radius - thickness / 2}
            y={12}
            textAnchor="middle"
            fontSize={11}
            fill="#9ca3af"
          >
            {maxValue}
          </Text>
        </Group>

        {/* Label at bottom */}
        {label && (
          <Text
            x={centerX}
            y={height - 10}
            textAnchor="middle"
            fontSize={12}
            fill="#6b7280"
          >
            {label}
          </Text>
        )}
      </svg>

      {/* Tooltip */}
      {enableTooltip && tooltipOpen && tooltipData && (
        <TooltipWithBounds
          top={tooltipTop}
          left={tooltipLeft}
          style={tooltipStyles}
        >
          <div className="text-xs">
            <div className="font-semibold text-gray-900 mb-1">{tooltipData.grade}</div>
            <div className="text-gray-600">
              Score: <span className="font-bold text-gray-900">{tooltipData.value}</span> / {tooltipData.maxValue}
            </div>
            <div className="font-bold" style={{ color: fillColor }}>
              {tooltipData.percent}%
            </div>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}
