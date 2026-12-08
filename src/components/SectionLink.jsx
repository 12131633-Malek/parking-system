import { Link, useLocation } from 'react-router'

function SectionLink({ target, className, children }) {
  const { pathname, search, state } = useLocation()

  return (
    <Link to={{ pathname, search, hash: '#' + target }} state={state} className={className}>
      {children}
    </Link>
  )
}

export default SectionLink
