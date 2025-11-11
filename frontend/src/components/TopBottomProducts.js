import React, { useEffect, useState } from 'react';
import axios from 'axios';

function TopBottomProducts() {
  const [topProducts, setTopProducts] = useState({ topPositive: [], topNegative: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTopBottomProducts = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/analytics/top_bottom_products');
        setTopProducts(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching top/bottom products:', err);
        setError('Failed to load top/bottom product data.');
        setLoading(false);
      }
    };
    fetchTopBottomProducts();
  }, []);

  if (loading) return <div className="loading">Loading top/bottom products...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="top-bottom-products-page">
      <h2>Top & Bottom Performing Products by Sentiment</h2>

      <div className="product-list-container">
        <div className="top-positive-products">
          <h3>Top 5 Positive Products</h3>
          {topProducts.topPositive.length > 0 ? (
            <ul>
              {topProducts.topPositive.map((product, index) => (
                <li key={index}>
                  <strong>{product.productName}</strong>: Score {product.sentiment_score}% ({product.totalReviews} reviews)
                </li>
              ))}
            </ul>
          ) : <p>No top positive products found.</p>}
        </div>

        <div className="top-negative-products">
          <h3>Top 5 Negative Products</h3>
          {topProducts.topNegative.length > 0 ? (
            <ul>
              {topProducts.topNegative.map((product, index) => (
                <li key={index}>
                  <strong>{product.productName}</strong>: Score {product.sentiment_score}% ({product.totalReviews} reviews)
                </li>
              ))}
            </ul>
          ) : <p>No top negative products found.</p>}
        </div>
      </div>
    </div>
  );
}

export default TopBottomProducts; 