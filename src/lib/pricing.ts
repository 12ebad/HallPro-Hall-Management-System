import type { Hall, PricingRule } from './types'

export type AppliedPricing = 'base' | 'weekend' | 'peak'

export interface PricingBreakdown {
  basePrice: number
  extra: number
  total: number
  applied: AppliedPricing
  rule: PricingRule | null
}

export function isWeekendDate(date: string): boolean {
  const day = new Date(date + 'T00:00:00').getDay()
  return day === 0 || day === 6
}

function ruleMatchesDate(rule: PricingRule, date: string): boolean {
  if (!rule.date_range_start || !rule.date_range_end) return true
  return date >= rule.date_range_start && date <= rule.date_range_end
}

/**
 * Resolve the effective daily price for a hall on a date.
 * Base price comes from the hall; active weekend and peak rules add an extra.
 * Peak rules take priority over weekend rules when the date falls in both.
 */
export function calculatePrice(
  hall: Hall,
  date: string,
  rules: PricingRule[]
): PricingBreakdown {
  const basePrice = hall.price_per_day
  const active = rules.filter((r) => r.hall_id === hall.id && r.is_active)

  if (date) {
    const peakRules = active.filter(
      (r) =>
        r.day_type === 'peak' &&
        r.date_range_start !== null &&
        r.date_range_end !== null &&
        ruleMatchesDate(r, date)
    )
    if (peakRules.length > 0) {
      const rule = peakRules.reduce((best, current) => (current.price > best.price ? current : best))
      return {
        basePrice,
        extra: rule.price - basePrice,
        total: rule.price,
        applied: 'peak',
        rule,
      }
    }

    if (isWeekendDate(date)) {
      const weekendRule = active.find(
        (r) => r.day_type === 'weekend' && ruleMatchesDate(r, date)
      )
      if (weekendRule) {
        return {
          basePrice,
          extra: weekendRule.price - basePrice,
          total: weekendRule.price,
          applied: 'weekend',
          rule: weekendRule,
        }
      }
    }
  }

  return { basePrice, extra: 0, total: basePrice, applied: 'base', rule: null }
}
