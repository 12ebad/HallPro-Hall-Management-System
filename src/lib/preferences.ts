export type Language = 'en' | 'ur'

export interface ProfileSettings {
  name: string
  phone: string
  photo: string
}

export interface AppPreferences {
  notifications: boolean
  darkMode: boolean
  sound: boolean
  language: Language
}

export const PROFILE_KEY = 'hallpro_profile_v1'
export const PREFERENCES_KEY = 'hallpro_preferences_v1'
export const PROFILE_UPDATED_EVENT = 'hallpro-profile-updated'

export const defaultProfile: ProfileSettings = {
  name: '',
  phone: '',
  photo: '',
}

export const defaultPreferences: AppPreferences = {
  notifications: true,
  darkMode: false,
  sound: true,
  language: 'en',
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function loadProfile(): ProfileSettings {
  if (!canUseStorage()) return { ...defaultProfile }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...defaultProfile }
    const parsed = JSON.parse(raw) as Partial<ProfileSettings>
    return {
      name: typeof parsed.name === 'string' ? parsed.name : defaultProfile.name,
      phone: typeof parsed.phone === 'string' ? parsed.phone : defaultProfile.phone,
      photo: typeof parsed.photo === 'string' ? parsed.photo : defaultProfile.photo,
    }
  } catch {
    return { ...defaultProfile }
  }
}

export function saveProfile(profile: ProfileSettings): void {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // ignore quota errors
  }
}

export function loadPreferences(): AppPreferences {
  if (!canUseStorage()) return { ...defaultPreferences }
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY)
    if (!raw) return { ...defaultPreferences }
    const parsed = JSON.parse(raw) as Partial<AppPreferences>
    return {
      notifications:
        typeof parsed.notifications === 'boolean' ? parsed.notifications : defaultPreferences.notifications,
      darkMode:
        typeof parsed.darkMode === 'boolean' ? parsed.darkMode : defaultPreferences.darkMode,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : defaultPreferences.sound,
      language: parsed.language === 'ur' ? 'ur' : 'en',
    }
  } catch {
    return { ...defaultPreferences }
  }
}

export function savePreferences(preferences: AppPreferences): void {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
  } catch {
    // ignore quota errors
  }
}

export function applyDarkMode(enabled: boolean): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', enabled)
  root.style.colorScheme = enabled ? 'dark' : 'light'
}