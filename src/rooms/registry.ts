export type RoomId =
  | 'study'
  | 'work'
  | 'todo'
  | 'planning'
  | 'gym'
  | 'gallery'
  | 'dreams'
  | 'studio'
  | 'utility'
  | 'settings'

export interface RoomDef {
  id: RoomId
  path: string
  name: string
  tagline: string
  icon: string
  /** room accent color (hex) */
  accent: string
}

export const ROOMS: RoomDef[] = [
  { id: 'study', path: '/study', name: 'Study & Library', tagline: 'sessions, reading, rabbit holes', icon: '📚', accent: '#8b93e8' },
  { id: 'work', path: '/work', name: 'The Workshop', tagline: 'projects & progress', icon: '🛠️', accent: '#e0823f' },
  { id: 'todo', path: '/todo', name: 'To-Do Room', tagline: 'today’s tasks', icon: '✅', accent: '#84c284' },
  { id: 'planning', path: '/planning', name: 'Planning Room', tagline: 'plans & habits', icon: '🗓️', accent: '#64b5c9' },
  { id: 'gym', path: '/gym', name: 'Gym Room', tagline: 'course & weights', icon: '🏋️', accent: '#d95d5d' },
  { id: 'gallery', path: '/gallery', name: 'Vibes Gallery', tagline: 'pictures of the life you want', icon: '🖼️', accent: '#d97ba8' },
  { id: 'dreams', path: '/dreams', name: 'Trophy Room', tagline: 'future achievements', icon: '🏆', accent: '#e5b84b' },
  { id: 'studio', path: '/studio', name: 'CV & Portfolio', tagline: 'who you are on paper', icon: '💼', accent: '#9a7bd9' },
  { id: 'utility', path: '/utility', name: 'Utility Room', tagline: 'reminders & money', icon: '🔔', accent: '#6ea8d9' },
  { id: 'settings', path: '/settings', name: 'Keys & Backups', tagline: 'the house’s locks', icon: '🗝️', accent: '#8d8d8d' },
]

export const roomById = (id: RoomId): RoomDef => ROOMS.find((r) => r.id === id)!

/** Rooms shown as doors in the Hall (settings is a small side door) */
export const HALL_DOORS = ROOMS.filter((r) => r.id !== 'settings')
