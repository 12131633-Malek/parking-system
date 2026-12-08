import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import AuthForm from './components/AuthForm'
import SectionLink from './components/SectionLink'
import ParkingMap from './pages/ParkingMap'
import BookingReview from './pages/BookingReview'
import BookingConfirmation from './pages/BookingConfirmation'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import { areVehiclePlatesEqual, getVehiclePlateError, normalizeVehiclePlate } from './utils/vehiclePlate'
import { createPasswordCredential, matchesPassword } from './utils/password'
import { findConflictingReservation, findOverlappingReservation, getBookingStartError, getPeriodError } from './utils/booking'
import { cancelOpenReservation, getSpaceRemovalError } from './utils/admin'
import { defaultVisitDate, initialReservations, parkingSpaces } from './data/mockData'
import './App.css'

const sessionKey = 'smartpark:session'

function loadSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey))
    if (Array.isArray(saved?.accounts) && Array.isArray(saved?.reservations)) {
      return { ...saved, spaces: Array.isArray(saved.spaces) ? saved.spaces : parkingSpaces }
    }
  } catch {
    // The demo can also run in memory when browser storage is unavailable.
  }
  return { accounts: [], reservations: initialReservations, spaces: parkingSpaces, activeAccountEmail: null }
}

function App() {
  const navigate = useNavigate()
  const { hash, key } = useLocation()
  const isAdminRoute = useMatch('/admin/*')
  const [bookingDraft, setBookingDraft] = useState({
    date: defaultVisitDate,
    startTime: '10:00',
    endTime: '11:00',
    spaceId: null,
  })

  const [session, setSession] = useState(loadSession)
  const [adminUnlocked, setAdminUnlocked] = useState(false)
  const { accounts, reservations, spaces, activeAccountEmail, adminCredential } = session
  const activeAccount = accounts.find((account) => account.email === activeAccountEmail && account.passwordCredential)
  const myReservations = activeAccount
    ? reservations.filter((reservation) => reservation.email === activeAccountEmail)
    : []
  const overlappingReservation = findOverlappingReservation(bookingDraft, myReservations)

  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    if (!target) return

    if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView()
  }, [hash, key])

  useEffect(() => {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(session))
    } catch {
      // Keep the current state in memory if browser storage is unavailable.
    }
  }, [session])

  function handleCancelReservation(id) {
    setSession((current) => ({
      ...current,
      reservations: current.reservations.map((reservation) => (
        current.activeAccountEmail && reservation.id === id && reservation.email === current.activeAccountEmail && reservation.status === 'reserved'
        ? { ...reservation, status: 'cancelled' }
        : reservation
      )),
    }))
  }

  function handleAdminCancellation(id) {
    if (!adminUnlocked) return
    const now = new Date()
    setSession((current) => ({
      ...current,
      reservations: cancelOpenReservation(current.reservations, id, now),
    }))
  }

  async function unlockAdmin(password, signal) {
    if (password.length < 8) return 'Use at least 8 characters for the admin password.'

    if (adminCredential) {
      if (!(await matchesPassword(password, adminCredential))) return 'Incorrect admin password.'
    } else {
      const credential = await createPasswordCredential(password)
      if (signal.aborted) return
      setSession((current) => ({ ...current, adminCredential: credential }))
    }

    if (!signal.aborted) setAdminUnlocked(true)
  }

  function addSpace(input) {
    if (!adminUnlocked) return 'Unlock administration to add a space.'

    const id = input.trim().toUpperCase()
    if (!/^[AB][1-9]\d*$/.test(id)) return 'Enter a space ID in row A or B, such as A9 or B12.'
    if (spaces.some((space) => space.id === id)) return `Space ${id} already exists.`

    const space = { id, row: id[0] }
    setSession((current) => {
      if (current.spaces.some((saved) => saved.id === id)) return current
      const sorted = [...current.spaces, space].sort((first, second) => first.id.localeCompare(second.id, undefined, { numeric: true }))
      return { ...current, spaces: sorted }
    })
  }

  function removeSpace(id) {
    if (!adminUnlocked) return 'Unlock administration to remove a space.'
    const now = new Date()
    const error = getSpaceRemovalError(id, reservations, now)
    if (error) return error

    setSession((current) => {
      if (getSpaceRemovalError(id, current.reservations, now)) return current
      return { ...current, spaces: current.spaces.filter((space) => space.id !== id) }
    })
    setBookingDraft((current) => current.spaceId === id ? { ...current, spaceId: null } : current)
  }

  async function resetUserPassword(email, password, signal) {
    if (!adminUnlocked) return 'Unlock administration to reset a password.'
    if (!accounts.some((account) => account.email === email)) return 'This user account could not be found.'
    if (password.length < 8) return 'Use at least 8 characters for the new password.'

    const passwordCredential = await createPasswordCredential(password)
    if (signal.aborted) return

    setSession((current) => ({
      ...current,
      accounts: current.accounts.map((account) => account.email === email ? { ...account, passwordCredential } : account),
      activeAccountEmail: current.activeAccountEmail === email ? null : current.activeAccountEmail,
    }))
    if (activeAccountEmail === email) setBookingDraft((current) => ({ ...current, spaceId: null }))
  }

  function handleSignOut() {
    setSession((current) => ({ ...current, activeAccountEmail: null }))
    setBookingDraft((current) => ({ ...current, spaceId: null }))
    navigate('/login', { replace: true })
  }

  async function handleSignUp({ name, email: submittedEmail, vehiclePlate, password }, signal) {
    const plateError = getVehiclePlateError(vehiclePlate)
    if (plateError) return { error: plateError }
    if (password.length < 8) return { error: 'Use at least 8 characters for your password.' }

    const email = submittedEmail.trim().toLowerCase()
    if (accounts.some((account) => account.email === email)) {
      return { error: 'An account already exists for this email. Log in to continue.' }
    }
    if (accounts.some((account) => areVehiclePlatesEqual(account.vehiclePlate, vehiclePlate))) {
      return { error: 'This vehicle plate is already registered to another account.' }
    }

    const account = {
      name: name.trim(),
      email,
      vehiclePlate: normalizeVehiclePlate(vehiclePlate),
      passwordCredential: await createPasswordCredential(password),
    }
    if (signal.aborted) return

    setSession((current) => ({
      ...current,
      accounts: [...current.accounts, account],
      activeAccountEmail: email,
    }))
  }

  async function handleLogin({ email: submittedEmail, vehiclePlate, password, setPassword }, signal) {
    const email = submittedEmail.trim().toLowerCase()
    const account = accounts.find((saved) => saved.email === email)
    if (!account) return { error: 'No account found for this email. Sign up first.' }

    const plateError = getVehiclePlateError(vehiclePlate)
    if (plateError) return { error: plateError }
    if (!areVehiclePlatesEqual(account.vehiclePlate, vehiclePlate)) {
      return { error: 'Enter the vehicle plate you registered with this account.' }
    }

    let passwordCredential = account.passwordCredential
    if (passwordCredential) {
      if (setPassword) return { error: 'This account already has a password. Enter it to log in.' }
      if (!(await matchesPassword(password, passwordCredential))) {
        return { error: 'Incorrect password.' }
      }
    } else {
      if (!setPassword) return { needsPasswordSetup: true }
      if (password.length < 8) return { error: 'Use at least 8 characters for your password.', needsPasswordSetup: true }
      passwordCredential = await createPasswordCredential(password)
    }
    if (signal.aborted) return

    setSession((current) => ({
      ...current,
      accounts: setPassword
        ? current.accounts.map((saved) => saved === account ? { ...saved, passwordCredential } : saved)
        : current.accounts,
      activeAccountEmail: email,
    }))
  }

  function handleConfirmReservation(vehiclePlate) {
    if (!activeAccount) return 'Sign in to confirm your reservation.'
    if (!spaces.some((space) => space.id === bookingDraft.spaceId)) return 'Choose an available parking space on the map to continue.'
    const error = getPeriodError(bookingDraft) || getBookingStartError(bookingDraft) || getVehiclePlateError(vehiclePlate)
    if (error) return error
    if (overlappingReservation) return 'You already have a reservation that overlaps this visit. Choose a different time.'
    if (findConflictingReservation(bookingDraft.spaceId, bookingDraft, reservations)) {
      return 'This space is no longer available. Please choose another space on the map.'
    }

    const reservation = {
      ...bookingDraft,
      name: activeAccount.name,
      email: activeAccount.email,
      vehiclePlate: normalizeVehiclePlate(vehiclePlate),
      id: 'SP-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      status: 'reserved',
    }
    setSession((current) => ({ ...current, reservations: [...current.reservations, reservation] }))
    setBookingDraft((current) => ({ ...current, spaceId: null }))
    navigate('/booking/' + reservation.id, { replace: true })
    return ''
  }

  return (
    <>
      <SectionLink className="skip-link" target="main-content">Skip to content</SectionLink>
      {!isAdminRoute && <Navbar isSignedIn={Boolean(activeAccount)} onSignOut={handleSignOut} />}

      <Routes>
        <Route
          path="/admin/*"
          element={
            <AdminDashboard
              adminAccess={{ configured: Boolean(adminCredential), unlocked: adminUnlocked, onUnlock: unlockAdmin, onLock: () => setAdminUnlocked(false) }}
              accounts={accounts}
              parkingSpaces={spaces}
              reservations={reservations}
              onAddSpace={addSpace}
              onRemoveSpace={removeSpace}
              onResetPassword={resetUserPassword}
              onCancel={handleAdminCancellation}
            />
          }
        />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthForm key="login" mode="login" onAccountSubmit={handleLogin} />} />
        <Route path="/signup" element={<AuthForm key="signup" mode="signup" onAccountSubmit={handleSignUp} />} />
        <Route
          path="/dashboard"
          element={activeAccount
            ? <Dashboard key={activeAccount.email} account={activeAccount} reservations={myReservations} />
            : <Navigate to="/login" replace />}
        />

        <Route
          path="/parking"
          element={
            <ParkingMap
              draft={bookingDraft}
              onDraftChange={setBookingDraft}
              parkingSpaces={spaces}
              reservations={reservations}
              isSignedIn={Boolean(activeAccount)}
              overlappingReservation={overlappingReservation}
            />
          }
        />

        <Route
          path="/booking/review"
          element={bookingDraft.spaceId && !activeAccount
            ? <Navigate to="/login" state={{ from: '/booking' }} replace />
            : <BookingReview draft={bookingDraft} account={activeAccount} overlappingReservation={overlappingReservation} onConfirm={handleConfirmReservation} />}
        />
        <Route
          path="/booking/:bookingId?"
          element={<BookingConfirmation reservations={myReservations} onCancel={handleCancelReservation} />}
        />

        <Route
          path="*"
          element={
            <main id="main-content" className="container coming-soon">
              <span className="section-label">PAGE NOT FOUND</span>
              <h1>Let’s get you back on track.</h1>
              <p>This page doesn’t exist. Head home to find your way.</p>
              <Link to="/" className="button button-primary">
                Back to home <span aria-hidden="true">↗</span>
              </Link>
            </main>
          }
        />
      </Routes>

      {!isAdminRoute && <Footer />}
    </>
  )
}

export default App
