import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md p-3 text-xs">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value > 0 ? '+' : ''}{Math.round(p.value)} kcal
        </p>
      ))}
    </div>
  )
}

export default function CalorieChart({ data }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-6">
      <div>
        <h2 className="font-semibold text-gray-800 mb-1">Daily Calorie Surplus / Deficit</h2>
        <p className="text-xs text-gray-400">Positive = surplus, Negative = deficit</p>
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={data} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="4 2" />
              <Bar
                dataKey="net"
                name="Net"
                fill="#22c55e"
                radius={[3, 3, 0, 0]}
                // Negative bars red
                label={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <h2 className="font-semibold text-gray-800 mb-1">Cumulative Surplus / Deficit</h2>
        <p className="text-xs text-gray-400">Running total over the last 30 days</p>
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={data} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="4 2" />
              <Line
                dataKey="cumulative"
                name="Cumulative"
                stroke="#6366f1"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
