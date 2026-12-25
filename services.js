export async function loadPhotos() {
  const response = await fetch('/api/photos', { cache: 'no-store' })
  if (!response.ok) throw new Error('Không thể tải album')
  const { photos } = await response.json()
  if (!Array.isArray(photos)) throw new Error('Album không hợp lệ')
  return photos
}

const applause = new Audio('/applause.wav')
applause.preload = 'auto'
export function prepareApplause() {
  if (!applause.readyState) applause.load()
}
export function playApplause() {
  applause.currentTime = 0
  applause.play().catch(() => {})
}
export function stopApplause() {
  applause.pause()
  applause.currentTime = 0
}
