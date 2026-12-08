import { Link, NavLink } from 'react-router'

function Navbar({ isSignedIn, onSignOut }) {
  return (
    <header className="site-header">
      <div className="container navbar">
        <Link to="/" className="brand" aria-label="SmartPark home">
          <span className="brand-mark" aria-hidden="true">
            P<span className="brand-dot" />
          </span>
          <span>
            Smart<span className="brand-accent">Park</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/parking"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Parking map
          </NavLink>
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Dashboard
          </NavLink>
          <NavLink to="/admin" className="nav-link">
            Admin
          </NavLink>
        </nav>

        <div className="nav-auth">
          {isSignedIn ? (
            <button type="button" className="button button-small nav-sign-out" onClick={onSignOut}>
              Sign out
            </button>
          ) : (
            <>
              <NavLink to="/login" className="nav-link login-link">
                Login
              </NavLink>
              <Link to="/signup" className="button button-small button-primary">
                Sign up <span aria-hidden="true">→</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
