import { useEffect, useState } from 'react'

export function WindowControls() {
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    if (!window.noto) return
    void window.noto.window.isMaximized().then(setIsMaximized)
    return window.noto.window.onMaximizedChanged(setIsMaximized)
  }, [])

  return (
    <div className="app-no-drag flex items-center gap-2">
      <button
        type="button"
        onClick={() => void window.noto?.window.close()}
        aria-label="Close window"
        title="Close"
        className="group flex h-3 w-3 items-center justify-center rounded-full transition-opacity hover:opacity-85"
        style={{ backgroundColor: '#E87582' }}
      />
      <button
        type="button"
        onClick={() => void window.noto?.window.minimize()}
        aria-label="Minimize window"
        title="Minimize"
        className="group flex h-3 w-3 items-center justify-center rounded-full transition-opacity hover:opacity-85"
        style={{ backgroundColor: '#F5CF55' }}
      />
      <button
        type="button"
        onClick={() => void window.noto?.window.toggleMaximize()}
        aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
        title={isMaximized ? 'Restore' : 'Maximize'}
        className="group flex h-3 w-3 items-center justify-center rounded-full transition-opacity hover:opacity-85"
        style={{ backgroundColor: '#76C5A2' }}
      />
    </div>
  )
}
