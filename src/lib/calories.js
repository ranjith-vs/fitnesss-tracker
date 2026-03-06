/**
 * Calculate TDEE and goal-based calorie targets.
 * @param {number} bmr - Basal Metabolic Rate
 * @param {number} activeCalories - Calories burned through activity
 * @returns {object} targets for each goal
 */
export function calcTargets(bmr, activeCalories) {
  const tdee = bmr + activeCalories
  return {
    tdee,
    leanBulk: Math.round(tdee + 250),
    recomp: Math.round(tdee),
    mildLoss: Math.round(tdee - 300),
    fatLoss: Math.round(tdee - 600),
  }
}

/**
 * Calculate calories for a food entry.
 * @param {number} caloriesPer100g
 * @param {number} grams - amount eaten in grams
 */
export function calcFoodCalories(caloriesPer100g, grams) {
  return Math.round((caloriesPer100g / 100) * grams)
}
