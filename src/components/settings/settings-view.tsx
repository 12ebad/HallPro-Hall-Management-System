'use client'
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Camera,
  Check,
  Globe,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  Save,
  Speaker,
  User,
  X,
} from 'lucide-react'
import { Input, Label } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  applyDarkMode,
  defaultPreferences,
  defaultProfile,
  loadPreferences,
  loadProfile,
  savePreferences,
  saveProfile,
  type AppPreferences,
  type ProfileSettings,
} from '@/lib/preferences'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ME'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function fileToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const src = String(reader.result)
      const img = new Image()
      img.onload = () => {
        try {
          const size = 256
          const canvas = document.createElement('canvas')
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            resolve(src)
            return
          }
          const scale = Math.max(size / img.width, size / img.height)
          const width = img.width * scale
          const height = img.height * scale
          ctx.drawImage(img, (size - width) / 2, (size - height) / 2, width, height)
          resolve(canvas.toDataURL('image/jpeg', 0.85))
        } catch {
          resolve(src)
        }
      }
      img.onerror = () => resolve(src)
      img.src = src
    }
    reader.readAsDataURL(file)
  })
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2',
        checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 transform rounded-full !bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

export default function SettingsView() {
  const router = useRouter()
  const { t, language, setLanguage } = useTranslationCtx()
  const [profile, setProfile] = useState<ProfileSettings>(defaultProfile)
  const [draft, setDraft] = useState<ProfileSettings>(defaultProfile)
  const [preferences, setPreferences] = useState<AppPreferences>(defaultPreferences)
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
const [loggingOut, setLoggingOut] = useState(false)
const photoInput = useRef<HTMLInputElement>(null)
const [changePassword, setChangePassword] = useState(false)
const [currentPassword, setCurrentPassword] = useState('')
const [newPassword, setNewPassword] = useState('')
const [confirmPassword, setConfirmPassword] = useState('')
const [changePasswordError, setChangePasswordError] = useState('')
const [changePasswordSuccess, setChangePasswordSuccess] = useState(false)

  useEffect(() => {
    const storedProfile = loadProfile()
    const storedPreferences = loadPreferences()
    setProfile(storedProfile)
    setDraft(storedProfile)
    setPreferences(storedPreferences)
    applyDarkMode(storedPreferences.darkMode)
  }, [])

  function updatePreference<K extends keyof AppPreferences>(key: K, value: AppPreferences[K]) {
    setPreferences((current) => {
      const next = { ...current, [key]: value }
      savePreferences(next)
      if (key === 'darkMode') applyDarkMode(next.darkMode)
      return next
    })
  }

  function startEditing() {
    setDraft(profile)
    setError('')
    setEditing(true)
  }

  function cancelEditing() {
    setDraft(profile)
    setError('')
    setEditing(false)
  }

  function save() {
    const next: ProfileSettings = {
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      photo: draft.photo,
    }
    saveProfile(next)
    setProfile(next)
    setDraft(next)
    setEditing(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    playBeepSound()
  }

  async function handlePhoto(file: File | undefined) {
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const dataUrl = await fileToAvatar(file)
      setDraft((current) => ({ ...current, photo: dataUrl }))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.photoLoadError'))
    } finally {
      setUploading(false)
    }
  }

  function removePhoto() {
    setDraft((current) => ({ ...current, photo: '' }))
  }

  async function logout() {
    setLoggingOut(true)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      await createClient().auth.signOut()
    } catch (err) {
      console.error('[auth] sign out failed:', err)
    } finally {
      router.push('/login')
      router.refresh()
    }
  }

  function changePasswordHandler() {
    if (currentPassword.trim() !== 'demo123') {
      setChangePasswordError(t('settings.changePasswordErrorCurrent'))
      setChangePasswordSuccess(false)
      return
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setChangePasswordError(t('settings.changePasswordErrorMatch'))
      setChangePasswordSuccess(false)
      return
    }
    setChangePasswordSuccess(true)
    setChangePasswordError('')
    setTimeout(() => setChangePassword(false), 2000)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    const next: ProfileSettings = {
      name: profile.name + ' • Password changed',
      phone: profile.phone,
      photo: profile.photo,
    }
    saveProfile(next)
    setProfile(next)
  }

  function toggleSound(value: boolean) {
    updatePreference('sound', value)
  }

  function playBeepSound() {
    if (typeof window === 'undefined' || !preferences.sound) return
    const ctx = new window.AudioContext()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.frequency.value = 800
    gainNode.gain.value = 0.1
    oscillator.start()
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    oscillator.stop(ctx.currentTime + 0.1)
  }

  const displayName = profile.name.trim() || t('common.administrator')

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 pb-24 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t('settings.title')}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t('settings.subtitle')}</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-4 p-5">
          <div className="relative h-16 w-16 shrink-0">
            {profile.photo ? (
              <img
                src={profile.photo}
                alt={displayName}
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-semibold text-white">
                {initials(profile.name)}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-semibold text-slate-900 dark:text-slate-50">{displayName}</div>
            <div className="truncate text-sm text-slate-500 dark:text-slate-400">
              {profile.phone || t('settings.addPhone')}
            </div>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Pencil size={14} /> {t('common.edit')}
            </button>
          )}
        </div>

        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
            className="space-y-4 border-t border-slate-100 p-5 dark:border-slate-700"
          >
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0">
                {draft.photo ? (
                  <img src={draft.photo} alt="Profile" className="h-16 w-16 rounded-full object-cover" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <User size={24} />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => photoInput.current?.click()}
                  disabled={uploading}
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
                  aria-label={t('settings.uploadPhoto')}
                >
                  {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                </button>
                <input
                  ref={photoInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handlePhoto(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{t('settings.profilePhoto')}</p>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                  >
                    {t('settings.uploadNew')}
                  </button>
                  {draft.photo && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
                    >
                      {t('settings.removePhoto')}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="profile-name">{t('settings.name')}</Label>
              <Input
                id="profile-name"
                value={draft.name}
                onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))}
                placeholder={t('settings.namePlaceholder')}
                autoComplete="name"
              />
            </div>
            <div>
              <Label htmlFor="profile-phone">{t('settings.phone')}</Label>
              <Input
                id="profile-phone"
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((current) => ({ ...current, phone: e.target.value }))}
                placeholder={t('settings.phonePlaceholder')}
                autoComplete="tel"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                <Save size={15} /> {t('common.save')}
              </button>
              <button
                type="button"
                onClick={cancelEditing}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <X size={15} /> {t('common.cancel')}
              </button>
              {saved && (
                <span className="inline-flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400">
                  <Check size={15} /> {t('common.saved')}
                </span>
              )}
            </div>
          </form>
        )}

        {!editing && saved && (
          <div className="border-t border-slate-100 px-5 py-3 text-sm text-emerald-600 dark:border-slate-700 dark:text-emerald-400">
            <span className="inline-flex items-center gap-1">
              <Check size={15} /> {t('settings.profileSaved')}
            </span>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Bell size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.notifications')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {preferences.notifications ? t('settings.notificationsOn') : t('settings.notificationsOff')}
              </div>
            </div>
          </div>
          <Toggle
            checked={preferences.notifications}
            onChange={(value) => updatePreference('notifications', value)}
            label={t('settings.toggleNotifications')}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Moon size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.darkMode')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {preferences.darkMode ? t('settings.darkModeOn') : t('settings.darkModeOff')}
              </div>
            </div>
          </div>
          <Toggle
            checked={preferences.darkMode}
            onChange={(value) => updatePreference('darkMode', value)}
            label={t('settings.toggleDarkMode')}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Globe size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.language')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t('settings.appLanguage')}</div>
            </div>
          </div>
          <select
            value={language}
            onChange={(e) => {
              const value = e.target.value as 'en' | 'ur'
              setLanguage(value)
              updatePreference('language', value)
            }}
            aria-label={t('settings.selectLanguage')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="en">{t('settings.langEnglish')}</option>
            <option value="ur">{t('settings.langUrdu')}</option>
          </select>
        </div>
      </section>

      {changePassword && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <div className="px-5 py-4">
            <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('settings.changePassword')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('settings.changePasswordCurrent')}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                changePasswordHandler()
              }}
              className="space-y-4 p-4"
            >
              <div>
                <Label htmlFor="current-password">{t('settings.changePasswordCurrent')}</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={t('settings.changePasswordCurrent')}
                  autoComplete="current-password"
                />
              </div>
              <div>
                <Label htmlFor="new-password">{t('settings.changePasswordNew')}</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('settings.changePasswordNew')}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <Label htmlFor="confirm-password">{t('settings.changePasswordConfirm')}</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('settings.changePasswordConfirm')}
                  autoComplete="confirm-password"
                />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
                >
                  <Save size={15} /> {t('common.save')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChangePassword(false)
                    setCurrentPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setChangePasswordError('')
                    setChangePasswordSuccess(false)
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <X size={15} /> {t('common.cancel')}
                </button>
              </div>
              {changePasswordError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                  {changePasswordError}
                </p>
              )}
              {changePasswordSuccess && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                  {t('settings.changePasswordSuccess')}
                </p>
              )}
            </form>
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Bell size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.notifications')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {preferences.notifications ? t('settings.notificationsOn') : t('settings.notificationsOff')}
              </div>
            </div>
          </div>
          <Toggle
            checked={preferences.notifications}
            onChange={(value) => updatePreference('notifications', value)}
            label={t('settings.toggleNotifications')}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Moon size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.darkMode')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {preferences.darkMode ? t('settings.darkModeOn') : t('settings.darkModeOff')}
              </div>
            </div>
          </div>
          <Toggle
            checked={preferences.darkMode}
            onChange={(value) => updatePreference('darkMode', value)}
            label={t('settings.toggleDarkMode')}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Globe size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.language')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t('settings.appLanguage')}</div>
            </div>
          </div>
          <select
            value={language}
            onChange={(e) => {
              const value = e.target.value as 'en' | 'ur'
              setLanguage(value)
              updatePreference('language', value)
            }}
            aria-label={t('settings.selectLanguage')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="en">{t('settings.langEnglish')}</option>
            <option value="ur">{t('settings.langUrdu')}</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Speaker size={18} />
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t('settings.sound')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {preferences.sound ? t('settings.soundOn') : t('settings.soundOff')}
              </div>
            </div>
            <Toggle
              checked={preferences.sound}
              onChange={(value) => toggleSound(value)}
              label={t('settings.toggleSound')}
            />
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-4 py-3 text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-500/40 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-500/10"
      >
        {loggingOut ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
        {loggingOut ? t('common.loggingOut') : t('common.logout')}
      </button>
    </div>
  )
}
