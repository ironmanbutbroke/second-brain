import { useEffect, useState } from 'react'
import type { TabDef } from './Tabs'

const storageKey = (roomId: string) => `house:tab:${roomId}`

/**
 * Pre-set which tab a room should open on. Search results use this: the room
 * is lazy-loaded, so writing the choice before navigating means `useRoomTab`
 * picks it up on mount and you land on the tab holding the thing you searched.
 */
export const setRoomTab = (roomId: string, tab: string) =>
  localStorage.setItem(storageKey(roomId), tab)

/** Remembers the tab you were last on in each room. */
export const useRoomTab = (roomId: string, tabs: TabDef[]): [string, (id: string) => void] => {
  const [active, setActive] = useState<string>(() => {
    const saved = localStorage.getItem(storageKey(roomId))
    return saved && tabs.some((t) => t.id === saved) ? saved : tabs[0].id
  })

  useEffect(() => {
    localStorage.setItem(storageKey(roomId), active)
  }, [roomId, active])

  return [active, setActive]
}
