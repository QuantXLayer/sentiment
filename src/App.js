import React from 'react';
import './App.css';

function App() {
  return (
    <div className="dashboard">
      <div className="sidebar">
        <h2>Dashboard</h2>
        <ul>
          <li className="active">Feedback</li>
          <li>Analytics</li>
          <li>Users</li>
          <li>Feedback</li>
          <li>Analytics</li>
          <li>Users</li>
        </ul>
      </div>
      <div className="main-content">
        <header className="header">
          <div className="search-bar">
            <input type="text" placeholder="Search..." />
            <button>🔍</button>
          </div>
          <div className="user-info">
            <span>👤</span>
            <span>🔔</span>
          </div>
        </header>
        <div className="dashboard-header">
          <h1>Real-Time Sentiment Dashboard</h1>
          <div className="date-picker">
            <span>Today: Dec 3</span>
            <span>∨</span>
          </div>
        </div>
        <div className="widgets">
          {/* Sentiment Overview */}
          <div className="widget sentiment-overview">
            <h2>Sentiment Overview</h2>
            {/* Chart will go here */}
            <div className="sentiment-legend">
              <p><span className="dot positive"></span> Possitive 58%</p>
              <p><span className="dot neutral"></span> Neutral 21%</p>
              <p><span className="dot negative"></span> Negative 21%</p>
            </div>
          </div>

          {/* Total Messages */}
          <div className="widget total-messages">
            <h2>Total Messages</h2>
            <p className="message-count">1.250</p>
            {/* Mini chart will go here */}
          </div>

          {/* Live Feedback */}
          <div className="widget live-feedback">
            <h2>Live Feedback</h2>
            <ul>
              <li><span className="icon positive">✔</span> Great product quality!</li>
              <li><span className="icon neutral"></span> Positive was okay.</li>
              <li><span className="icon negative">✖</span> App kept crashing!</li>
              <li><span className="icon positive">✔</span> Very satisfied with support.</li>
              <li><span className="icon neutral"></span> Could be improved.</li>
              <li><span className="icon negative">✖</span> Could be improved.</li>
            </ul>
          </div>

          {/* Sentiment Over Time */}
          <div className="widget sentiment-over-time">
            <h2>Sentiment Over Time</h2>
            {/* Chart will go here */}
            <div className="time-labels">
              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
              <span>May</span>
              <span>Jun</span>
              <span>Sep</span>
              <span>Oct</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App; 