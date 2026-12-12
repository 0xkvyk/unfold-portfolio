'use client'

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from 'react'
import { DRAFT_NOTE, SECTIONS, sectionById } from '../content/portfolio'
import {
  closePanels,
  getBridge,
  openSection,
  patchBridge,
  selectTarget,
  sendCommand,
  subscribeBridge,
  toggleMenu,
} from './world/flight/flightBridge'
import { isSpace, keyAction } from './world/flight/launchInput'
import { ZONES, zoneById } from './world/flight/zones'

const INK = '#2b3a33'
const PAPER = '#FBFAF6'
const GREEN = '#426B52'

const card: CSSProperties = {
  position: 'fixed',
  right: 16,
  top: 64,
  zIndex: 20,
  width: 'min(440px, calc(100vw - 32px))',
  maxHeight: 'calc(100vh - 88px)',
  overflowY: 'auto',
  boxSizing: 'border-box',
  padding: '18px 20px',
  borderRadius: 10,
  background: PAPER,
  color: INK,
  boxShadow: '0 14px 40px rgba(0, 0, 0, 0.25)',
  font: '14px/1.5 system-ui, sans-serif',
  transformOrigin: '50% 0',
  animation: 'unfold-open 0.55s ease-out',
}

const pill: CSSProperties = {
  border: `1px solid ${INK}`,
  borderRadius: 999,
  background: 'rgba(255, 253, 247, 0.95)',
  color: INK,
  font: '600 13px system-ui, sans-serif',
  padding: '7px 14px',
  cursor: 'pointer',
}

const dark: CSSProperties = { ...pill, background: INK, color: '#fff', fontSize: 15, padding: '11px 22px' }

const small: CSSProperties = {
  position: 'fixed',
  left: 12,
  top: 12,
  zIndex: 10,
  width: 'min(300px, calc(100vw - 150px))',
  boxSizing: 'border-box',
  padding: '12px 14px',
  borderRadius: 10,
  background: 'rgba(255, 253, 247, 0.94)',
  color: INK,
  font: '13px/1.45 system-ui, sans-serif',
}

const srOnly: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
}

const KEYFRAMES = `
@keyframes unfold-open {
  from { transform: perspective(900px) rotateX(-82deg); opacity: 0; }
  to { transform: perspective(900px) rotateX(0deg); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  [role='dialog'], nav { animation: none !important; }
}
`

let held = false

function pressLaunch() {
  const state = getBridge()
  if (!state.target || state.phase !== 'ready' || held) return
  held = true
  sendCommand('charge')
}

function releaseLaunch() {
  if (!held) return
  held = false
  sendCommand('release')
}

function restart() {
  held = false
  sendCommand('restart')
  patchBridge({ phase: 'ready', target: null, openId: null, menuOpen: false, progress: 0 })
}

export default function PortfolioOverlay() {
  const ui = useSyncExternalStore(subscribeBridge, getBridge, getBridge)
  const closeButton = useRef<HTMLButtonElement>(null)

  const section = sectionById(ui.openId)
  const zone = zoneById(ui.target)
  const panelOpen = section !== null || ui.menuOpen
  const choosing = ui.phase === 'ready' || ui.phase === 'charging'

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      const action = keyAction(event.key, event.repeat, getBridge())
      if (!action) return

      event.preventDefault()
      if (action.kind === 'close') closePanels()
      else if (action.kind === 'select') selectTarget(action.id)
      else pressLaunch()
    }

    const onUp = (event: KeyboardEvent) => {
      if (!isSpace(event.key) || !held) return
      event.preventDefault()
      releaseLaunch()
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', releaseLaunch)

    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', releaseLaunch)
    }
  }, [])

  useEffect(() => {
    if (section) closeButton.current?.focus()
  }, [section])

  let announcement = ''
  if (section) announcement = `${section.title} is open.`
  else if (ui.phase === 'flying' && zone) announcement = `Gliding to the ${zone.place}.`
  else if (zone && choosing) announcement = `${zone.place} chosen. Hold the launch button, then release.`

  return (
    <>
      <style>{KEYFRAMES}</style>

      <div role="status" aria-live="polite" style={srOnly}>
        {announcement}
      </div>

      {choosing && !panelOpen && (
        <div style={small}>
          <div style={{ font: '700 11px system-ui, sans-serif', letterSpacing: '0.16em', color: GREEN }}>
            UNFOLD · HALLSTATT
          </div>
          <div style={{ margin: '4px 0 8px' }}>
            Choose where to land. Press 1 to 4, use the arrow keys, or click a place on the map.
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {ZONES.map((z, i) => {
              const item = sectionById(z.id)
              const chosen = ui.target === z.id

              return (
                <button
                  key={z.id}
                  type="button"
                  aria-pressed={chosen}
                  disabled={ui.phase !== 'ready'}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectTarget(z.id)}
                  style={{
                    textAlign: 'left',
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: `1px solid ${chosen ? (item?.accent ?? INK) : '#e4ded1'}`,
                    borderLeft: `5px solid ${item?.accent ?? INK}`,
                    background: chosen ? '#fff' : 'rgba(255,255,255,0.6)',
                    color: INK,
                    cursor: 'pointer',
                    font: '13px/1.35 system-ui, sans-serif',
                  }}
                >
                  <strong>
                    {i + 1}. {z.place}
                  </strong>
                  <span style={{ opacity: 0.7 }}> · {item?.title}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {ui.phase === 'flying' && zone && !panelOpen && (
        <div style={small}>
          <div>
            Gliding to the <strong>{zone.place}</strong>
          </div>
          <div
            style={{ height: 5, margin: '8px 0', borderRadius: 3, background: '#e4ded1', overflow: 'hidden' }}
            aria-hidden="true"
          >
            <div style={{ width: `${ui.progress * 100}%`, height: '100%', background: GREEN }} />
          </div>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={restart} style={pill}>
            Restart
          </button>
        </div>
      )}

      <button
        type="button"
        aria-expanded={ui.menuOpen}
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggleMenu}
        style={{ ...pill, position: 'fixed', right: 16, top: 16, zIndex: 21 }}
      >
        Portfolio menu
      </button>

      {ui.menuOpen && (
        <nav aria-label="Portfolio sections" style={{ ...card, width: 'min(320px, calc(100vw - 32px))' }}>
          <div style={{ font: '700 11px system-ui, sans-serif', letterSpacing: '0.14em', color: GREEN }}>
            KEVIN LAW
          </div>
          <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 8 }}>
            {SECTIONS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => openSection(item.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 12px',
                    border: '1px solid #e4ded1',
                    borderLeft: `5px solid ${item.accent}`,
                    borderRadius: 8,
                    background: '#fff',
                    color: INK,
                    cursor: 'pointer',
                    font: '14px/1.4 system-ui, sans-serif',
                  }}
                >
                  <strong>{item.title}</strong>
                  <br />
                  <span style={{ fontSize: 12, opacity: 0.7 }}>{item.kicker}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {section && (
        <div
          role="dialog"
          aria-labelledby="portfolio-title"
          style={{ ...card, borderTop: `6px solid ${section.accent}` }}
        >
          <div
            style={{
              font: '700 11px system-ui, sans-serif',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: section.accent,
            }}
          >
            {section.kicker}
          </div>
          <h2 id="portfolio-title" style={{ margin: '4px 0 6px', fontSize: 22, lineHeight: 1.2 }}>
            {section.title}
          </h2>
          <p style={{ margin: '0 0 14px', opacity: 0.85 }}>{section.intro}</p>

          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {section.items.map((item) => (
              <li
                key={item.title}
                style={{ border: '1px solid #e4ded1', borderRadius: 8, padding: '10px 12px', background: '#fff' }}
              >
                <h3 style={{ margin: '0 0 2px', fontSize: 15 }}>{item.title}</h3>
                <p style={{ margin: 0, color: '#4a4740' }}>{item.text}</p>
                {item.link && (
                  <a
                    href={item.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-block', marginTop: 6, color: GREEN, fontWeight: 600 }}
                  >
                    {item.link.label}
                  </a>
                )}
                {item.note && (
                  <p style={{ margin: '6px 0 0', fontSize: 12, fontStyle: 'italic', opacity: 0.65 }}>{item.note}</p>
                )}
              </li>
            ))}
          </ul>

          <p style={{ margin: '14px 0 10px', fontSize: 12, opacity: 0.6 }}>{DRAFT_NOTE}</p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              ref={closeButton}
              type="button"
              onClick={closePanels}
              style={{ ...pill, background: INK, color: '#fff' }}
            >
              Close
            </button>
            {ui.phase === 'landed' && (
              <button type="button" onClick={restart} style={pill}>
                Launch again
              </button>
            )}
          </div>
        </div>
      )}

      {choosing && !panelOpen && (
        <div style={{ position: 'fixed', left: 0, right: 0, bottom: 28, zIndex: 15, textAlign: 'center' }}>
          <button
            type="button"
            disabled={!ui.target}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              pressLaunch()
            }}
            onPointerUp={releaseLaunch}
            onPointerCancel={releaseLaunch}
            onLostPointerCapture={releaseLaunch}
            onContextMenu={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            style={{ ...dark, opacity: ui.target ? 1 : 0.55, cursor: ui.target ? 'pointer' : 'default', touchAction: 'none' }}
          >
            {zone ? `Hold to pull back, release to launch to the ${zone.place}` : 'Choose a place first'}
          </button>
          {zone && <div style={{ marginTop: 6, font: '12px system-ui, sans-serif', color: INK }}>or hold Space</div>}
        </div>
      )}

      {ui.phase === 'landed' && !panelOpen && (
        <div style={{ position: 'fixed', left: 0, right: 0, bottom: 28, zIndex: 15, textAlign: 'center' }}>
          <button type="button" onClick={restart} style={dark}>
            Launch again from the cliff
          </button>
        </div>
      )}
    </>
  )
}
