import React, { useState, useEffect } from 'react';
import axios from 'axios';

function AmazonReviews({ searchTerm }) {
  const [sentimentOverview, setSentimentOverview] = useState(null);
  const [latestReviews, setLatestReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAmazonData = async () => {
      try {
        const reviewsUrl = searchTerm 
          ? `http://localhost:5000/api/amazon-reviews?search=${searchTerm}` 
          : 'http://localhost:5000/api/amazon-reviews';

        const [overviewRes, reviewsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/analytics/amazon_sentiment_overview'),
          axios.get(reviewsUrl)
        ]);
        setSentimentOverview(overviewRes.data);
        setLatestReviews(reviewsRes.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching Amazon data:', err);
        setError('Failed to load Amazon review data.');
        setLoading(false);
      }
    };
    fetchAmazonData();
  }, [searchTerm]);

  if (loading) return <div className="loading">Loading Amazon reviews...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="amazon-reviews-page">
      <h2>Amazon Reviews Dashboard</h2>
      
      <div className="sentiment-overview-section analytics-section">
        <h3>Overall Sentiment Distribution</h3>
        {sentimentOverview ? (
          <div className="sentiment-summary">
            <p className="positive">Positive: {sentimentOverview.positive}%</p>
            <p className="neutral">Neutral: {sentimentOverview.neutral}%</p>
            <p className="negative">Negative: {sentimentOverview.negative}%</p>
          </div>
        ) : <p>No sentiment overview data available.</p>}
      </div>

      <div className="latest-reviews-section analytics-section">
        <h3>Latest Amazon Reviews ({latestReviews.length} shown)</h3>
        {latestReviews.length > 0 ? (
          <ul className="review-list">
            {latestReviews.map((review) => (
              <li key={review._id} className="review-item">
                <p className="review-text">{review.reviewText}</p>
                <p className={`review-sentiment ${review.sentiment.toLowerCase()}`}>Sentiment: {review.sentiment}</p>
                <p className="review-rating">Rating: {review.rating}/5</p>
                <p className="review-product">Product: {review.productName} ({review.brand})</p>
                {review.username && <p className="review-user">Reviewer: {review.username}</p>}
                <p className="review-date">Date: {new Date(review.reviewDate).toLocaleDateString()}</p>
              </li>
            ))}
          </ul>
        ) : <p>No Amazon reviews found.</p>}
      </div>
    </div>
  );
}

export default AmazonReviews; 