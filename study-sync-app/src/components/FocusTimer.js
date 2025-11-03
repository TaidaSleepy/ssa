import React, { useState, useEffect, useRef } from 'react';
import { database } from '../firebase/config';
import { ref, set, onValue, push, update, remove } from 'firebase/database';

// Personal Study Space with subjects and notes
const FocusTimer = ({ user }) => {
  // State for managing subjects and active selection
  const [subjects, setSubjects] = useState([]);
  const [activeSubject, setActiveSubject] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Timer state management
  const [sessionTimer, setSessionTimer] = useState({
    timeLeft: 25 * 60, // 25 minutes in seconds
    isActive: false,   // Whether timer is running
    mode: 'work'       // Current timer mode (work/break)
  });

  // Customizable timer durations
  const [customTimes, setCustomTimes] = useState({
    work: 25,        // Focus session duration
    shortBreak: 5,   // Short break duration  
    longBreak: 15    // Long break duration
  });

  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const timerRef = useRef(null); // Reference for interval cleanup

  // Load subjects from Firebase when component mounts or user changes
  useEffect(() => {
    if (user) {
      const subjectsRef = ref(database, `users/${user.uid}/subjects`);
      
      // Listen for real-time updates to subjects data
      const unsubscribe = onValue(subjectsRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          // Convert Firebase object to array for easier manipulation
          const subjectsList = Object.entries(data).map(([id, subject]) => ({
            id,
            ...subject
          }));
          setSubjects(subjectsList);
          
          // Auto-select first subject if none selected and subjects exist
          if (!activeSubject && subjectsList.length > 0) {
            setActiveSubject(subjectsList[0].id);
          }
        } else {
          setSubjects([]);
        }
      });

      // Cleanup subscription when component unmounts
      return () => unsubscribe();
    }
  }, [user, activeSubject]);

  // Timer countdown logic
  useEffect(() => {
    if (sessionTimer.isActive) {
      // Start interval that decrements timer every second
      timerRef.current = setInterval(() => {
        setSessionTimer(prev => {
          if (prev.timeLeft <= 1) {
            handleTimerComplete(); // Handle timer completion
            return { ...prev, timeLeft: 0, isActive: false };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    } else {
      // Clear interval when timer is paused or completed
      clearInterval(timerRef.current);
    }

    // Cleanup interval on component unmount
    return () => clearInterval(timerRef.current);
  }, [sessionTimer.isActive]);

  // Timer mode configurations
  const modes = {
    work: { minutes: customTimes.work, label: 'Focus Time', emoji: '🎯' },
    shortBreak: { minutes: customTimes.shortBreak, label: 'Short Break', emoji: '☕' },
    longBreak: { minutes: customTimes.longBreak, label: 'Long Break', emoji: '🌴' }
  };

  // Handle what happens when timer reaches zero
  const handleTimerComplete = () => {
    if (sessionTimer.mode === 'work') {
      // Switch to short break after work session
      setSessionTimer({
        timeLeft: customTimes.shortBreak * 60,
        isActive: false,
        mode: 'shortBreak'
      });
    } else {
      // Switch back to work after break
      setSessionTimer({
        timeLeft: customTimes.work * 60,
        isActive: false,
        mode: 'work'
      });
    }
  };

  // Create a new subject and save to Firebase
  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    try {
      const subjectsRef = ref(database, `users/${user.uid}/subjects`);
      const subjectRef = push(subjectsRef); // Generate unique ID
      
      const subjectData = {
        name: newSubjectName.trim(),
        notes: '', // Initialize with empty notes
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await set(subjectRef, subjectData);
      setNewSubjectName(''); // Clear input field
      
      // Automatically select the newly created subject
      setActiveSubject(subjectRef.key);
      
    } catch (error) {
      console.error('Error creating subject:', error);
      alert('Error creating subject: ' + error.message);
    }
  };

  // Update subject notes in Firebase with debouncing consideration
  const handleNotesChange = async (subjectId, newNotes) => {
    if (!user || !subjectId) return;
    
    try {
      const notesRef = ref(database, `users/${user.uid}/subjects/${subjectId}`);
      await update(notesRef, {
        notes: newNotes,
        updatedAt: new Date().toISOString() // Track last modification
      });
    } catch (error) {
      console.error('Error updating notes:', error);
    }
  };

  // Remove subject from Firebase and update UI
  const handleDeleteSubject = async (subjectId) => {
    if (!user || !subjectId) return;
    
    try {
      const subjectRef = ref(database, `users/${user.uid}/subjects/${subjectId}`);
      await remove(subjectRef);
      
      // Update active subject if the deleted one was active
      if (activeSubject === subjectId) {
        setActiveSubject(subjects.length > 1 ? subjects[0].id : null);
      }
    } catch (error) {
      console.error('Error deleting subject:', error);
    }
  };

  // Timer control functions
  const startTimer = () => setSessionTimer(prev => ({ ...prev, isActive: true }));
  const pauseTimer = () => setSessionTimer(prev => ({ ...prev, isActive: false }));
  
  // Reset timer to initial duration for current mode
  const resetTimer = () => setSessionTimer({ 
    timeLeft: modes[sessionTimer.mode].minutes * 60, 
    isActive: false, 
    mode: sessionTimer.mode 
  });

  // Switch between work and break modes
  const switchMode = (newMode) => {
    setSessionTimer({
      timeLeft: modes[newMode].minutes * 60,
      isActive: false,
      mode: newMode
    });
  };

  // Update custom timer durations and adjust current timer if needed
  const handleTimeChange = (modeType, minutes) => {
    const newCustomTimes = {
      ...customTimes,
      [modeType]: minutes
    };
    setCustomTimes(newCustomTimes);
    
    // Update current timer if we're changing its mode's duration
    if (sessionTimer.mode === modeType) {
      setSessionTimer(prev => ({
        ...prev,
        timeLeft: minutes * 60
      }));
    }
  };

  // Format seconds into MM:SS display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get data for currently active subject
  const activeSubjectData = subjects.find(s => s.id === activeSubject);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          📚 Personal Study Space
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          Organize your subjects, take notes, and track your study time
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Subject Management */}
        <div className="space-y-6">
          {/* Add New Subject Form */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              ➕ Add New Subject
            </h3>
            <form onSubmit={handleAddSubject} className="flex space-x-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Enter subject name..."
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
              />
              <button
                type="submit"
                disabled={!newSubjectName.trim()}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white rounded-lg transition-colors"
              >
                Add
              </button>
            </form>
          </div>

          {/* Subjects List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              📖 Your Subjects ({subjects.length})
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    activeSubject === subject.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-600'
                  }`}
                  onClick={() => setActiveSubject(subject.id)}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {subject.name}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent subject selection when deleting
                        handleDeleteSubject(subject.id);
                      }}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      🗑️
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Updated: {new Date(subject.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
              {subjects.length === 0 && (
                <p className="text-center text-gray-500 dark:text-gray-400 py-4">
                  No subjects yet. Add your first subject above!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Middle Column - Timer and Notes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Timer Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                ⏱️ Study Timer
              </h3>
              <span className="text-3xl font-mono font-bold text-primary-600 dark:text-primary-400">
                {formatTime(sessionTimer.timeLeft)}
              </span>
            </div>

            {/* Timer Controls and Status */}
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg text-gray-700 dark:text-gray-300">
                {modes[sessionTimer.mode].emoji} {modes[sessionTimer.mode].label}
              </span>
              <div className="flex space-x-2">
                {!sessionTimer.isActive ? (
                  <button
                    onClick={startTimer}
                    className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium"
                  >
                    ▶️ Start
                  </button>
                ) : (
                  <button
                    onClick={pauseTimer}
                    className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium"
                  >
                    ⏸️ Pause
                  </button>
                )}
                <button
                  onClick={resetTimer}
                  className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium"
                >
                  🔄 Reset
                </button>
                <button
                  onClick={() => setShowTimerSettings(!showTimerSettings)}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium"
                >
                  ⚙️ Times
                </button>
              </div>
            </div>

            {/* Custom Timer Settings */}
            {showTimerSettings && (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Timer Settings
                </h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      Focus Time
                    </label>
                    <select
                      value={customTimes.work}
                      onChange={(e) => handleTimeChange('work', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white"
                    >
                      {[15, 20, 25, 30, 45, 50, 60].map(mins => (
                        <option key={mins} value={mins}>{mins} minutes</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      Short Break
                    </label>
                    <select
                      value={customTimes.shortBreak}
                      onChange={(e) => handleTimeChange('shortBreak', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white"
                    >
                      {[3, 5, 10, 15].map(mins => (
                        <option key={mins} value={mins}>{mins} minutes</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      Long Break
                    </label>
                    <select
                      value={customTimes.longBreak}
                      onChange={(e) => handleTimeChange('longBreak', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white"
                    >
                      {[10, 15, 20, 25, 30].map(mins => (
                        <option key={mins} value={mins}>{mins} minutes</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Timer Mode Selection */}
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(modes).map(([key, { minutes, label, emoji }]) => (
                <button
                  key={key}
                  onClick={() => switchMode(key)}
                  className={`p-3 rounded-lg border-2 text-center transition-all ${
                    sessionTimer.mode === key
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 hover:border-primary-300 dark:hover:border-primary-600'
                  }`}
                >
                  <div className="text-xl mb-1">{emoji}</div>
                  <div className="font-semibold text-sm">{label}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{minutes} min</div>
                </button>
              ))}
            </div>
          </div>

          {/* Notes Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                📝 {activeSubjectData ? `${activeSubjectData.name} Notes` : 'Select a Subject'}
              </h3>
              {activeSubjectData && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {new Date(activeSubjectData.updatedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {activeSubjectData ? (
              <textarea
                value={activeSubjectData.notes || ''}
                onChange={(e) => handleNotesChange(activeSubject, e.target.value)}
                rows="15"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white resize-none"
                placeholder="Start taking notes for this subject... Your notes are automatically saved!"
              />
            ) : (
              <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-4xl mb-4">📚</div>
                <p className="text-gray-600 dark:text-gray-300">
                  Select a subject from the left panel to start taking notes
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FocusTimer;