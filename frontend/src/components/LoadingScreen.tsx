
export default function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-logo">🌱</div>

        <h1>FlowMitra</h1>

        <div className="loading-messages">
          <span>Growing together.</span>
          <span>Sharing every drop.</span>
          <span>PREPARING YOUR WATER MANAGEMENT SPACE</span>
        </div>

        <div className="loading-progress">
          <div className="loading-progress-bar"></div>
        </div>
      </div>
    </div>
  );
}
