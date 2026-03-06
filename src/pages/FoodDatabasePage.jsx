import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function FoodDatabasePage() {
  const { user } = useAuth()
  const [foods, setFoods] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', calories_per_100g: '' })
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const fetchFoods = useCallback(async () => {
    const { data } = await supabase
      .from('foods')
      .select('*')
      .eq('user_id', user.id)
      .order('name')
    setFoods(data ?? [])
  }, [user.id])

  useEffect(() => { fetchFoods() }, [fetchFoods])

  const filtered = foods.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase())
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.calories_per_100g) return setError('Name and calories are required.')
    setError('')
    setAdding(true)

    if (editingId) {
      const { error: err } = await supabase
        .from('foods')
        .update({
          name: form.name,
          calories_per_100g: parseFloat(form.calories_per_100g),
        })
        .eq('id', editingId)
        .eq('user_id', user.id) // only own foods
      setAdding(false)
      if (err) return setError(err.message)
      setEditingId(null)
    } else {
      const { error: err } = await supabase.from('foods').insert({
        user_id: user.id,
        name: form.name,
        calories_per_100g: parseFloat(form.calories_per_100g),
      })
      setAdding(false)
      if (err) return setError(err.message)
    }

    setForm({ name: '', calories_per_100g: '' })
    fetchFoods()
  }

  const startEdit = (food) => {
    setEditingId(food.id)
    setForm({
      name: food.name,
      calories_per_100g: food.calories_per_100g,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteFood = async (id) => {
    if (!window.confirm('Delete this food? Any food log entries will keep their calorie data.')) return
    await supabase.from('foods').delete().eq('id', id).eq('user_id', user.id)
    fetchFoods()
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm({ name: '', calories_per_100g: '' })
    setError('')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Food Database</h1>

      {/* Add / Edit Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">
          {editingId ? 'Edit Food' : 'Add New Food'}
        </h2>
        <form onSubmit={submit} className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs text-gray-500 mb-1">Food Name</label>
              <input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Chicken Breast"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Calories per 100g</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.calories_per_100g}
                onChange={e => setForm(f => ({ ...f, calories_per_100g: e.target.value }))}
                placeholder="e.g. 165"
                className="w-36 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={adding}
              className="bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
            >
              {adding ? 'Saving...' : editingId ? 'Update Food' : 'Add Food'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-sm text-gray-500 border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Search + List */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search foods..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="divide-y divide-gray-50">
          {filtered.length === 0 && (
            <p className="text-center text-gray-400 text-sm py-8">No foods found.</p>
          )}
          {filtered.map(food => (
            <div key={food.id} className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-gray-800">{food.name}</span>
                <div className="text-xs text-gray-400 mt-0.5">
                  {food.calories_per_100g} kcal per 100g
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(food)}
                  className="text-xs text-blue-500 hover:text-blue-700 transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteFood(food.id)}
                  className="text-xs text-red-400 hover:text-red-600 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
