import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { calcFoodCalories } from '../lib/calories'

const today = () => new Date().toISOString().split('T')[0]
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack', 'other']

export default function FoodLogPage() {
  const { user } = useAuth()
  const [date, setDate] = useState(today())
  const [entries, setEntries] = useState([])
  const [foods, setFoods] = useState([])
  const [form, setForm] = useState({ food_id: '', grams: 100, meal_type: 'other' })
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const fetchFoods = useCallback(async () => {
    const { data } = await supabase
      .from('foods')
      .select('*')
      .eq('user_id', user.id)
      .order('name')
    setFoods(data ?? [])
  }, [user.id])

  const fetchEntries = useCallback(async () => {
    const { data } = await supabase
      .from('food_entries')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .order('created_at')
    setEntries(data ?? [])
  }, [user.id, date])

  useEffect(() => { fetchFoods() }, [fetchFoods])
  useEffect(() => { fetchEntries() }, [fetchEntries])

  const selectedFood = foods.find(f => f.id === form.food_id)

  const previewCalories = selectedFood
    ? calcFoodCalories(selectedFood.calories_per_100g, parseFloat(form.grams) || 0)
    : 0

  const addEntry = async (e) => {
    e.preventDefault()
    if (!form.food_id) return setError('Please select a food item.')
    setError('')
    setAdding(true)
    const { error: err } = await supabase.from('food_entries').insert({
      user_id: user.id,
      date,
      food_id: form.food_id,
      food_name: selectedFood.name,
      quantity: parseFloat(form.grams),
      calories: previewCalories,
      meal_type: form.meal_type,
    })
    setAdding(false)
    if (err) return setError(err.message)
    setForm(f => ({ ...f, food_id: '', grams: 100 }))
    fetchEntries()
  }

  const deleteEntry = async (id) => {
    await supabase.from('food_entries').delete().eq('id', id)
    fetchEntries()
  }

  const totalCalories = entries.reduce((s, e) => s + e.calories, 0)
  const byMeal = MEAL_TYPES.reduce((acc, m) => {
    acc[m] = entries.filter(e => e.meal_type === m)
    return acc
  }, {})

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Food Log</h1>
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      {/* Add Food */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Add Food</h2>
        <form onSubmit={addEntry} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs text-gray-500 mb-1">Food</label>
              <select
                value={form.food_id}
                onChange={e => setForm(f => ({ ...f, food_id: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="">Select food...</option>
                {foods.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.calories_per_100g} kcal/100g)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Grams eaten</label>
              <input
                type="number"
                step="1"
                min="1"
                value={form.grams}
                onChange={e => setForm(f => ({ ...f, grams: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Meal</label>
              <select
                value={form.meal_type}
                onChange={e => setForm(f => ({ ...f, meal_type: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {MEAL_TYPES.map(m => (
                  <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          {selectedFood && (
            <p className="text-xs text-green-600">
              <strong>{previewCalories} kcal</strong> for {form.grams}g
            </p>
          )}
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={adding}
            className="bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
          >
            {adding ? 'Adding...' : 'Add to Log'}
          </button>
        </form>
      </div>

      {/* Daily Total */}
      {entries.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex justify-between items-center">
          <span className="text-sm font-medium text-green-800">Total calories for {date}</span>
          <span className="text-2xl font-bold text-green-700">{totalCalories} kcal</span>
        </div>
      )}

      {/* Entries by meal */}
      {MEAL_TYPES.filter(m => byMeal[m].length > 0).map(meal => (
        <div key={meal} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <span className="text-sm font-semibold text-gray-700 capitalize">{meal}</span>
            <span className="text-sm text-gray-500">
              {byMeal[meal].reduce((s, e) => s + e.calories, 0)} kcal
            </span>
          </div>
          <ul className="divide-y divide-gray-50">
            {byMeal[meal].map(entry => (
              <li key={entry.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="text-sm text-gray-800">{entry.food_name}</span>
                  <span className="text-xs text-gray-400 ml-2">{entry.quantity}g</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">{entry.calories} kcal</span>
                  <button
                    onClick={() => deleteEntry(entry.id)}
                    className="text-xs text-red-400 hover:text-red-600 transition"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {entries.length === 0 && (
        <div className="text-center text-gray-400 text-sm py-8">
          No food logged for {date}. Add some food above!
        </div>
      )}
    </div>
  )
}
