import React, { useEffect, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import axios from 'axios';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function SentimentOverTime() {
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [
      {
        label: 'Sentiment Score',
        data: [],
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
        tension: 0.4,
        fill: true,
      },
    ],
  });

  useEffect(() => {
    const fetchSentimentOverTime = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/sentiment_over_time');
        const months = response.data.map(item => item.month);
        const scores = response.data.map(item => item.sentiment_score);

        setChartData({
          labels: months,
          datasets: [
            {
              label: 'Sentiment Score',
              data: scores,
              borderColor: 'rgb(75, 192, 192)',
              backgroundColor: 'rgba(75, 192, 192, 0.5)',
              tension: 0.4,
              fill: true,
            },
          ],
        });
      } catch (error) {
        console.error('Error fetching sentiment over time:', error);
      }
    };
    fetchSentimentOverTime();
  }, []);

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
        text: 'Sentiment Over Time',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={chartData} options={options} />
    </div>
  );
}

export default SentimentOverTime; 