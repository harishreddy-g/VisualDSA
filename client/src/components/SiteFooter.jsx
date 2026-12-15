import { Link, NavLink } from 'react-router-dom';
import { sitePages } from '../data/sitePages';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="brand inline-flex items-center">
            <img src="/favicon.svg" width="36" height="36" alt="" />
            VisualDSA
          </Link>
          <p>© {new Date().getFullYear()} VisualDSA</p>
        </div>
        <nav aria-label="Site information">
          {sitePages.map(({ to, label }) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        </nav>
      </div>
    </footer>
  );
}
