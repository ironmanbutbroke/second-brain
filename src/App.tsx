import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Concierge } from './ai/Concierge'
import { UndoToast } from './ui/UndoToast'

// Rooms load on demand so the Hall opens fast on a tablet.
const Hall = lazy(() => import('./rooms/Hall'))
const StudyRoom = lazy(() => import('./rooms/StudyRoom'))
const ClinicRoom = lazy(() => import('./rooms/ClinicRoom'))
const WorkRoom = lazy(() => import('./rooms/WorkRoom'))
const TodoRoom = lazy(() => import('./rooms/TodoRoom'))
const PlanningRoom = lazy(() => import('./rooms/PlanningRoom'))
const GymRoom = lazy(() => import('./rooms/GymRoom'))
const GalleryRoom = lazy(() => import('./rooms/GalleryRoom'))
const DreamsRoom = lazy(() => import('./rooms/DreamsRoom'))
const StudioRoom = lazy(() => import('./rooms/StudioRoom'))
const UtilityRoom = lazy(() => import('./rooms/UtilityRoom'))
const SettingsRoom = lazy(() => import('./rooms/SettingsRoom'))

const Loading = () => (
  <div className="grid min-h-[60vh] place-items-center">
    <span className="candle-flicker text-3xl">🕯️</span>
  </div>
)

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Hall />} />
          <Route path="/study" element={<StudyRoom />} />
          <Route path="/clinic" element={<ClinicRoom />} />
          <Route path="/work" element={<WorkRoom />} />
          <Route path="/todo" element={<TodoRoom />} />
          <Route path="/planning" element={<PlanningRoom />} />
          <Route path="/gym" element={<GymRoom />} />
          <Route path="/gallery" element={<GalleryRoom />} />
          <Route path="/dreams" element={<DreamsRoom />} />
          <Route path="/studio" element={<StudioRoom />} />
          <Route path="/utility" element={<UtilityRoom />} />
          <Route path="/settings" element={<SettingsRoom />} />
          <Route path="*" element={<Hall />} />
        </Routes>
      </Suspense>
      <Concierge />
      <UndoToast />
    </HashRouter>
  )
}
