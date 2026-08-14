import { useActivity } from '../store/activity'
import { useTodos } from '../store/todos'
import { usePlanning } from '../store/planning'
import { useStudy } from '../store/study'
import { useWork } from '../store/work'
import { useGym } from '../store/gym'
import { useDreams } from '../store/dreams'
import { useGallery } from '../store/gallery'
import { useUtility } from '../store/utility'
import { useSettings } from '../store/settings'
import { useMedical } from '../store/medical'
import { useRitual } from '../store/ritual'
import { buildDigest, type HouseDigest } from './digest'

/**
 * A digest that stays honest.
 *
 * `buildDigest()` reads every store through `getState()`, which React cannot
 * see — so a `useMemo(..., [])` around it computes once and then quietly lies
 * forever. This subscribes to each store instead. The subscriptions are the
 * whole point: nothing reads their return values, they just make the component
 * re-render (and so re-read the snapshot) the moment anything changes. Tick a
 * habit in the Hall and the Mirror's numbers move without navigating away.
 */
export const useHouseDigest = (): HouseDigest => {
  useTodos((s) => s.todos)
  usePlanning((s) => s.habits)
  usePlanning((s) => s.plans)
  useStudy((s) => s.sessions)
  useStudy((s) => s.readings)
  useStudy((s) => s.rabbitHoles)
  useStudy((s) => s.courses)
  useStudy((s) => s.exams)
  useWork((s) => s.projects)
  useWork((s) => s.sessions)
  useGym((s) => s.lifts)
  useGym((s) => s.exercises)
  useGym((s) => s.programs)
  useGym((s) => s.meals)
  useDreams((s) => s.goals)
  useGallery((s) => s.photos)
  useUtility((s) => s.reminders)
  useUtility((s) => s.money)
  useUtility((s) => s.currency)
  useMedical((s) => s.cases)
  useMedical((s) => s.cards)
  useMedical((s) => s.refs)
  useRitual((s) => s.days)
  useActivity((s) => s.log)
  useSettings((s) => s.reviewAnswers)

  return buildDigest()
}
