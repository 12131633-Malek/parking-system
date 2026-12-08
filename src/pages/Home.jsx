import { Link } from 'react-router'
import SectionLink from '../components/SectionLink'

const steps = [
  {
    number: '01',
    title: 'Check availability',
    description: 'View live parking spaces and choose your spot.',
  },
  {
    number: '02',
    title: 'Book your space',
    description: 'Select an available space, add your vehicle details, and confirm your reservation.',
  },
  {
    number: '03',
    title: 'Park and enjoy',
    description: 'Arrive at your reserved time, park in your chosen space, and enjoy your day.',
  },
]

function Home() {
  return (
    <main id="main-content">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="status-dot" />
              A little planning. A better arrival.
            </span>
            <h1 id="hero-title">
              Find your space.<br />
              <span>Get on with<br />your day.</span>
            </h1>
            <p className="hero-description">
              Parking should be the easy part. Plan your visit, choose a space,
              and arrive with one less thing on your mind.
            </p>
            <div className="hero-actions">
              <Link to="/parking" className="button button-primary">
                View parking spaces <span aria-hidden="true">↗</span>
              </Link>
              <SectionLink target="how-it-works" className="text-link">
                How it works <span aria-hidden="true">↓</span>
              </SectionLink>
            </div>
            <p className="hero-note">
              <span className="check-mark" aria-hidden="true">✓</span>
              One facility. Simple booking. Your chosen space.
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="container how-section" aria-labelledby="how-title">
        <div className="section-heading">
          <div>
            <span className="section-label">HOW IT WORKS</span>
            <h2 id="how-title">Park with a plan.</h2>
          </div>
          <p>
            A simple journey from picking a time<br className="desktop-break" />
            to finding your place.
          </p>
        </div>

        <ol className="steps-list">
          {steps.map((step) => (
            <li key={step.number} className="step">
              <span className="step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}

export default Home
