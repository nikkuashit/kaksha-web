/**
 * Grade Distribution Chart Component
 * Pie chart showing grade distribution for exams
 */

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, type TooltipProps } from 'recharts'

interface GradeDistribution {
  grade: string
  count: number
  percentage: number
}

interface GradeDistributionChartProps {
  data: GradeDistribution[]
  title?: string
  height?: number
}

const COLORS = [
  '#10b981', // green-500 - A grade
  '#3b82f6', // blue-500 - B grade
  '#f59e0b', // amber-500 - C grade
  '#ef4444', // red-500 - D grade
  '#6b7280', // gray-500 - F grade
  '#8b5cf6', // purple-500 - Additional
  '#ec4899', // pink-500 - Additional
]

export function GradeDistributionChart({ data, title, height = 300 }: GradeDistributionChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-muted-foreground">No grade distribution data available</p>
      </div>
    )
  }

  const chartData = data.map((item) => ({
    name: item.grade,
    value: item.count,
    percentage: item.percentage,
  }))

  return (
    <div className="space-y-4">
      {title && <h3 className="text-lg font-semibold text-foreground">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={(entry: any) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            content={(props: TooltipProps<number, string>) => {
              if (!props.active || !props.payload || props.payload.length === 0) return null
              const data = props.payload[0].payload as { name: string; value: number; percentage: number }
              return (
                <div className="bg-white border border-border rounded-lg p-2 shadow-lg">
                  <p className="font-medium">{data.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {data.value} students ({data.percentage.toFixed(1)}%)
                  </p>
                </div>
              )
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        {data.map((item, index) => (
          <div
            key={item.grade}
            className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg"
          >
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="font-medium">{item.grade}:</span>
            <span className="text-muted-foreground">
              {item.count} ({item.percentage.toFixed(1)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
