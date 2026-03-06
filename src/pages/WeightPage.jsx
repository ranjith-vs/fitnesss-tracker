import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

const today = () => new Date().toISOString().split('T')[0]

export default function WeightPage() {
  const { user } = useAuth()
  const [logs, setLogs] = useState([])
  const [form, setForm] = useState({ date: today(), weight: '', unit: 'kg', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchLogs = useCallback(async () => {
    const { data } = await supabase
      .from('weight_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: true })
    setLogs(data ?? [])
  }, [user.id])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const saveWeight = async (e) => {
    e.preventDefault()
    if (!form.weight) return setError('Please enter your weight.')
    setError('')
    setSaving(true)
    const { error: err } = await supabase.from('weight_logs').upsert({
      user_id: user.id,
      date: form.date,
      weight: parseFloat(form.weight),
      unit: form.unit,
      notes: form.notes || null,
    }, { onConflict: 'user_id,date' })
    setSaving(false)
    if (err) return setError(err.message)
    setForm(f => ({ ...f, weight: '', notes: '' }))
    fetchLogs()
  }

  const deleteLog = async (id) => {
    await supabase.from('weight_logs').delete().eq('id', id)
    fetchLogs()
  }

  const chartData = logs.map(l => ({
    date: l.date.slice(5),
    weight: l.weight,
    unit: l.unit,
  }))

  const firstWeight = logs[0]?.weight
  const lastWeight = logs[logs.length - 1]?.weight
  const change = firstWeight && lastWeight ? (lastWeight - firstWeight).toFixed(1) : null

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Weight Tracker</h1>

      {/* Log Weight */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Log Weight</h2>
        <form onSubmit={saveWeight} className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Weight</label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 75.5"
                value={form.weight}
                onChange={e => setForm(f => ({ ...f, weight: e.target.value }))}
                className="w-28 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Unit</label>
              <select
                value={form.unit}
                onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="kg">kg</option>
                <option value="lbs">lbs</option>
              </select>
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs text-gray-500 mb-1">Notes (optional)</label>
              <input
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="e.g. morning, post-workout"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
          >
            {saving ? 'Saving...' : 'Log Weight'}
          </button>
        </form>
      </div>

      {/* Stats */}
      {logs.length >= 2 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-gray-800">{firstWeight}</div>
            <div className="text-xs text-gray-500 mt-1">Starting ({logs[0].unit})</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-gray-800">{lastWeight}</div>
            <div className="text-xs text-gray-500 mt-1">Current ({logs[logs.length-1].unit})</div>
          </div>
          <div className={`rounded-xl border p-4 text-center ${
            parseFloat(change) < 0 ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
          }`}>
            <div className={`text-2xl font-bold ${parseFloat(change) < 0 ? 'text-red-600' : 'text-blue-600'}`}>
              {parseFloat(change) > 0 ? '+' : ''}{change}
            </div>
            <div className="text-xs text-gray-500 mt-1">Total Change</div>
          </div>
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Weight Over Time</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip
                formatter={(val) => [`${val} ${chartData[0]?.unit}`, 'Weight']}
                labelFormatter={(l) => `Date: ${l}`}
              />
              {firstWeight && (
                <ReferenceLine
                  y={firstWeight}
                  stroke="#d1d5db"
                  strokeDasharray="4 2"
                  label={{ value: 'Start', position: 'insideLeft', fontSize: 10 }}
                />
              )}
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#22c55e"
                strokeWidth={2}
                dot={{ r: 4, fill: '#22c55e' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Log Table */}
      {logs.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 text-sm font-semibold text-gray-700">
            History
          </div>
          <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
            {[...logs].reverse().map(log => (
              <div key={log.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-800">{log.date}</span>
                  {log.notes && <span className="text-xs text-gray-400 ml-2">{log.notes}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">{log.weight} {log.unit}</span>
                  <button
                    onClick={() => deleteLog(log.id)}
                    className="text-xs text-red-400 hover:text-red-600 transition"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {logs.length === 0 && (
        <div className="text-center text-gray-400 text-sm py-8">
          No weight entries yet. Log your first weight above!
        </div>
      )}
    </div>
  )
}
