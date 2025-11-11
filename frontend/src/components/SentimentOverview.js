import React, { useEffect, useState } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import axios from 'axios';
import ChartDataLabels from 'chartjs-plugin-datalabels';

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);

function SentimentOverview() {
  const [sentimentData, setSentimentData] = useState({
    positive: 0,
    neutral: 0,
    negative: 0,
    total: 0,
  });
  console.log(sentimentData);
  useEffect(() => {
    const fetchSentimentOverview = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/sentiment_overview');
        setSentimentData(response.data);
      } catch (error) {
        console.error('Error fetching sentiment overview:', error);
      }
    };
    fetchSentimentOverview();
  }, []);

  const data = {
    labels: ['Positive', 'Neutral', 'Negative'],
    datasets: [
      {
        data: [sentimentData.positive, sentimentData.neutral, sentimentData.negative],
        backgroundColor: [
          '#4CAF50',
          '#FFC107',
          '#F44336',
        ],
        borderColor: [
          '#4CAF50',
          '#FFC107',
          '#F44336',
        ],
        borderWidth: 5,
      },
    ],
  };

  const options = {
    responsive: true,
    cutout: '70%', // This creates the donut effect
    elements: {
        arc: {
            minAngle: 5 
        }
    },
    plugins: {
      legend: {
        display: false, // We'll use a custom legend in App.js
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            let label = context.label || '';
            if (label) {
              label += ': ';
            }
            // Calculate percentage from raw data to ensure accuracy
            const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
            const value = context.parsed;
            if (total > 0) {
              const percentage = ((value / total) * 100).toFixed(1); // ToFixed(1) for one decimal place
              label += percentage + '%';
            } else {
              label += value + '%';
            }
            return label;
          }
        }
      },
      datalabels: { // Configure datalabels plugin
        color: '#fff',
        formatter: (value, context) => {
            const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
            if (total > 0) {
                const percentage = ((value / total) * 100).toFixed(1);
                return percentage + '%';
            }
            return '';
        }
      }
    }
  };

  return (
    <div className="chart-container">
      <Doughnut data={data} options={options} />
    </div>
  );
}

export default SentimentOverview; 