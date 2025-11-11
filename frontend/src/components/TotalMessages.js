import React, { useEffect, useState } from 'react';
import axios from 'axios';

function TotalMessages() {
  const [totalMessages, setTotalMessages] = useState(0);

  useEffect(() => {
    const fetchTotalMessages = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/total_messages');
        setTotalMessages(response.data.total);
      } catch (error) {
        console.error('Error fetching total messages:', error);
      }
    };
    fetchTotalMessages();
  }, []);

  return (
    <div className="total-messages-content">
      <p className="message-count">{totalMessages.toLocaleString()}</p>
      {/* A mini chart or icon can go here */}
    </div>
  );
}

export default TotalMessages; 