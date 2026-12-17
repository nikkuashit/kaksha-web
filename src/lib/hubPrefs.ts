import type { HubChannel } from '../services/api/hubApi'

/** The four things a parent can switch. In-app messages are part of "App notifications". */
export const PARENT_CHANNELS: HubChannel[] = ['whatsapp', 'sms', 'voice', 'push']

/** Switched on unless the parent has opted out; an unset choice counts as "may be contacted". */
export function channelIsOn(consents: Record<string, string> | undefined, channel: string): boolean {
  return (consents?.[channel] ?? 'unknown') !== 'opted_out'
}
