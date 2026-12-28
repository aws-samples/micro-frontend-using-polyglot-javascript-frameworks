import './team-legend.css';

// Key for the team colours used by the nav dots and the "Team boundaries" outlines
export default function TeamLegend() {
  return (
    <ul className="shell-legend" aria-label="Team colours" data-team="Container · React">
      <li><span className="shell-legend-swatch shell-legend-catalog" aria-hidden="true" />Catalog team · React</li>
      <li><span className="shell-legend-swatch shell-legend-orders" aria-hidden="true" />Orders team · Angular</li>
      <li><span className="shell-legend-swatch shell-legend-shell" aria-hidden="true" />Container · React</li>
    </ul>
  );
}
