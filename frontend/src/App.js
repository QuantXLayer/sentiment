import React, { useState, useEffect, memo, useMemo, useCallback } from 'react';
import axios from 'axios';
import { Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler, Title as ChartTitle } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import './App.css';
import Analytics from './components/Analytics';
import Users from './components/Users';
import LiveFeedback from './components/LiveFeedback';
import AmazonReviews from './components/AmazonReviews';
import SentimentTrendByKeyword from './components/SentimentTrendByKeyword';
import TopBottomProducts from './components/TopBottomProducts';
import UserSentimentProfiles from './components/UserSentimentProfiles';
import SentimentByBrand from './components/SentimentByBrand';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler, ChartTitle);

const DashboardContent = memo(({ sentimentData, totalMessages, sentimentOverTime, sentimentChartData, sentimentOverTimeChartData, lineChartOptions, fetchData }) => (
  <>
    <div className="dashboard-header">
      <h1>Real-Time Sentiment Dashboard</h1>
      <div className="date-picker">
        <span>Today: {new Date().toLocaleDateString()}</span>
      </div>
    </div>

    <div className="dashboard-grid">
      {/* Sentiment Overview */}
      <div className="widget sentiment-overview">
        <h2>Sentiment Overview</h2>
        <div className="chart-container">
          <Doughnut data={sentimentChartData} />
        </div>
        <div className="sentiment-legend">
          <p><span className="dot positive"></span> Positive {sentimentData.positive}%</p>
          <p><span className="dot neutral"></span> Neutral {sentimentData.neutral}%</p>
          <p><span className="dot negative"></span> Negative {sentimentData.negative}%</p>
        </div>
      </div>

      {/* Sentiment Over Time */}
      <div className="widget sentiment-over-time">
        <h2>Sentiment Over Time</h2>
        <div className="chart-container">
          <Line 
            data={sentimentOverTimeChartData}
            options={lineChartOptions}
          />
        </div>
      </div>
      
      {/* Live Feedback (Recent Feedback) */}
      <div className="widget live-feedback">
        <LiveFeedback onFeedbackSubmitSuccess={fetchData} />
      </div>

      {/* Total Messages */}
      <div className="widget total-messages">
        <h2>Total Reviews</h2>
        <p className="message-count">{totalMessages.toLocaleString()}</p>
      </div>
    </div>
  </>
));

function App() {
  const [sentimentData, setSentimentData] = useState({ positive: 0, neutral: 0, negative: 0 });
  const [totalMessages, setTotalMessages] = useState(0);
  const [sentimentOverTime, setSentimentOverTime] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentSearchInput, setCurrentSearchInput] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // Memoized callback for handling search click
  const handleSearchClick = useCallback(() => {
    if (!currentSearchInput.trim()) return; 
    
    console.log('Search button clicked. Search term:', currentSearchInput);
    setSearchTerm(currentSearchInput); 
    const lowerCaseSearchTerm = currentSearchInput.toLowerCase(); 

    if (lowerCaseSearchTerm === 'overview') {
      navigate('/');
    } else if (lowerCaseSearchTerm === 'analytics') {
      navigate('/analytics');
    } else if (lowerCaseSearchTerm === 'users') {
      navigate('/users');
    } else if (lowerCaseSearchTerm === 'amazon reviews' || lowerCaseSearchTerm === 'amazonreviews') {
      navigate('/amazon-reviews');
    } else if (lowerCaseSearchTerm === 'sentiment trend' || lowerCaseSearchTerm === 'sentimenttrend') {
      navigate('/sentiment-trend');
    } else if (lowerCaseSearchTerm === 'top/bottom products' || lowerCaseSearchTerm === 'top bottom products' || lowerCaseSearchTerm === 'topbottom products') {
      navigate('/top-bottom-products');
    } else if (lowerCaseSearchTerm === 'user profiles' || lowerCaseSearchTerm === 'userprofiles') {
      navigate('/user-profiles');
    } else if (lowerCaseSearchTerm === 'sentiment by brand' || lowerCaseSearchTerm === 'sentimentby brand') {
      navigate('/sentiment-by-brand');
    } else if (lowerCaseSearchTerm) {
      navigate('/amazon-reviews');
    }
  }, [currentSearchInput, navigate]);

  // Memoized callback for input change
  const handleSearchInputChange = useCallback((e) => {
    setCurrentSearchInput(e.target.value);
  }, []);

  // Memoized callback for key press (Enter key)
  const handleSearchInputKeyPress = useCallback((e) => {
    if (e.key === 'Enter') {
      handleSearchClick();
    }
  }, [handleSearchClick]);

  // Fetch all data for the overview dashboard
  const fetchData = useCallback(async () => {
    try {
      const [amazonSentimentRes, amazonTotalRes, amazonTimeRes] = await Promise.all([
        axios.get('http://localhost:5000/api/analytics/amazon_sentiment_overview'),
        axios.get('http://localhost:5000/api/analytics/total_amazon_reviews'),
        axios.get('http://localhost:5000/api/analytics/amazon_sentiment_over_time')
      ]);

      setSentimentData(amazonSentimentRes.data);
      setTotalMessages(amazonTotalRes.data.total);
      setSentimentOverTime(amazonTimeRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, []);

  // Fetch data on component mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const sentimentChartData = useMemo(() => ({
    labels: ['Positive', 'Neutral', 'Negative'],
    datasets: [
      {
        data: [sentimentData.positive, sentimentData.neutral, sentimentData.negative],
        backgroundColor: ['#2ecc71', '#f1c40f', '#e74c3c'],
        borderColor: ['#2ecc71', '#f1c40f', '#e74c3c'],
        borderWidth: 1,
      },
    ],
  }), [sentimentData]);

  const sentimentOverTimeChartData = useMemo(() => ({
    labels: sentimentOverTime.map(data => data.month),
    datasets: [
      {
        label: 'Sentiment Score',
        data: sentimentOverTime.map(data => data.sentiment_score),
        fill: true,
        backgroundColor: 'rgba(52, 152, 219, 0.2)',
        borderColor: '#3498db',
        tension: 0.4,
      },
    ],
  }), [sentimentOverTime]);

  const lineChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      title: { display: true, text: 'Amazon Reviews Sentiment Over Time' },
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100
      }
    }
  }), []);

  return (
    <div className="dashboard">
      <div className="sidebar">
        <h2>Dashboard</h2>
        <ul>
          <li><NavLink to="/" end>Overview</NavLink></li>
          <li><NavLink to="/analytics">Analytics</NavLink></li>
          <li><NavLink to="/users">Users</NavLink></li>
          <li><NavLink to="/amazon-reviews">Amazon Reviews</NavLink></li>
          <li><NavLink to="/sentiment-trend">Sentiment Trend</NavLink></li>
          <li><NavLink to="/top-bottom-products">Top/Bottom Products</NavLink></li>
          <li><NavLink to="/user-profiles">User Profiles</NavLink></li>
          <li><NavLink to="/sentiment-by-brand">Sentiment by Brand</NavLink></li>
        </ul>
      </div>
      <div className="main-content">
        {!['/top-bottom-products', '/user-profiles', '/sentiment-by-brand', '/sentiment-trend'].includes(location.pathname) && (
          <div className="top-header">
              <div className="search-bar">
                  <input
                    type="text"
                    placeholder="Search..."
                    value={currentSearchInput}
                    onChange={handleSearchInputChange}
                    onKeyPress={handleSearchInputKeyPress}
                  />
                  <button onClick={handleSearchClick}>🔍</button>
              </div>
          </div>
        )}
        <Routes>
          <Route path="/" element={useMemo(() => (
            <DashboardContent 
              sentimentData={sentimentData}
              totalMessages={totalMessages}
              sentimentOverTime={sentimentOverTime}
              sentimentChartData={sentimentChartData}
              sentimentOverTimeChartData={sentimentOverTimeChartData}
              lineChartOptions={lineChartOptions}
              fetchData={fetchData}
            />
          ), [sentimentData, totalMessages, sentimentOverTime, sentimentChartData, sentimentOverTimeChartData, lineChartOptions, fetchData])} />
          <Route path="/analytics" element={<Analytics searchTerm={searchTerm} />} />
          <Route path="/users" element={<Users searchTerm={searchTerm} />} />
          <Route path="/amazon-reviews" element={<AmazonReviews searchTerm={searchTerm} />} />
          <Route path="/sentiment-trend" element={<SentimentTrendByKeyword />} />
          <Route path="/top-bottom-products" element={<TopBottomProducts />} />
          <Route path="/user-profiles" element={<UserSentimentProfiles />} />
          <Route path="/sentiment-by-brand" element={<SentimentByBrand />} />
        </Routes>
      </div>
    </div>
  );
}

export default App; 