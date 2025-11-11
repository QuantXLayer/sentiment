import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

function SentimentByBrand() {
  const [brandSentimentData, setBrandSentimentData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSentimentByBrand = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/analytics/sentiment_by_brand');
        setBrandSentimentData(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching sentiment by brand:', err);
        setError('Failed to load brand sentiment data.');
        setLoading(false);
      }
    };
    fetchSentimentByBrand();
  }, []);

  if (loading) return <div className="loading">Loading sentiment by brand...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (brandSentimentData.length === 0) return <p>No brand sentiment data available.</p>;

  return (
    <div className="sentiment-by-brand-page">
      <h2>Sentiment Distribution by Product Brand</h2>

      <div className="brand-charts-container">
        {brandSentimentData.map((brandData, index) => (
          <div key={index} className="brand-chart-card">
            <h3>{brandData.brand} ({brandData.totalReviews} reviews)</h3>
            <Doughnut
              data={{
                labels: ['Positive', 'Neutral', 'Negative'],
                datasets: [
                  {
                    data: [brandData.positivePercentage, brandData.neutralPercentage, brandData.negativePercentage],
                    backgroundColor: [
                      '#2ecc71', // Positive
                      '#f1c40f', // Neutral
                      '#e74c3c', // Negative
                    ],
                    borderColor: [
                      '#2ecc71',
                      '#f1c40f',
                      '#e74c3c',
                    ],
                    borderWidth: 1,
                  },
                ],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    position: 'top',
                  },
                  title: {
                    display: true,
                    text: `Sentiment for ${brandData.brand}`,
                  },
                },
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default SentimentByBrand; 