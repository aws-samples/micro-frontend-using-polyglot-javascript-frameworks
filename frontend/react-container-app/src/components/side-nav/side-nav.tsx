import { NavLink } from 'react-router';
import './side-nav.css';

export type SideNavProps = { showTeams: boolean; onToggleTeams: () => void };

// The container owns navigation; each link's dot is the colour of the team whose app renders that page
export default function SideNav({ showTeams, onToggleTeams }: SideNavProps) {
  return (
    <nav className="shell-side team-boundary team-shell" aria-label="Store">
      <div className="shell-side-heading">Shop</div>
      <NavLink to="/catalog" className="shell-nav-link">
        <i className="fas fa-store" aria-hidden="true" />Catalog<span className="shell-nav-dot shell-nav-dot-catalog" aria-hidden="true" />
      </NavLink>
      <NavLink to="/orders" className="shell-nav-link">
        <i className="fas fa-receipt" aria-hidden="true" />Orders<span className="shell-nav-dot shell-nav-dot-orders" aria-hidden="true" />
      </NavLink>

      <div className="shell-side-heading">Developer view</div>
      <button type="button" className="shell-team-toggle" aria-label="Team boundaries" aria-pressed={showTeams} onClick={onToggleTeams}>
        <i className="fas fa-object-group" aria-hidden="true" />
        <span className="shell-team-toggle-label">Team boundaries</span>
        <span className="shell-team-toggle-state" aria-hidden="true">{showTeams ? 'On' : 'Off'}</span>
      </button>
    </nav>
  );
}
