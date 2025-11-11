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

function UserSentimentProfiles() {
  const [sentimentProfiles, setSentimentProfiles] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUserSentimentProfiles = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/analytics/user_sentiment_profiles');
        setSentimentProfiles(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching user sentiment profiles:', err);
        setError('Failed to load user sentiment profiles.');
        setLoading(false);
      }
    };
    fetchUserSentimentProfiles();
  }, []);

  if (loading) return <div className="loading">Loading user sentiment profiles...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!sentimentProfiles) return <p>No user sentiment profile data available.</p>;

  const chartData = {
    labels: ['Positive Users', 'Neutral Users', 'Negative Users', 'Mixed Sentiment Users'],
    datasets: [
      {
        data: [
          sentimentProfiles.positiveUsers,
          sentimentProfiles.neutralUsers,
          sentimentProfiles.negativeUsers,
          sentimentProfiles.mixedUsers,
        ],
        backgroundColor: [
          '#2ecc71', // Positive
          '#f1c40f', // Neutral
          '#e74c3c', // Negative
          '#3498db', // Mixed
        ],
        borderColor: [
          '#2ecc71',
          '#f1c40f',
          '#e74c3c',
          '#3498db',
        ],
        borderWidth: 1,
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
        text: `User Sentiment Profile Distribution (${sentimentProfiles.totalProfiles} total profiles)`,
      },
    },
  };

  return (
    <div className="user-sentiment-profiles-page">
      <h2>User Sentiment Profiles</h2>

      {sentimentProfiles.totalProfiles > 0 ? (
        <div className="widget chart-container-analytics">
          <Doughnut data={chartData} options={chartOptions} />
        </div>
      ) : (
        <p className="widget">No user sentiment profile data available.</p>
      )}
    </div>
  );
}

export default UserSentimentProfiles; 