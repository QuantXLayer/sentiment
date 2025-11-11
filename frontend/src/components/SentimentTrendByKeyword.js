import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function SentimentTrendByKeyword() {
  const [keyword, setKeyword] = useState('');
  const [sentimentTrendData, setSentimentTrendData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSentimentTrend = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`http://localhost:5000/api/analytics/sentiment_trend_by_keyword?keyword=${keyword}`);
      setSentimentTrendData(response.data);
    } catch (err) {
      console.error('Error fetching sentiment trend by keyword:', err);
      setError('Failed to fetch sentiment trend. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: sentimentTrendData.map(data => data.month),
    datasets: [
      {
        label: 'Sentiment Score (0-100)',
        data: sentimentTrendData.map(data => data.sentiment_score),
        fill: true,
        backgroundColor: 'rgba(75,192,192,0.2)',
        borderColor: 'rgba(75,192,192,1)',
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: `Sentiment Trend for '${keyword || 'All Reviews'}'`,
      },
    },
    scales: {
        y: {
            min: 0,
            max: 100,
            title: {
                display: true,
                text: 'Sentiment Score'
            }
        },
        x: {
            title: {
                display: true,
                text: 'Month'
            }
        }
    }
  };

  return (
    <div className="sentiment-trend-by-keyword-page">
      <h2>Sentiment Trend by Keyword/Product</h2>
      <div className="search-input-group">
        <input
          type="text"
          placeholder="Enter keyword or product name..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              fetchSentimentTrend();
            }
          }}
        />
        <button onClick={fetchSentimentTrend}>Search Trend</button>
      </div>

      {loading && <p>Loading sentiment trend...</p>}
      {error && <p className="error-message">{error}</p>}
      
      {sentimentTrendData.length > 0 && !loading && !error ? (
        <div className="chart-container-analytics">
          <Line data={chartData} options={chartOptions} />
        </div>
      ) : !loading && !error && keyword && (
        <p>No sentiment trend data found for '{keyword}'.</p>
      )}
       {/* Initial message when no keyword is entered yet */}
       {!keyword && !loading && !error && (
        <p>Enter a keyword or product name above to see its sentiment trend over time.</p>
      )}
    </div>
  );
}

export default SentimentTrendByKeyword; 