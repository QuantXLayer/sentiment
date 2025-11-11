import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function LiveFeedback({ onFeedbackSubmitSuccess }) {
  const [liveFeedback, setLiveFeedback] = useState([]);
  const [newFeedback, setNewFeedback] = useState('');
  const feedbackInputRef = useRef(null);
  const feedbackListRef = useRef(null); // Reintroduced: needed for scrolling a list

  // Fetch live feedback data
  const fetchLiveFeedback = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/live_feedback');
      setLiveFeedback(response.data);
    } catch (error) {
      console.error('Error fetching live feedback:', error);
    }
  };

  // Submit new feedback
  const handleSubmitFeedback = async (e) => {
    console.log("handleSubmitFeedback called");
    e.preventDefault();
    e.stopPropagation();
    console.log("Default prevented");
    
    if (!newFeedback.trim()) return;

    try {
      console.log("Submitting feedback:", newFeedback);
      const response = await axios.post('http://localhost:5000/api/submit_feedback', { text: newFeedback });
      console.log("API response after submission:", response.data); // Added for debugging
      setNewFeedback('');

      // Instead of re-fetching all, directly add the new feedback to the state
      if (response.data && typeof response.data === 'object') {
        // Assuming backend response has reviewText and sentiment properties
        setLiveFeedback(prevFeedback => [...prevFeedback, response.data]);
      } else {
        console.error("Invalid feedback data received from API:", response.data);
      }

      // No longer need to fetch all live feedback, as we're directly updating state
      // await fetchLiveFeedback(); 

      // Re-enabling onFeedbackSubmitSuccess to update Total Reviews instantly
      if (onFeedbackSubmitSuccess) {
        onFeedbackSubmitSuccess(); // Notify parent to refresh dashboard data
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  // Delete feedback (reintroduced, though not explicitly requested to be functional yet, good practice)
  const handleDeleteFeedback = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/feedback/${id}`);
      await fetchLiveFeedback(); // Refresh live feedback list immediately
      if (onFeedbackSubmitSuccess) {
        onFeedbackSubmitSuccess(); // Notify parent to refresh dashboard data
      }
    } catch (error) {
      console.error('Error deleting feedback:', error);
    }
  };

  // Fetch data on component mount
  // Removed: reviews should not persist on page load
  // useEffect(() => {
  //   fetchLiveFeedback();
  // }, []);

  // Scroll to bottom of live feedback list when new feedback arrives
  useEffect(() => {
    if (feedbackListRef.current) {
      feedbackListRef.current.scrollTop = feedbackListRef.current.scrollHeight;
    }
  }, [liveFeedback]);

  return (
    <div className="widget live-feedback">
      <h2>Live Feedback</h2>
      <div className="feedback-form">
        <input
          type="text"
          value={newFeedback}
          onChange={(e) => setNewFeedback(e.target.value)}
          placeholder="write your feedback here"
          ref={feedbackInputRef}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSubmitFeedback(e);
            }
          }}
        />
        <button 
          type="button" 
          onClick={(e) => {
            e.preventDefault();
            handleSubmitFeedback(e);
          }}
        >
          Submit
        </button>
      </div>
      <ul ref={feedbackListRef}> {/* Reintroduced list for all feedback */}
        {liveFeedback.map((feedback, index) => (
            <li key={index}>
              <span className={`icon ${feedback.sentiment ? feedback.sentiment.toLowerCase() : ''}`}>
                {feedback.sentiment === 'Positive' ? '✔' : feedback.sentiment === 'Negative' ? '✖' : '○'}
              </span>
              <span className="feedback-text">
                {feedback.reviewText && typeof feedback.reviewText === 'string' 
                  ? (feedback.reviewText.length > 50 ? `${feedback.reviewText.substring(0, 50)}...` : feedback.reviewText)
                  : ''}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

export default LiveFeedback; 