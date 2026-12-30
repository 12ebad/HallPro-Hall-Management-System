'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Check,
  Info,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import { useTranslationCtx } from '@/lib/i18n'
import { canManageUsers, normalizeRole, USER_ROLES } from '@/lib/permissions'
import type { TeamUser, UserRole } from '@/lib/types'
import { cn, playBeepSound } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import SettingsTabs from '@/components/settings/settings-tabs'

function initials(name: string, email: string): string {
  const source = name.trim() || email.trim()
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const roleBadgeClass: Record<UserRole, string> = {
  admin: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
  manager: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  staff: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
}

export default function TeamUsersView() {
  const { role, userId, isDemo } = useHallData()
  const { t } = useTranslationCtx()
  const toast = useToast()
  const isAdmin = canManageUsers(role)
  const currentUserId = userId ?? 'demo-admin'

  const [users, setUsers] = useState<TeamUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newRole, setNewRole] = useState<UserRole>('manager')
  const [formError, setFormError] = useState('')
  const [creating, setCreating] = useState(false)
  const [showManual, setShowManual] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    if (isDemo) {
      setUsers([
        {
          id: 'demo-admin',
          email: 'demo@hallpro.local',
          full_name: 'Demo Admin',
          role: 'admin',
          is_active: true,
        },
      ])
      setLoading(false)
      return
    }
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, is_active')
        .order('created_at', { ascending: true })
      if (error) throw error
      setUsers(
        (data ?? []).map((row) => {
          const r = row as Record<string, unknown>
          return {
            id: String(r.id ?? ''),
            email: typeof r.email === 'string' ? r.email : '',
            full_name: typeof r.full_name === 'string' ? r.full_name : '',
            role: normalizeRole(r.role, 'staff'),
            is_active: r.is_active !== false,
          }
        })
      )
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('team.loadError'))
    } finally {
      setLoading(false)
    }
  }, [isDemo, t])

  useEffect(() => {
    if (!isAdmin) return
    void loadUsers()
  }, [isAdmin, loadUsers])

  function openCreate() {
    setName('')
    setEmail('')
    setPassword('')
    setNewRole('manager')
    setFormError('')
    setFormOpen(true)
  }

  async function updateUser(
    target: TeamUser,
    patch: Partial<Pick<TeamUser, 'role' | 'is_active'>>
  ) {
    if (target.id === currentUserId || updatingId) return
    const previous = users
    setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...patch } : u)))
    setUpdatingId(target.id)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const { error } = await createClient().from('profiles').update(patch).eq('id', target.id)
      if (error) throw error
      playBeepSound(loadPreferences().sound)
      toast.success(patch.role ? t('team.roleUpdated') : t('team.statusUpdated'))
    } catch (err) {
      setUsers(previous)
      toast.error(err instanceof Error ? err.message : t('team.updateError'))
    } finally {
      setUpdatingId(null)
    }
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault()
    if (creating) return
    setFormError('')
    if (!name.trim()) return setFormError(t('team.validationName'))
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setFormError(t('team.validationEmail'))
    }
    if (password.length < 6) return setFormError(t('team.validationPassword'))
    if (!USER_ROLES.includes(newRole)) return setFormError(t('team.validationRole'))
    if (isDemo) return setFormError(t('team.demoNote'))

    setCreating(true)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { data, error } = await supabase.functions.invoke('create-team-user', {
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role: newRole,
        },
      })

      if (error) {
        let message = error.message || t('team.createError')
        const context = (error as { context?: Response }).context
        if (context) {
          try {
            const payload = (await context.clone().json()) as { error?: unknown }
            if (typeof payload?.error === 'string' && payload.error) message = payload.error
          } catch {
            // Keep the original Supabase error message.
          }
        }
        throw new Error(message)
      }

      const created = (data as { user?: Record<string, unknown> } | null)?.user
      if (created?.id) {
        const user: TeamUser = {
          id: String(created.id),
          email: typeof created.email === 'string' ? created.email : email.trim().toLowerCase(),
          full_name: typeof created.full_name === 'string' ? created.full_name : name.trim(),
          role: normalizeRole(created.role, newRole),
          is_active: created.is_active !== false,
        }
        setUsers((prev) =>
          [...prev.filter((u) => u.id !== user.id), user].sort((a, b) =>
            (a.full_name || a.email).localeCompare(b.full_name || b.email)
          )
        )
      } else {
        await loadUsers()
      }

      playBeepSound(loadPreferences().sound)
      toast.success(t('team.created'))
      setFormOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('team.createError'))
      setShowManual(true)
    } finally {
      setCreating(false)
    }
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 pb-24 md:p-6">
        <SettingsTabs />
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {t('team.adminOnly')}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 pb-24 md:p-6">
      <SettingsTabs />

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t('team.title')}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t('team.subtitle')}</p>
      </div>

      {isDemo && (
        <div className="flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:border-brand-900/50 dark:bg-brand-950/30 dark:text-brand-300">
          <Info size={17} className="mt-0.5 shrink-0" />
          <span>{t('team.demoNote')}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('team.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {users.length} {t('team.title')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void loadUsers()} disabled={loading}>
              <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
              {t('team.refresh')}
            </Button>
            <Button onClick={openCreate} disabled={isDemo} title={isDemo ? t('team.demoNote') : undefined}>
              <UserPlus size={15} />
              {t('team.addUser')}
            </Button>
          </div>
        </div>

        {loadError && (
          <div className="flex items-start gap-2 border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="mt-1 text-xs font-medium underline underline-offset-2"
              >
                {t('team.manualTitle')}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 size={17} className="animate-spin" />
            {t('team.loading')}
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center">
            <UsersRound className="mx-auto mb-2 text-slate-300" size={36} />
            <p className="text-sm text-slate-400">{t('team.noUsers')}</p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">{t('team.name')}</th>
                  <th className="px-4 py-3 font-medium">{t('team.role')}</th>
                  <th className="px-4 py-3 font-medium">{t('team.status')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user.id === currentUserId
                  const isUpdating = updatingId === user.id
                  const displayName = user.full_name.trim() || user.email || '—'
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                            {initials(user.full_name, user.email)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                                {displayName}
                              </span>
                              {isSelf && (
                                <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                                  {t('team.you')}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                              <Mail size={11} />
                              <span className="truncate">{user.email || '—'}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                              roleBadgeClass[user.role]
                            )}
                          >
                            <ShieldCheck size={11} />
                            {t('roles.' + user.role)}
                          </span>
                          <Select
                            value={user.role}
                            disabled={isSelf || isUpdating || isDemo}
                            title={isSelf ? t('team.cannotEditSelf') : undefined}
                            onChange={(e) =>
                              void updateUser(user, { role: normalizeRole(e.target.value, 'manager') })
                            }
                            aria-label={`${t('team.role')}: ${displayName}`}
                            className="w-auto min-w-[106px] py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {[...USER_ROLES, ...(user.role === 'staff' ? (['staff'] as UserRole[]) : [])].map((r) => (
                              <option key={r} value={r}>
                                {t('roles.' + r)}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={user.is_active}
                            aria-label={`${t('team.status')}: ${displayName}`}
                            disabled={isSelf || isUpdating || isDemo}
                            title={isSelf ? t('team.cannotEditSelf') : undefined}
                            onClick={() =>
                              void updateUser(user, { is_active: !user.is_active })
                            }
                            className={cn(
                              'relative h-5 w-9 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50',
                              user.is_active ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'
                            )}
                          >
                            <span
                              className={cn(
                                'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
                                user.is_active ? 'left-[18px]' : 'left-0.5'
                              )}
                            />
                          </button>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 text-xs font-medium',
                              user.is_active
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            )}
                          >
                            {isUpdating ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : user.is_active ? (
                              <Check size={12} />
                            ) : null}
                            {user.is_active ? t('team.active') : t('team.inactive')}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {users.map((user) => {
              const isSelf = user.id === currentUserId
              const isUpdating = updatingId === user.id
              const displayName = user.full_name.trim() || user.email || '—'
              return (
                <div key={user.id} className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                      {initials(user.full_name, user.email)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {displayName}
                        </span>
                        {isSelf && (
                          <span className="shrink-0 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                            {t('team.you')}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                        <Mail size={11} className="shrink-0" />
                        <span className="truncate">{user.email || '—'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F8F9FC] p-3 dark:bg-slate-800/50">
                    <div>
                      <div className="text-[10px] font-medium text-slate-400">{t('team.role')}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                            roleBadgeClass[user.role]
                          )}
                        >
                          <ShieldCheck size={11} />
                          {t('roles.' + user.role)}
                        </span>
                        <Select
                          value={user.role}
                          disabled={isSelf || isUpdating || isDemo}
                          onChange={(e) =>
                            void updateUser(user, { role: normalizeRole(e.target.value, 'manager') })
                          }
                          aria-label={`${t('team.role')}: ${displayName}`}
                          className="min-w-0 flex-1 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {[...USER_ROLES, ...(user.role === 'staff' ? (['staff'] as UserRole[]) : [])].map((r) => (
                            <option key={r} value={r}>
                              {t('roles.' + r)}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium text-slate-400">{t('team.status')}</div>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={user.is_active}
                          aria-label={`${t('team.status')}: ${displayName}`}
                          disabled={isSelf || isUpdating || isDemo}
                          onClick={() => void updateUser(user, { is_active: !user.is_active })}
                          className={cn(
                            'relative h-5 w-9 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50',
                            user.is_active ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'
                          )}
                        >
                          <span
                            className={cn(
                              'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
                              user.is_active ? 'left-[18px]' : 'left-0.5'
                            )}
                          />
                        </button>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-xs font-medium',
                            user.is_active
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          )}
                        >
                          {isUpdating ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : user.is_active ? (
                            <Check size={12} />
                          ) : null}
                          {user.is_active ? t('team.active') : t('team.inactive')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          </>
        )}
      </section>

      <details
        open={showManual}
        onToggle={(e) => setShowManual((e.currentTarget as HTMLDetailsElement).open)}
        className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
      >
        <summary className="cursor-pointer text-sm font-semibold text-slate-800 dark:text-slate-100">
          {t('team.manualTitle')}
        </summary>
        <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          <p>{t('team.manualIntro')}</p>
          <ol className="list-inside space-y-1.5">
            <li>{t('team.manualStepMigration')}</li>
            <li>
              <span>{t('team.manualStepDeploy')}</span>
            </li>
            <li>{t('team.manualStepDashboard')}</li>
          </ol>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] text-slate-100">
            {t('team.manualSql')}
          </pre>
        </div>
      </details>

      <Modal
        open={formOpen}
        onClose={() => {
          if (!creating) setFormOpen(false)
        }}
        title={t('team.createTitle')}
        maxWidth="max-w-md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)} disabled={creating}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="team-user-form" disabled={creating}>
              {creating ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
              {creating ? t('team.creating') : t('team.createUser')}
            </Button>
          </>
        }
      >
        <form id="team-user-form" onSubmit={createUser} className="space-y-4" noValidate>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('team.createSubtitle')}</p>
          <div>
            <Label htmlFor="team-name">{t('team.name')}</Label>
            <Input
              id="team-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('team.namePlaceholder')}
              autoComplete="name"
              required
            />
          </div>
          <div>
            <Label htmlFor="team-email">{t('team.email')}</Label>
            <Input
              id="team-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('team.emailPlaceholder')}
              autoComplete="off"
              required
            />
          </div>
          <div>
            <Label htmlFor="team-password">{t('team.password')}</Label>
            <Input
              id="team-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('team.passwordPlaceholder')}
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>
          <div>
            <Label htmlFor="team-role">{t('team.role')}</Label>
            <Select
              id="team-role"
              value={newRole}
              onChange={(e) => setNewRole(normalizeRole(e.target.value, 'manager'))}
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t('roles.' + r)}
                </option>
              ))}
            </Select>
          </div>
          {formError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              <p>{formError}</p>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="mt-1 text-xs font-medium underline underline-offset-2"
              >
                {t('team.manualTitle')}
              </button>
            </div>
          )}
        </form>
      </Modal>
    </div>
  )
}
