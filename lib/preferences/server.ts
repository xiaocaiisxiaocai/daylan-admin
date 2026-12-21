import 'server-only'

import { cookies } from 'next/headers'

import { parsePreferences, PREFERENCES_COOKIE } from './config'

export async function getPreferences() {
  const cookieStore = await cookies()
  return parsePreferences(cookieStore.get(PREFERENCES_COOKIE)?.value)
}
