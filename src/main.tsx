import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { gcPhotos } from './lib/photos'
import { useGallery } from './store/gallery'
import { useStudy } from './store/study'
import { useGym } from './store/gym'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

/**
 * Deleting a photo only drops its reference so Undo can restore it. Sweep the
 * blobs nothing points at any more, once at startup — long after any undo
 * window from the previous session has closed.
 */
setTimeout(() => {
  const referenced = new Set<string>()
  for (const p of useGallery.getState().photos) referenced.add(p.id)
  for (const c of useStudy.getState().courses) if (c.coverPhotoId) referenced.add(c.coverPhotoId)
  for (const r of useStudy.getState().readings) if (r.coverPhotoId) referenced.add(r.coverPhotoId)
  for (const e of useGym.getState().exercises) if (e.photoId) referenced.add(e.photoId)
  void gcPhotos(referenced)
}, 4000)
