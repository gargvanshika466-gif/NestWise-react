import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import "../pages/buyer/results.css";
import { selectSavedProperties } from "../store/buyerStore";
import { useBuyer } from "../context/BuyerContext";

function BuyerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { buyer, buyerLoggedIn, buyerLogout } = useBuyer();

  const savedCount = useSelector(
    (state) => selectSavedProperties(state).length
  );

  const onResults = location.pathname.startsWith("/results");

  const savedView =
    onResults &&
    new URLSearchParams(location.search).get("saved") === "1";

  const showLogoutButton = buyerLoggedIn || Boolean(buyer && buyer.email);

  function handleLogout() {
    buyerLogout();
    navigate("/", { replace: true });
  }

  return (
    <div className="nw-page">
      <nav className="nw-topbar" aria-label="Buyer navigation">
        <Link to="/" className="nw-logo">
          NestWise
        </Link>

        <div className="nw-topbar-links">
          <Link to="/">Home</Link>

          <NavLink to="/buyer" end>
            Preferences
          </NavLink>

          <Link
            to="/results"
            className={onResults && !savedView ? "active" : ""}
          >
            Browse Homes
          </Link>

          <Link
            to={{ pathname: "/results", search: "?saved=1" }}
            className={savedView ? "active" : ""}
          >
            ♥ Saved ({savedCount})
          </Link>

          <Link to="/seller">Seller Panel</Link>

          {showLogoutButton && (
            <button
              type="button"
              className="nw-topbar-logout"
              onClick={handleLogout}
            >
              Logout
            </button>
          )}
        </div>
      </nav>

      <Outlet />
    </div>
  );
}

export default BuyerLayout;
