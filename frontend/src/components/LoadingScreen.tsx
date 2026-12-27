export default function LoadingScreen() {
  return (
    <div
      className="loading-screen"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        padding: 24,
      }}
    >
      <div
        className="loading-content"
        style={{
          background: "rgba(10, 28, 18, 0.72)",
          backdropFilter: "blur(22px)",
          WebkitBackdropFilter: "blur(22px)",
          border: "1px solid rgba(163, 230, 53, 0.25)",
          borderRadius: 28,
          padding: "42px 48px",
          textAlign: "center",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
          maxWidth: 420,
          width: "100%",
        }}
      >
        <div style={{ margin: "0 auto 18px", display: "flex", justifyContent: "center" }}>
          <svg width="74" height="52" viewBox="0 0 80 48" fill="none">
            <defs>
              <linearGradient id="waveGrad" x1="0" y1="0" x2="80" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <path d="M4 26c10-14 24-14 34 0s22 12 30-4c-3-11-15-13-22-6 5-12 22-12 26 4-5 18-22 20-34 8S18 18 4 26z" fill="url(#waveGrad)" stroke="url(#waveGrad)" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 36c10-7 22-7 32 0s20 7 26-3c-5 11-17 13-27 6s-19-7-31-3z" fill="url(#waveGrad)" stroke="url(#waveGrad)" strokeWidth="1.4" strokeLinejoin="round" opacity="0.85" />
          </svg>
        </div>

        <h1 style={{ margin: "0 0 8px", fontSize: 34, fontWeight: 800, color: "#f0fdf4", fontFamily: "'Outfit', sans-serif", letterSpacing: "-0.03em" }}>
          FlowMitra
        </h1>

        <p style={{ margin: "0 0 24px", fontSize: 14, color: "#bbf7d0", fontWeight: 500, fontFamily: "'DM Sans', sans-serif" }}>
          Growing together. Sharing every drop.
        </p>

        <div className="loading-progress" style={{ margin: "0 auto", background: "rgba(255,255,255,0.14)" }}>
          <div className="loading-progress-bar" style={{ background: "linear-gradient(90deg, #38bdf8, #0284c7)" }}></div>
        </div>
      </div>
    </div>
  );
}
