import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { calcTargets } from '../lib/calories'
import CalorieChart from '../components/CalorieChart'

const today = () => new Date().toISOString().split('T')[0]

const GOAL_CONFIG = [
  { key: 'leanBulk', label: 'Lean Bulk', color: 'blue', desc: '+250 kcal surplus' },
  { key: 'recomp', label: 'Recomposition', color: 'purple', desc: 'Maintenance (TDEE)' },
  { key: 'mildLoss', label: 'Mild Weight Loss', color: 'yellow', desc: '-300 kcal deficit' },
  { key: 'fatLoss', label: 'Active Fat Loss', color: 'red', desc: '-600 kcal deficit' },
]

const COLOR_MAP = {
  blue: 'bg-blue-50 border-blue-200 text-blue-700',
  purple: 'bg-purple-50 border-purple-200 text-purple-700',
  yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  red: 'bg-red-50 border-red-200 text-red-700',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [date] = useState(today())
  const [metrics, setMetrics] = useState({ bmr: '', activeCalories: '' })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [caloriesIn, setCaloriesIn] = useState(0)
  const [summaryData, setSummaryData] = useState([])

  const fetchMetrics = useCallback(async () => {
    const { data } = await supabase
      .from('daily_metrics')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .maybeSingle()
    if (data) {
      setMetrics({ bmr: data.bmr, activeCalories: data.active_calories })
      setSaved(true)
    }
  }, [user.id, date])

  const fetchCaloriesIn = useCallback(async () => {
    const { data } = await supabase
      .from('food_entries')
      .select('calories')
      .eq('user_id', user.id)
      .eq('date', date)
    setCaloriesIn(data?.reduce((s, r) => s + r.calories, 0) ?? 0)
  }, [user.id, date])

  const fetchSummary = useCallback(async () => {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const fromDate = thirtyDaysAgo.toISOString().split('T')[0]

    const { data: metricsData } = await supabase
      .from('daily_metrics')
      .select('date, bmr, active_calories')
      .eq('user_id', user.id)
      .gte('date', fromDate)
      .order('date')

    const { data: foodData } = await supabase
      .from('food_entries')
      .select('date, calories')
      .eq('user_id', user.id)
      .gte('date', fromDate)

    if (!metricsData) return

    const foodByDate = {}
    foodData?.forEach(f => {
      foodByDate[f.date] = (foodByDate[f.date] || 0) + f.calories
    })

    let cumulative = 0
    const summary = metricsData.map(m => {
      const tdee = m.bmr + m.active_calories
      const intake = foodByDate[m.date] || 0
      const net = intake - tdee
      cumulative += net
      return {
        date: m.date.slice(5), // MM-DD
        net,
        cumulative,
        intake,
        tdee,
      }
    })
    setSummaryData(summary)
  }, [user.id])

  useEffect(() => {
    fetchMetrics()
    fetchCaloriesIn()
    fetchSummary()
  }, [fetchMetrics, fetchCaloriesIn, fetchSummary])

  const saveMetrics = async (e) => {
    e.preventDefault()
    if (!metrics.bmr || !metrics.activeCalories) return
    setSaving(true)
    const { error } = await supabase.from('daily_metrics').upsert({
      user_id: user.id,
      date,
      bmr: parseInt(metrics.bmr),
      active_calories: parseInt(metrics.activeCalories),
    }, { onConflict: 'user_id,date' })
    setSaving(false)
    if (!error) {
      setSaved(true)
      fetchSummary()
    }
  }

  const bmrNum = parseInt(metrics.bmr) || 0
  const activeNum = parseInt(metrics.activeCalories) || 0
  const targets = bmrNum ? calcTargets(bmrNum, activeNum) : null
  const netToday = targets ? caloriesIn - targets.tdee : null

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        <span className="text-sm text-gray-400">{date}</span>
      </div>

      {/* BMR Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Today's Metrics</h2>
        <form onSubmit={saveMetrics} className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs text-gray-500 mb-1">BMR (kcal/day)</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 1700"
              value={metrics.bmr}
              onChange={e => setMetrics(m => ({ ...m, bmr: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-36 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Active Calories Burned</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 400"
              value={metrics.activeCalories}
              onChange={e => setMetrics(m => ({ ...m, activeCalories: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-36 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
          >
            {saving ? 'Saving...' : saved ? 'Update' : 'Save'}
          </button>
        </form>
      </div>

      {/* Calorie Targets */}
      {targets && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {GOAL_CONFIG.map(g => (
            <div key={g.key} className={`rounded-xl border p-4 ${COLOR_MAP[g.color]}`}>
              <div className="text-xs font-medium mb-1">{g.label}</div>
              <div className="text-2xl font-bold">{targets[g.key]}</div>
              <div className="text-xs opacity-75 mt-1">{g.desc}</div>
            </div>
          ))}
        </div>
      )}

      {/* Today's Summary */}
      {targets && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Today's Summary</h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-600">{caloriesIn}</div>
              <div className="text-xs text-gray-500 mt-1">Calories In</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-700">{targets.tdee}</div>
              <div className="text-xs text-gray-500 mt-1">TDEE</div>
            </div>
            <div>
              <div className={`text-2xl font-bold ${netToday >= 0 ? 'text-blue-600' : 'text-red-500'}`}>
                {netToday >= 0 ? '+' : ''}{netToday}
              </div>
              <div className="text-xs text-gray-500 mt-1">Net {netToday >= 0 ? 'Surplus' : 'Deficit'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      {summaryData.length > 0 && <CalorieChart data={summaryData} />}
      {summaryData.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400 text-sm">
          Log your metrics and food for at least one day to see charts.
        </div>
      )}
    </div>
  )
}
