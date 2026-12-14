import { Link } from "react-router-dom";

function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "28px",
        background: "var(--nw-bg-ivory)",
        color: "var(--nw-text)",
      }}
    >
      <section
        aria-labelledby="not-found-heading"
        style={{
          maxWidth: "480px",
          width: "100%",
          padding: "40px 32px",
          borderRadius: "var(--nw-radius-xl)",
          background: "var(--nw-surface)",
          border: "1px solid var(--nw-border)",
          boxShadow: "var(--nw-shadow-md)",
          textAlign: "center",
        }}
      >
        <p
          style={{
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "1.6px",
            textTransform: "uppercase",
            color: "var(--nw-terracotta)",
            marginBottom: "8px",
          }}
        >
          404 · Page Not Found
        </p>

        <h1
          id="not-found-heading"
          style={{
            fontFamily: "var(--nw-font-heading)",
            fontSize: "32px",
            marginBottom: "10px",
            color: "var(--nw-text)",
          }}
        >
          We could not find that page
        </h1>

        <p
          style={{
            fontSize: "14.5px",
            color: "var(--nw-text-muted)",
            marginBottom: "24px",
            lineHeight: 1.6,
          }}
        >
          The NestWise URL you requested does not exist or may have moved.
        </p>

        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <Link
            to="/"
            style={{
              padding: "11px 22px",
              borderRadius: "var(--nw-radius-sm)",
              background: "var(--nw-forest)",
              color: "var(--nw-bg-ivory)",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "14px",
            }}
          >
            Back to Home
          </Link>

          <Link
            to="/results"
            style={{
              padding: "11px 22px",
              borderRadius: "var(--nw-radius-sm)",
              background: "var(--nw-bg-sand)",
              color: "var(--nw-text)",
              border: "1px solid var(--nw-border-strong)",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "14px",
            }}
          >
            Browse Homes
          </Link>
        </div>
      </section>
    </main>
  );
}

export default NotFound;
