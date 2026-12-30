'use client'

import { useState } from 'react'
import { Building2, Pencil, Plus, Tag, Trash2, CalendarRange } from 'lucide-react'
import BasePriceForm from '@/components/pricing/base-price-form'
import PricingRuleForm from '@/components/pricing/pricing-rule-form'
import Modal from '@/components/ui/modal'
import { Button } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Hall, PricingRule } from '@/lib/types'
import { cn, formatCurrency, formatDate, playBeepSound } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function PricingView() {
  const { halls, pricing_rules, settings, updatePricingRule, deletePricingRule } = useHallData()
  const { t } = useTranslationCtx()
  const toast = useToast()
  const [baseHall, setBaseHall] = useState<Hall | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null)
  const [ruleHallId, setRuleHallId] = useState<string | undefined>(undefined)
  const [ruleDayType, setRuleDayType] = useState<'weekend' | 'peak'>('peak')
  const [deleteTarget, setDeleteTarget] = useState<PricingRule | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  function openAdd(hallId: string, dayType: 'weekend' | 'peak') {
    setEditingRule(null)
    setRuleHallId(hallId)
    setRuleDayType(dayType)
    setFormOpen(true)
  }

  function openEdit(rule: PricingRule) {
    setEditingRule(rule)
    setRuleHallId(rule.hall_id)
    setRuleDayType(rule.day_type === 'peak' ? 'peak' : 'weekend')
    setFormOpen(true)
  }

  async function toggleRule(rule: PricingRule) {
    setTogglingId(rule.id)
    try {
      await updatePricingRule(rule.id, { is_active: !rule.is_active })
      playBeepSound(loadPreferences().sound)
      toast.success(t('pricing.ruleSaved'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('pricing.ruleError'))
    } finally {
      setTogglingId(null)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deletePricingRule(deleteTarget.id)
      toast.success(t('pricing.ruleDeleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('pricing.ruleDeleteError'))
    } finally {
      setDeleting(false)
    }
  }

  function ruleTitle(rule: PricingRule) {
    if (rule.day_type === 'weekend') return t('pricing.weekendPrice')
    return `${formatDate(rule.date_range_start)} – ${formatDate(rule.date_range_end)}`
  }

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('pricing.title')}</h1>
        <p className="text-sm text-slate-500">{t('pricing.subtitle')}</p>
      </div>

      {halls.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center">
          <Tag className="mx-auto text-slate-300 mb-2" size={36} />
          <p className="text-sm text-slate-400">{t('hall.noHalls')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {halls.map((hall) => {
            const hallRules = pricing_rules.filter((r) => r.hall_id === hall.id)
            const hasWeekendRule = hallRules.some((r) => r.day_type === 'weekend')
            const sortedRules = [
              ...hallRules.filter((r) => r.day_type === 'weekend'),
              ...hallRules
                .filter((r) => r.day_type === 'peak')
                .sort((a, b) => (a.date_range_start ?? '').localeCompare(b.date_range_start ?? '')),
            ]

            return (
              <div key={hall.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white dark:border-slate-700 dark:from-slate-800 dark:to-slate-900 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                          <Building2 size={17} />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold text-slate-900 truncate">{hall.name}</h2>
                          <p className="text-xs text-slate-500 truncate">{hall.location || '—'}</p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-slate-400">{t('pricing.basePrice')}</div>
                      <div className="text-base font-bold text-brand-700">
                        {formatCurrency(hall.price_per_day, settings.currency)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setBaseHall(hall)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 hover:text-brand-700"
                        aria-label={t('pricing.editBase')}
                      >
                        <Pencil size={11} /> {t('pricing.editBase')}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-3 sm:p-5">
                  {sortedRules.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2 text-center">{t('pricing.noRules')}</p>
                  ) : (
                    <div className="space-y-2">
                      {sortedRules.map((rule) => (
                        <div
                          key={rule.id}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition',
                            rule.is_active
                              ? 'border-slate-200 bg-white'
                              : 'border-slate-100 bg-slate-50/70 opacity-70'
                          )}
                        >
                          <div
                            className={cn(
                              'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                              rule.day_type === 'weekend'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-rose-100 text-rose-700'
                            )}
                          >
                            {rule.day_type === 'weekend' ? (
                              <Tag size={15} />
                            ) : (
                              <CalendarRange size={15} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="break-words text-xs font-semibold leading-snug text-slate-800">
                                {ruleTitle(rule)}
                              </span>
                              {rule.day_type === 'weekend' && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {t('weekdays.Sat')}–{t('weekdays.Sun')}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-sm font-bold text-brand-700">
                                {formatCurrency(rule.price, settings.currency)}
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] px-1.5 py-0.5 rounded-full font-medium',
                                  rule.is_active
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-200 text-slate-600'
                                )}
                              >
                                {rule.is_active ? t('hall.active') : t('hall.inactive')}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={rule.is_active}
                              aria-label={t('pricing.toggleRule')}
                              disabled={togglingId === rule.id}
                              onClick={() => void toggleRule(rule)}
                              className={cn(
                                'relative h-5 w-9 rounded-full transition disabled:opacity-50',
                                rule.is_active ? 'bg-brand-600' : 'bg-slate-300'
                              )}
                            >
                              <span
                                className={cn(
                                  'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
                                  rule.is_active ? 'left-[18px]' : 'left-0.5'
                                )}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(rule)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                              aria-label={t('common.edit')}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(rule)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={t('common.delete')}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {!hasWeekendRule && (
                      <Button
                        type="button"
                        variant="secondary"
                        className="px-3 py-2 text-xs"
                        onClick={() => openAdd(hall.id, 'weekend')}
                      >
                        <Plus size={14} /> {t('pricing.addWeekend')}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-2 text-xs"
                      onClick={() => openAdd(hall.id, 'peak')}
                    >
                      <Plus size={14} /> {t('pricing.addPeak')}
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {baseHall && (
        <BasePriceForm key={baseHall.id} open={!!baseHall} hall={baseHall} onClose={() => setBaseHall(null)} />
      )}

      {formOpen && (
        <PricingRuleForm
          key={editingRule?.id ?? `${ruleHallId}-${ruleDayType}`}
          open={formOpen}
          initial={editingRule}
          defaultHallId={ruleHallId}
          defaultDayType={ruleDayType}
          onClose={() => setFormOpen(false)}
        />
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t('pricing.deleteRuleTitle')}
        maxWidth="max-w-sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" disabled={deleting} onClick={confirmDelete}>
              {deleting ? t('common.deleting') : t('common.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {t('pricing.deleteRuleConfirm')}{' '}
          <span className="font-medium text-slate-800">{deleteTarget ? ruleTitle(deleteTarget) : ''}</span>
        </p>
      </Modal>
    </div>
  )
}
