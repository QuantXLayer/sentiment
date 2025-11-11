import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Users({ searchTerm }) {
  const [users, setUsers] = useState([]);
  const [selectedUserFeedback, setSelectedUserFeedback] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const usersPerPage = 10; // Set a default number of users per page

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersUrl = searchTerm 
          ? `http://localhost:5000/api/users?search=${searchTerm}&page=${currentPage}&limit=${usersPerPage}` 
          : `http://localhost:5000/api/users?page=${currentPage}&limit=${usersPerPage}`;

        const response = await axios.get(usersUrl);
        setUsers(response.data.users);
        setTotalUsers(response.data.total);
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };
    fetchUsers();
  }, [searchTerm, currentPage]); // Re-fetch when searchTerm or currentPage changes

  const handleUserClick = async (userId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/users/${userId}/feedback`);
      setSelectedUserFeedback(response.data);
      setSelectedUser(users.find(user => user._id === userId));
    } catch (error) {
      console.error('Error fetching user feedback:', error);
    }
  };

  const totalPages = Math.ceil(totalUsers / usersPerPage);

  return (
    <div className="users-page">
      <h2>User Management</h2>

      <div className="user-list-section">
        <h3>All Stakeholders/Users ({totalUsers} total)</h3>
        {users.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Group</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.group}</td>
                  <td>{user.registrationDate ? new Date(user.registrationDate).toLocaleDateString() : 'N/A'}</td>
                  <td>
                    <button onClick={() => handleUserClick(user._id)}>View Feedback</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p>No users found.</p>}

        <div className="pagination-controls">
          <button 
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >Previous</button>
          <span>Page {currentPage} of {totalPages}</span>
          <button 
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >Next</button>
        </div>
      </div>

      {selectedUser && (
        <div className="user-feedback-section">
          <h3>Feedback for {selectedUser.name}</h3>
          {selectedUserFeedback.length > 0 ? (
            <ul>
              {selectedUserFeedback.map(feedback => (
                <li key={feedback._id}>
                  <span className={`icon ${feedback.sentiment.toLowerCase()}`}>
                    {feedback.sentiment === 'Positive' ? '✔' : feedback.sentiment === 'Negative' ? '✖' : '○'}
                  </span>
                  {feedback.text} (Channel: {feedback.source_channel || 'N/A'})
                  <small>{new Date(feedback.timestamp).toLocaleString()}</small>
                </li>
              ))}
            </ul>
          ) : <p>No feedback for this user.</p>}
        </div>
      )}
    </div>
  );
}

export default Users; 