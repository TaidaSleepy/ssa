import React, { useState, useEffect } from 'react';
import { auth, database } from '../firebase/config';
import { updateProfile } from 'firebase/auth';
import { ref, set, onValue } from 'firebase/database';

// User profile with Firebase Realtime Database integration
const UserProfile = ({ user }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Initialize with proper structure
  const initialStudySchedule = {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: []
  };

  const [profileData, setProfileData] = useState({
    displayName: user.displayName || '',
    bio: '',
    privateNotes: '',
    studySchedule: initialStudySchedule
  });

  // Load user profile data from Firebase Database
  useEffect(() => {
    if (user) {
      const userProfileRef = ref(database, `users/${user.uid}/profile`);
      
      const unsubscribe = onValue(userProfileRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setProfileData(prev => ({
            ...prev,
            bio: data.bio || '',
            privateNotes: data.privateNotes || '',
            studySchedule: data.studySchedule || initialStudySchedule
          }));
        }
      });

      return () => unsubscribe();
    }
  }, [user]);

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle study schedule changes
  const handleScheduleChange = (day, index, field, value) => {
    setProfileData(prev => ({
      ...prev,
      studySchedule: {
        ...prev.studySchedule,
        [day]: prev.studySchedule[day].map((slot, i) => 
          i === index ? { ...slot, [field]: value } : slot
        )
      }
    }));
  };

  // Add new study time slot
  const addTimeSlot = (day) => {
    setProfileData(prev => ({
      ...prev,
      studySchedule: {
        ...prev.studySchedule,
        [day]: [...(prev.studySchedule[day] || []), { time: '', subject: '' }]
      }
    }));
  };

  // Remove study time slot
  const removeTimeSlot = (day, index) => {
    setProfileData(prev => ({
      ...prev,
      studySchedule: {
        ...prev.studySchedule,
        [day]: (prev.studySchedule[day] || []).filter((_, i) => i !== index)
      }
    }));
  };

  // Save profile to Firebase
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update display name
      if (profileData.displayName !== user.displayName) {
        await updateProfile(auth.currentUser, {
          displayName: profileData.displayName
        });
      }

      // Save to database
      const userProfileRef = ref(database, `users/${user.uid}/profile`);
      await set(userProfileRef, {
        bio: profileData.bio,
        privateNotes: profileData.privateNotes,
        studySchedule: profileData.studySchedule,
        lastUpdated: new Date().toISOString()
      });

      setIsEditing(false);
      
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Error saving profile: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Time slots for the day
  const timeSlots = [
    '6:00-8:00', '8:00-10:00', '10:00-12:00', 
    '12:00-14:00', '14:00-16:00', '16:00-18:00', 
    '18:00-20:00', '20:00-22:00'
  ];

  const days = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' }
  ];

  // Helper function to safely get study schedule for a day
  const getStudyScheduleForDay = (dayKey) => {
    return profileData.studySchedule?.[dayKey] || [];
  };

  // Helper function to check if a time slot is scheduled
  const isTimeSlotScheduled = (dayKey, timeSlot) => {
    const daySchedule = getStudyScheduleForDay(dayKey);
    return daySchedule.find(slot => slot.time === timeSlot);
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Profile Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            👤 Your Profile
          </h2>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              isEditing 
                ? 'bg-gray-500 hover:bg-gray-600 text-white' 
                : 'bg-primary-500 hover:bg-primary-600 text-white'
            }`}
          >
            {isEditing ? '❌ Cancel' : '✏️ Edit Profile'}
          </button>
        </div>

        {/* Display Mode */}
        {!isEditing && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Display Name
                </label>
                <p className="text-lg text-gray-900 dark:text-white p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  {user.displayName || 'Not set'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email
                </label>
                <p className="text-lg text-gray-900 dark:text-white p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  {user.email}
                </p>
              </div>
            </div>
            
            {profileData.bio && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bio
                </label>
                <p className="text-gray-900 dark:text-white p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  {profileData.bio}
                </p>
              </div>
            )}

            {/* Study Timetable */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                📅 Weekly Study Timetable
              </h3>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 overflow-x-auto">
                <div className="grid grid-cols-8 gap-2 text-sm min-w-max">
                  {/* Header row */}
                  <div className="font-semibold text-gray-700 dark:text-gray-300 p-2 text-center">Time</div>
                  {days.map(day => (
                    <div key={day.key} className="font-semibold text-gray-700 dark:text-gray-300 p-2 text-center">
                      {day.label}
                    </div>
                  ))}
                  
                  {/* Time slots */}
                  {timeSlots.map(timeSlot => (
                    <React.Fragment key={timeSlot}>
                      <div className="text-xs text-gray-600 dark:text-gray-400 p-2 text-center border-t border-gray-200 dark:border-gray-600">
                        {timeSlot}
                      </div>
                      {days.map(day => {
                        const scheduled = isTimeSlotScheduled(day.key, timeSlot);
                        return (
                          <div 
                            key={`${day.key}-${timeSlot}`}
                            className={`p-2 text-center border-t border-gray-200 dark:border-gray-600 text-xs ${
                              scheduled 
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 rounded' 
                                : 'text-gray-400'
                            }`}
                          >
                            {scheduled ? scheduled.subject : '—'}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Mode */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Display Name
                </label>
                <input
                  type="text"
                  id="displayName"
                  name="displayName"
                  value={profileData.displayName}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Enter your display name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email (read-only)
                </label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-gray-100 dark:bg-gray-600 text-gray-500 dark:text-gray-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                rows="3"
                value={profileData.bio}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="Tell us about yourself and your study goals..."
              />
            </div>

            <div>
              <label htmlFor="privateNotes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                🔒 Private Notes
              </label>
              <textarea
                id="privateNotes"
                name="privateNotes"
                rows="4"
                value={profileData.privateNotes}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="Your private study notes, reminders, or goals..."
              />
            </div>

            {/* Study Timetable Editor */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                📅 Edit Study Timetable
              </h3>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="space-y-4">
                  {days.map(day => (
                    <div key={day.key} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold text-gray-900 dark:text-white">{day.label}</h4>
                        <button
                          type="button"
                          onClick={() => addTimeSlot(day.key)}
                          className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-sm"
                        >
                          + Add Slot
                        </button>
                      </div>
                      <div className="space-y-2">
                        {getStudyScheduleForDay(day.key).map((slot, index) => (
                          <div key={index} className="flex gap-2 items-center">
                            <select
                              value={slot.time}
                              onChange={(e) => handleScheduleChange(day.key, index, 'time', e.target.value)}
                              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white text-sm"
                            >
                              <option value="">Select time slot</option>
                              {timeSlots.map(time => (
                                <option key={time} value={time}>{time}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={slot.subject}
                              onChange={(e) => handleScheduleChange(day.key, index, 'subject', e.target.value)}
                              placeholder="Subject"
                              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => removeTimeSlot(day.key, index)}
                              className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded text-sm"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        {getStudyScheduleForDay(day.key).length === 0 && (
                          <p className="text-gray-500 dark:text-gray-400 text-sm text-center py-2">
                            No study slots scheduled for {day.label}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white rounded-lg font-medium transition-colors flex items-center"
              >
                {loading ? '💾 Saving...' : '💾 Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

     
    </div>
  );
};

export default UserProfile;