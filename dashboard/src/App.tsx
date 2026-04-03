import React, { useState, useEffect } from 'react';
import './index.css';

const App: React.FC = () => {
  const [battery, setBattery] = useState(14.8);
  const [isAiPilot, setIsAiPilot] = useState(false);
  const [fps, setFps] = useState(24);
  const [detections, setDetections] = useState([
    { id: 1, label: 'Person', dist: '1.2m', pos: { top: '30%', left: '45%' } },
    { id: 2, label: 'Obstacle', dist: '0.8m', pos: { top: '60%', left: '20%' } },
  ]);

  // Simulate telemetry
  useEffect(() => {
    const interval = setInterval(() => {
      setBattery(prev => parseFloat((prev - 0.001).toFixed(3)));
      setFps(prev => 24 + Math.floor(Math.random() * 5));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="dashboard-container">
      <header className="header">
        <h1 className="logo">AI_ROVER / MISSION_CONTROL</h1>
        <div className="status-badge status-online">
          <span className="dot"></span>
          ROVER_SYSTEMS_LINKED
        </div>
      </header>

      <div className="grid">
        {/* Left Column: Telemetry */}
        <aside className="col-span-4" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3 className="telemetry-label">POWER_RESERVE (4S LiPo)</h3>
            <div className="telemetry-value">{battery}V</div>
            <div className="progress-bar" style={{ 
              width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px' 
            }}>
              <div style={{ 
                width: '85%', height: '100%', background: 'var(--accent-primary)', borderRadius: '2px',
                boxShadow: '0 0 10px var(--accent-primary)'
              }}></div>
            </div>
          </div>

          <div className="glass-card">
            <h3 className="telemetry-label">AI_PILOT_ENGAGEMENT</h3>
            <div className={`telemetry-value ${isAiPilot ? 'status-online' : ''}`} style={{ 
              color: isAiPilot ? '#00ff9d' : '#ff0055',
              textShadow: isAiPilot ? '0 0 15px rgba(0,255,157,0.5)' : '0 0 15px rgba(255,0,85,0.5)'
            }}>
              {isAiPilot ? 'ACTIVE' : 'STANDBY'}
            </div>
            <button 
              onClick={() => setIsAiPilot(!isAiPilot)}
              className="glass-card" 
              style={{ width: '100%', marginTop: '1rem', cursor: 'pointer', padding: '10px' }}
            >
              TOGGLE_AI_OVERRIDE
            </button>
          </div>

          <div className="glass-card">
            <h3 className="telemetry-label">OAK-D_LITE_PERFORMANCE</h3>
            <div className="telemetry-value">{fps} FPS</div>
            <div className="telemetry-label">Latency: 12ms</div>
          </div>
        </aside>

        {/* Right Column: Spatial Radar */}
        <main className="col-span-8">
          <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <h3 className="telemetry-label">SPATIAL_AWARENESS_RADAR (3-ZONE)</h3>
            <div className="radar-simulation">
              <div className="radar-beam" style={{ width: '300px', height: '300px' }}></div>
              <div className="radar-beam" style={{ width: '200px', height: '200px' }}></div>
              <div className="radar-beam" style={{ width: '100px', height: '100px' }}></div>
              <div className="radar-sweep"></div>
              
              {/* Mock Obstacles */}
              {detections.map(det => (
                <div key={det.id} className="obstacle-dot" style={{ 
                  top: det.pos.top, left: det.pos.left 
                }}>
                  <div className="telemetry-label" style={{ 
                    position: 'absolute', top: '-20px', left: '10px', whiteSpace: 'nowrap' 
                  }}>
                    {det.label} ({det.dist})
                  </div>
                </div>
              ))}
            </div>
            
            <div className="object-log" style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
              <h4 className="telemetry-label">REAL-TIME_OBJECT_LOG</h4>
              <ul style={{ listStyle: 'none', padding: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                {detections.map(det => (
                  <li key={det.id} style={{ marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{det.label}</span>
                    <span style={{ color: 'var(--accent-primary)' }}>{det.dist}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
