import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, Title, Tooltip, Legend, ArcElement } from 'chart.js';

ChartJS.register(Title, Tooltip, Legend, ArcElement);

function Analytics() {
  const [amazonSentimentOverview, setAmazonSentimentOverview] = useState(null);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        const [amazonRes] = await Promise.all([
          axios.get('http://localhost:5000/api/analytics/amazon_sentiment_overview')
        ]);
        setAmazonSentimentOverview(amazonRes.data);
      } catch (error) {
        console.error('Error fetching analytics data:', error);
      }
    };
    fetchAnalyticsData();
  }, []);

  const getSentimentPieData = (data) => {
    const totalPositive = data.positive;
    const totalNeutral = data.neutral;
    const totalNegative = data.negative;

    return {
      labels: ['Positive', 'Neutral', 'Negative'],
      datasets: [
        {
          data: [totalPositive, totalNeutral, totalNegative],
          backgroundColor: ['#2ecc71', '#f1c40f', '#e74c3c'],
          borderColor: ['#2ecc71', '#f1c40f', '#e74c3c'],
          borderWidth: 1,
        },
      ],
    };
  };

  return (
    <div className="analytics-page">
      <h2>Analytics Dashboard</h2>
      
      <div className="analytics-section">
        <h3>Sentiment by Amazon Reviews</h3>
        {amazonSentimentOverview ? (
          <div className="chart-container-analytics">
            <Pie 
              data={getSentimentPieData(amazonSentimentOverview)}
              options={{
                responsive: true,
                plugins: {
                  title: { display: true, text: 'Overall Sentiment Distribution for Amazon Reviews' },
                }
              }}
            />
          </div>
        ) : <p>No data for Amazon reviews sentiment.</p>}
      </div>
    </div>
  );
}

export default Analytics; 