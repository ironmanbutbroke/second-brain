export type RoomId =
  | 'study'
  | 'clinic'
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
  /** the room's own light — a background wash layered over the page */
  atmosphere?: string
  /** renders as a frosted glass office door in the Hall instead of a card */
  door?: 'frosted'
}

export const ROOMS: RoomDef[] = [
  {
    id: 'study',
    path: '/study',
    name: 'Study & Library',
    tagline: 'sessions, reading, rabbit holes',
    icon: '📚',
    accent: '#8b93e8',
    // dim and papery, like a reading lamp on old paper
    atmosphere:
      'radial-gradient(900px 500px at 20% -5%, rgba(139,147,232,0.10), transparent 62%), radial-gradient(700px 420px at 95% 20%, rgba(200,170,120,0.05), transparent 60%)',
  },
  {
    id: 'clinic',
    path: '/clinic',
    name: 'Diagnostics',
    tagline: 'differentials, cards, drugs',
    icon: '🩺',
    accent: '#4bb3c4',
    // cold fluorescent hospital light
    atmosphere:
      'linear-gradient(180deg, rgba(75,179,196,0.09), transparent 38%), radial-gradient(1000px 420px at 50% -8%, rgba(180,230,240,0.08), transparent 65%)',
    door: 'frosted',
  },
  {
    id: 'work',
    path: '/work',
    name: 'The Workshop',
    tagline: 'projects & progress',
    icon: '🛠️',
    accent: '#e0823f',
    atmosphere:
      'radial-gradient(800px 480px at 85% 0%, rgba(224,130,63,0.11), transparent 60%)',
  },
  {
    id: 'todo',
    path: '/todo',
    name: 'To-Do Room',
    tagline: 'today’s tasks',
    icon: '✅',
    accent: '#84c284',
    atmosphere: 'radial-gradient(800px 420px at 50% -6%, rgba(132,194,132,0.08), transparent 62%)',
  },
  {
    id: 'planning',
    path: '/planning',
    name: 'Planning Room',
    tagline: 'plans & habits',
    icon: '🗓️',
    accent: '#64b5c9',
    atmosphere: 'radial-gradient(900px 460px at 30% -5%, rgba(100,181,201,0.09), transparent 62%)',
  },
  {
    id: 'gym',
    path: '/gym',
    name: 'Gym Room',
    tagline: 'course & weights',
    icon: '🏋️',
    accent: '#d95d5d',
    // warm and hard, a lit platform
    atmosphere:
      'radial-gradient(700px 380px at 50% -4%, rgba(217,93,93,0.13), transparent 58%), linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.25))',
  },
  {
    id: 'gallery',
    path: '/gallery',
    name: 'Vibes Gallery',
    tagline: 'pictures of the life you want',
    icon: '🖼️',
    accent: '#d97ba8',
    atmosphere:
      'radial-gradient(1000px 520px at 50% -10%, rgba(217,123,168,0.10), transparent 62%)',
  },
  {
    id: 'dreams',
    path: '/dreams',
    name: 'Trophy Room',
    tagline: 'future achievements',
    icon: '🏆',
    accent: '#e5b84b',
    atmosphere:
      'radial-gradient(800px 460px at 50% -6%, rgba(229,184,75,0.12), transparent 60%)',
  },
  {
    id: 'studio',
    path: '/studio',
    name: 'CV & Portfolio',
    tagline: 'who you are on paper',
    icon: '💼',
    accent: '#9a7bd9',
    atmosphere: 'radial-gradient(900px 440px at 70% -5%, rgba(154,123,217,0.09), transparent 62%)',
  },
  {
    id: 'utility',
    path: '/utility',
    name: 'Utility Room',
    tagline: 'reminders & money',
    icon: '🔔',
    accent: '#6ea8d9',
    atmosphere: 'radial-gradient(800px 420px at 25% -5%, rgba(110,168,217,0.09), transparent 62%)',
  },
  {
    id: 'settings',
    path: '/settings',
    name: 'Keys & Backups',
    tagline: 'the house’s locks',
    icon: '🗝️',
    accent: '#8d8d8d',
  },
]

export const roomById = (id: RoomId): RoomDef => ROOMS.find((r) => r.id === id)!

/** Rooms shown as doors in the Hall (settings is a small side door) */
export const HALL_DOORS = ROOMS.filter((r) => r.id !== 'settings')
