import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function StoreFooter() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo />
          <p className="text-muted">A multi-vendor store built with Django REST Framework and React.</p>
        </div>
        <nav className="footer__links" aria-label="Footer">
          <Link to="/shop">Shop</Link>
          <Link to="/auth?mode=signup">Sell on Nexus</Link>
          <a href="https://github.com/tsegaeph/alx-project-nexus" target="_blank" rel="noreferrer">
            Source code
          </a>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} Nexus. Portfolio project. No real payments are processed.</span>
      </div>
    </footer>
  );
}
