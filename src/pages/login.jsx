import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBuyer } from "../context/BuyerContext";
import { useSeller } from "../Content/SellerContext";
import { validators } from "../hooks/useForm";
import "./login.css";

const ACCOUNTS_KEY = "nestwiseAccounts";

// Read saved accounts from localStorage safely
function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Create a readable name from an email address when signing in without prior signup
function getNameFromEmail(email) {
  const localPart = email.split("@")[0] || "User";
  return localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { buyer, buyerLogin, buyerLogout } = useBuyer();
  const { seller, sellerLogin, sellerLogout } = useSeller();

  let defaultRole = "buyer";
  if (location.state && location.state.role === "seller") {
    defaultRole = "seller";
  }

  const [role, setRole] = useState(defaultRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState("");

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    setAuthError("");
  }

  function validateForm() {
    const errors = {};
    const emailError = validators.email(email);
    if (emailError) {
      errors.email = emailError;
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 4) {
      errors.password = "Password must be at least 4 characters.";
    }

    return errors;
  }

  function handleLogin(event) {
    event.preventDefault();
    setAuthError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const accounts = loadAccounts();
    const matchedAccount = accounts.find(
      (account) => account.email && account.email.toLowerCase() === normalizedEmail
    );

    // If this email was registered earlier, check role and password match
    if (matchedAccount) {
      if (matchedAccount.role !== role) {
        const expectedLabel =
          matchedAccount.role === "seller" ? "Seller" : "Buyer";
        setAuthError(
          `This email is registered as a ${expectedLabel}. Please select "${expectedLabel}" above to continue.`
        );
        return;
      }

      if (matchedAccount.password && matchedAccount.password !== password) {
        setAuthError("Incorrect password. Please check and try again.");
        return;
      }
    }

    // Handle Seller Login -> redirect to Seller Dashboard
    if (role === "seller") {
      let sellerName = getNameFromEmail(normalizedEmail);
      let sellerPhone = "";

      if (matchedAccount && matchedAccount.name) {
        sellerName = matchedAccount.name;
        sellerPhone = matchedAccount.phone || "";
      } else if (
        seller.email &&
        seller.email.toLowerCase() === normalizedEmail
      ) {
        sellerName = seller.name || sellerName;
        sellerPhone = seller.phone || "";
      }

      buyerLogout();
      sellerLogin({
        name: sellerName,
        email: email.trim(),
        phone: sellerPhone,
      });

      const fromPath = location.state ? location.state.from : "";
      if (typeof fromPath === "string" && fromPath.startsWith("/seller")) {
        navigate(fromPath, { replace: true });
      } else {
        navigate("/seller/dashboard", { replace: true });
      }
      return;
    }

    // Handle Buyer Login -> clear any active seller session and open Buyer Page
    sellerLogout();

    let buyerName = getNameFromEmail(normalizedEmail);
    let buyerPhone = "";

    if (matchedAccount && matchedAccount.name) {
      buyerName = matchedAccount.name;
      buyerPhone = matchedAccount.phone || "";
    } else if (buyer.email && buyer.email.toLowerCase() === normalizedEmail) {
      buyerName = buyer.name || buyerName;
      buyerPhone = buyer.phone || "";
    }

    buyerLogin({
      name: buyerName,
      email: email.trim(),
      phone: buyerPhone,
    });

    navigate("/buyer", { replace: true });
  }

  let welcomeText =
    "Login to access your saved properties, preferences, and continue your home search.";
  if (role === "seller") {
    welcomeText =
      "Login to manage your listed properties, track listing status, and respond to buyer enquiries.";
  }

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-left-content">
          <h2 className="login-brand">NestWise</h2>

          <h1>Welcome Back!</h1>

          <p>{welcomeText}</p>

          <div className="login-features">
            <div className="login-feature">
              <span className="feature-icon">🔍</span>
              <span>
                {role === "seller"
                  ? "Real-time property status tracking"
                  : "Smart property matching"}
              </span>
            </div>

            <div className="login-feature">
              <span className="feature-icon">💰</span>
              <span>
                {role === "seller"
                  ? "Manage rent & sale listings easily"
                  : "Budget-friendly options"}
              </span>
            </div>

            <div className="login-feature">
              <span className="feature-icon">✅</span>
              <span>
                {role === "seller"
                  ? "Direct buyer enquiry inbox"
                  : "Verified listings only"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-icon">🔑</div>

          <h1>Login</h1>

          <p className="login-text">
            Choose your account type and enter your credentials
          </p>

          <div className="login-role-switch" role="tablist" aria-label="Account role">
            <button
              type="button"
              role="tab"
              aria-selected={role === "buyer"}
              className={
                role === "buyer" ? "login-role-btn is-active" : "login-role-btn"
              }
              onClick={() => handleRoleChange("buyer")}
            >
              <span>🏠</span>
              <span>Buyer</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={role === "seller"}
              className={
                role === "seller"
                  ? "login-role-btn is-active is-seller"
                  : "login-role-btn"
              }
              onClick={() => handleRoleChange("seller")}
            >
              <span>🏢</span>
              <span>Seller</span>
            </button>
          </div>

          <p className="login-role-hint">
            {role === "seller"
              ? "Signing in as a Seller opens your Seller Dashboard."
              : "Signing in as a Buyer opens your Home Preferences."}
          </p>

          <form onSubmit={handleLogin} noValidate>
            <label htmlFor="login-email">Email Address</label>
            <div className="input-group">
              <span className="input-icon">📧</span>
              <input
                id="login-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                  if (authError) setAuthError("");
                }}
                className={fieldErrors.email ? "login-input-invalid" : ""}
                autoComplete="email"
              />
            </div>
            {fieldErrors.email && (
              <p className="login-field-error" role="alert">
                {fieldErrors.email}
              </p>
            )}

            <label htmlFor="login-password">Password</label>
            <div className="input-group">
              <span className="input-icon">🔒</span>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: "" }));
                  }
                  if (authError) setAuthError("");
                }}
                className={fieldErrors.password ? "login-input-invalid" : ""}
                autoComplete="current-password"
              />
            </div>
            {fieldErrors.password && (
              <p className="login-field-error" role="alert">
                {fieldErrors.password}
              </p>
            )}

            {authError && (
              <div className="login-error-banner" role="alert">
                {authError}
              </div>
            )}

            <button type="submit" className="login-submit">
              {role === "seller" ? "Login as Seller →" : "Login as Buyer →"}
            </button>
          </form>

          <p className="signup-text">
            Don't have an account?
            <Link to="/signup"> Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
