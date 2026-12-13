import { useState } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import "./SellerPage.css";

function SidebarIcon({ name }) {
  switch (name) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "publish":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "properties":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5z" />
          <path d="M9 21V12h6v9" />
        </svg>
      );
    case "enquiries":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "status":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <rect x="7" y="11" width="3" height="6" rx="0.5" />
          <rect x="12" y="7" width="3" height="10" rx="0.5" />
          <rect x="17" y="13" width="3" height="4" rx="0.5" />
        </svg>
      );
    case "logout":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

const NAV_ITEMS = [
  { to: "/seller/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/seller/publish", label: "Publish Property", icon: "publish" },
  { to: "/seller/properties", label: "My Properties", icon: "properties" },
  { to: "/seller/enquiries", label: "Buyer Enquiries", icon: "enquiries" },
  { to: "/seller/status", label: "Status", icon: "status" },
];

function SellerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sellerLoggedIn, justLoggedOut, sellerLogout, seller } = useSeller();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!sellerLoggedIn) {
    // If logout was just triggered, redirect to "/" instead of "/login"
    // so React Router transitions never bounce to the Login screen.
    if (justLoggedOut) {
      return <Navigate to="/" replace />;
    }

    return (
      <Navigate
        to="/login"
        replace
        state={{ role: "seller", from: location.pathname }}
      />
    );
  }

  function handleLogout() {
    setMobileMenuOpen(false);
    sellerLogout();
    // Redirect straight to the main Home Page and replace history
    navigate("/", { replace: true });
  }

  return (
    <div className="seller-page">
      {/* Mobile Top Bar */}
      <header className="seller-mobile-bar">
        <div className="seller-mobile-brand">
          <span className="seller-brand-mark" aria-hidden="true">N</span>
          <div>
            <strong>NestWise</strong>
            <span>Seller Panel</span>
          </div>
        </div>

        <button
          type="button"
          className="seller-menu-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle seller navigation"
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>
      </header>

      {mobileMenuOpen && (
        <div
          className="seller-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`seller-sidebar${mobileMenuOpen ? " is-open" : ""}`}>
        <div className="seller-logo">
          <div className="seller-logo-row">
            <span className="seller-brand-mark" aria-hidden="true">N</span>
            <div>
              <h1>NestWise</h1>
              <p>Seller Panel</p>
            </div>
          </div>
          {seller?.name && (
            <div className="seller-identity-pill" title={seller.email || seller.name}>
              <span className="seller-identity-dot" aria-hidden="true" />
              <span>{seller.name}</span>
            </div>
          )}
        </div>

        <nav className="seller-nav" aria-label="Seller navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                isActive ? "seller-nav-link active" : "seller-nav-link"
              }
            >
              <span className="nav-icon">
                <SidebarIcon name={item.icon} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="seller-sidebar-bottom">
          <button
            type="button"
            className="seller-nav-link seller-logout-btn"
            onClick={handleLogout}
          >
            <span className="nav-icon">
              <SidebarIcon name="logout" />
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="seller-content">
        <div className="seller-content-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default SellerPage;
