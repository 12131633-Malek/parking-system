import { Link } from 'react-router'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-content">
        <Link to="/" className="brand" aria-label="SmartPark home">
          <span className="brand-mark" aria-hidden="true">
            P<span className="brand-dot" />
          </span>
          <span>
            Smart<span className="brand-accent">Park</span>
          </span>
        </Link>
        <p>Less searching. More arriving.</p>
        <span className="footer-note">
          Smart Parking System · University project
        </span>
      </div>
    </footer>
  )
}

export default Footer
