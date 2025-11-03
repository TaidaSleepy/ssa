import React, { useState } from 'react';
import StudySessions from './StudySessions';
import FocusTimer from './FocusTimer';
import UserProfile from './UserProfile';

const Dashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('sessions');

  // Define the navigation tabs for the dashboard
  const tabs = [
    { id: 'sessions', name: 'Study Sessions', emoji: '👥' },
    { id: 'focus', name: 'Personal Study', emoji: '⏱️' },
    { id: 'profile', name: 'Profile', emoji: '👤' },
  ];

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {/* Welcome Header */}
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user.displayName || 'Student'}! 📚
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            Ready to sync up and study together with StudySync?
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-4">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <span className="mr-2">{tab.emoji}</span>
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content Area */}
      <div className="px-4 py-6 sm:px-0">
        {activeTab === 'sessions' && <StudySessions user={user} />}
        {activeTab === 'focus' && <FocusTimer user={user} />}
        {activeTab === 'profile' && <UserProfile user={user} />}
      </div>
    </div>
  );
};

export default Dashboard;