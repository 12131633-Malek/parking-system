const previewSpaces = [
  { id: 'A1', occupied: false },
  { id: 'A2', occupied: true },
  { id: 'A3', occupied: false },
  { id: 'A4', occupied: true },
  { id: 'A5', occupied: true },
  { id: 'A6', occupied: false },
  { id: 'A7', occupied: true },
  { id: 'A8', occupied: false },
]

function ParkingPreview() {
  return (
    <figure className="parking-preview" aria-labelledby="preview-caption">
      <div className="preview-heading">
        <span className="section-label">A SPACE FOR YOUR DAY</span>
        <span className="preview-badge">Sample layout</span>
      </div>

      <div
        className="parking-layout"
        role="img"
        aria-label="Example parking layout with eight numbered spaces, some empty and some occupied by cars. This is not live availability."
      >
        <div className="lot-topline">
          <span>ZONE A</span>
          <span className="lot-symbol">P</span>
        </div>
        <div className="parking-row">
          {previewSpaces.slice(0, 4).map((space) => (
            <div
              key={space.id}
              className={'preview-space ' + (space.occupied ? 'is-occupied' : 'is-available')}
            >
              <span className="space-label">{space.id}</span>
              {space.occupied
                ? <span className="car" />
                : <span className="empty-space-mark">+</span>}
            </div>
          ))}
        </div>

        <div className="driving-lane">
          <span>ENTRY</span>
          <span className="lane-line" />
          <span className="lane-arrow">→</span>
          <span>ONE WAY</span>
        </div>

        <div className="parking-row bottom-row">
          {previewSpaces.slice(4).map((space) => (
            <div
              key={space.id}
              className={'preview-space ' + (space.occupied ? 'is-occupied' : 'is-available')}
            >
              <span className="space-label">{space.id}</span>
              {space.occupied
                ? <span className="car" />
                : <span className="empty-space-mark">+</span>}
            </div>
          ))}
        </div>
        <div className="lot-bottomline">
          <span className="planter" />
          <span>ROOM TO ARRIVE.</span>
          <span className="planter" />
        </div>
      </div>

      <figcaption id="preview-caption" className="preview-caption">
        <span className="preview-legend">
          <span><i className="legend-dot available-dot" /> Available</span>
          <span><i className="legend-dot occupied-dot" /> Occupied</span>
        </span>
        <span className="illustration-note">Illustration only</span>
      </figcaption>
    </figure>
  )
}

export default ParkingPreview
