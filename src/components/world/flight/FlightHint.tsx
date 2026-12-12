export default function FlightHint() {
  return (
    <div
      style={{
        position: 'fixed',
        left: 12,
        top: 12,
        zIndex: 10,
        padding: '8px 12px',
        borderRadius: 8,
        background: 'rgba(255, 253, 247, 0.92)',
        color: '#2b3a33',
        font: '13px/1.4 system-ui, sans-serif',
        pointerEvents: 'none',
      }}
    >
      Arrow keys or WASD to steer. Up climbs, down dives. Remove ?fly from the address to return to the orbit view.
    </div>
  )
}
