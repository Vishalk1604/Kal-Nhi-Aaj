// ---------------------------------------------------------------------------
// Notification API helpers — the BONUS reminder path (a demo flourish).
// Honest limitation: browser notifications only reliably fire while the tab is
// open; true scheduled push needs a service worker + backend (out of scope).
// So .ics (lib/ics.ts) is the dependable path. (plan.md §10.4)
// ---------------------------------------------------------------------------

export type Permission = NotificationPermission | 'unsupported'

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function currentPermission(): Permission {
  return notificationsSupported() ? Notification.permission : 'unsupported'
}

export async function requestNotificationPermission(): Promise<Permission> {
  if (!notificationsSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

export async function fireNotification(title: string, body: string): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false
  try {
    // Android Chrome only allows notifications through the service worker.
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) await registration.showNotification(title, { body, icon: '/icon-192.png' })
    else new Notification(title, { body, icon: '/icon-192.png' })
    return true
  } catch {
    return false
  }
}

const LEAD_MS = 10 * 60_000
let pending: number | undefined

/** Ping 10 minutes before `at` (or at the moment itself when that is closer).
 *  Works only while this tab stays open. A new plan replaces the old ping. */
export function schedulePing(at: Date, title: string, body: string, now = Date.now()): void {
  window.clearTimeout(pending)
  const untilStart = at.getTime() - now
  if (untilStart <= 0) return
  const delay = untilStart > LEAD_MS ? untilStart - LEAD_MS : untilStart
  pending = window.setTimeout(() => void fireNotification(title, body), delay)
}
