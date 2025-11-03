import React, { useState, useEffect, useRef } from 'react';
import { database } from '../firebase/config';
import { ref, set, onValue, push, remove, update } from 'firebase/database';

const StudySessions = ({ user }) => {
  const [sessions, setSessions] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [newSession, setNewSession] = useState({
    name: '',
    subject: '',
    description: '',
    maxParticipants: 4
  });
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  // Roles and their descriptions
  const studyRoles = {
    noteTaker: { name: 'Note-Taker', emoji: '📝', description: 'Takes collaborative notes' },
    researcher: { name: 'Researcher', emoji: '🔍', description: 'Finds resources and information' },
    quizMaster: { name: 'Quiz-Master', emoji: '❓', description: 'Creates and manages quizzes' },
    timeKeeper: { name: 'Time-Keeper', emoji: '⏰', description: 'Manages session timing' }
  };

  useEffect(() => {
    const sessionsRef = ref(database, 'sessions');
    
    const unsubscribe = onValue(sessionsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const sessionsList = Object.entries(data).map(([id, session]) => ({
          id,
          ...session,
          participants: session.participants || {}
        }));
        setSessions(sessionsList);
        
        // Check if user is currently in any session
        const userSession = sessionsList.find(session => 
          session.participants && session.participants[user.uid]
        );
        if (userSession) {
          setActiveSession(userSession.id);
        } else {
          setActiveSession(null);
        }
      } else {
        setSessions([]);
        setActiveSession(null);
      }
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const sessionRef = push(ref(database, 'sessions'));
      const sessionId = sessionRef.key;

      // Set up the initial session data - creator gets note-taker role by default
      const sessionData = {
        ...newSession,
        createdBy: user.uid,
        creatorName: user.displayName,
        createdAt: new Date().toISOString(),
        participants: {
          [user.uid]: {
            name: user.displayName,
            role: 'noteTaker', // Default role for creator
            joinedAt: new Date().toISOString(),
            cursor: { x: 0, y: 0 }
          }
        },
        notes: '',
        isActive: true
      };

      await set(sessionRef, sessionData);
      
      // Reset form and set active session
      setShowCreateModal(false);
      setNewSession({ name: '', subject: '', description: '', maxParticipants: 4 });
      setActiveSession(sessionId);
      
    } catch (error) {
      console.error('Error creating session:', error);
      alert('Error creating session: ' + error.message); // Simple error handling
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = async (sessionId) => {
    try {
      const participantRef = ref(database, `sessions/${sessionId}/participants/${user.uid}`);
      
      // People who join after host get reseach role
      await set(participantRef, {
        name: user.displayName,
        role: 'researcher',
        joinedAt: new Date().toISOString(),
        cursor: { x: 0, y: 0 }
      });

      setActiveSession(sessionId);
      
    } catch (error) {
      console.error('Error joining session:', error);
      alert('Error joining session: ' + error.message);
    }
  };

  const handleLeaveSession = async (sessionId) => {
    try {
      const participantRef = ref(database, `sessions/${sessionId}/participants/${user.uid}`);
      await remove(participantRef);
      setActiveSession(null);
    } catch (error) {
      console.error('Error leaving session:', error);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      const sessionRef = ref(database, `sessions/${sessionId}`);
      await remove(sessionRef);
      setShowDeleteConfirm(null);
      
      // Get the current sessions after deletion 
      if (activeSession === sessionId) {
        setActiveSession(null);
      }
    } catch (error) {
      console.error('Error deleting session:', error);
      alert('Error deleting session: ' + error.message);
    }
  };

  const handleNotesChange = async (sessionId, newNotes) => {
    try {
      const notesRef = ref(database, `sessions/${sessionId}/notes`);
      await set(notesRef, newNotes);
    } catch (error) {
      console.error('Error updating notes:', error);
    }
  };

  const handleCursorMove = async (sessionId, x, y) => {
    try {
      const cursorRef = ref(database, `sessions/${sessionId}/participants/${user.uid}/cursor`);
      await update(cursorRef, { x, y });
    } catch (error) {
      console.error('Error updating cursor:', error);
      // Handle errors with cursor updates in a user-friendly way
    }
  };

  const handleRoleChange = async (sessionId, newRole) => {
    try {
      const roleRef = ref(database, `sessions/${sessionId}/participants/${user.uid}/role`);
      await set(roleRef, newRole);
    } catch (error) {
      console.error('Error changing role:', error);
    }
  };

  // Find the current active session
  const currentActiveSession = sessions.find(s => s.id === activeSession);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              👥 Study Sessions
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              {activeSession ? 'Currently in a study session' : 'Join or create a study session'}
            </p>
          </div>
          {!activeSession && (
            <button 
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium flex items-center"
            >
              ➕ Create Session
            </button>
          )}
        </div>

        {/* Role explanation to understand each role's purpose */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          {Object.entries(studyRoles).map(([key, role]) => (
            <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
              <div className="flex items-center mb-1">
                <span className="text-lg mr-2">{role.emoji}</span>
                <span className="font-semibold text-sm text-gray-900 dark:text-white">
                  {role.name}
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300">
                {role.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Show active session view if user is in a session */}
      {activeSession && currentActiveSession && (
        <ActiveSessionView 
          session={currentActiveSession}
          user={user}
          onLeaveSession={handleLeaveSession}
          onDeleteSession={handleDeleteSession}
          onNotesChange={handleNotesChange}
          onCursorMove={handleCursorMove}
          onRoleChange={handleRoleChange}
          roles={studyRoles}
        />
      )}

      {/* Show available sessions if user is not in one */}
      {!activeSession && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sessions.filter(s => s.isActive).map((session) => (
            <SessionCard 
              key={session.id}
              session={session}
              user={user}
              onJoinSession={handleJoinSession}
              onDeleteSession={handleDeleteSession}
              showDeleteConfirm={showDeleteConfirm}
              setShowDeleteConfirm={setShowDeleteConfirm}
              roles={studyRoles}
            />
          ))}
        </div>
      )}

      {/* Empty state when no sessions exist */}
      {!activeSession && sessions.filter(s => s.isActive).length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Active Study Sessions
          </h3>
          <p className="text-gray-600 dark:text-gray-300">
            Be the first to create a study session and start collaborating!
          </p>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateSessionModal
          newSession={newSession}
          setNewSession={setNewSession}
          loading={loading}
          onSubmit={handleCreateSession}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showDeleteConfirm && (
        <DeleteConfirmationModal
          session={sessions.find(s => s.id === showDeleteConfirm)}
          onConfirm={() => handleDeleteSession(showDeleteConfirm)}
          onCancel={() => setShowDeleteConfirm(null)}
        />
      )}
    </div>
  );
};

const SessionCard = ({ session, user, onJoinSession, onDeleteSession, showDeleteConfirm, setShowDeleteConfirm, roles }) => {
  const participantCount = Object.keys(session.participants || {}).length;
  const isParticipant = session.participants && session.participants[user.uid];
  const isCreator = session.createdBy === user.uid;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-md transition-shadow relative">
      {/* Only show delete button to session creator */}
      {isCreator && (
        <button
          onClick={() => setShowDeleteConfirm(session.id)}
          className="absolute top-3 right-3 p-1 text-gray-400 hover:text-red-500 transition-colors"
          title="Delete Session"
        >
          🗑️
        </button>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white pr-8">
          {session.name}
        </h3>
        <span className={`text-xs px-2 py-1 rounded-full ${
          participantCount >= session.maxParticipants 
            ? 'bg-red-100 text-red-800' 
            : 'bg-green-100 text-green-800'
        }`}>
          {participantCount}/{session.maxParticipants} 👥
        </span>
      </div>
      
      <p className="text-gray-600 dark:text-gray-300 mb-2">
        <span className="font-medium">Subject:</span> {session.subject}
      </p>
      
      {session.description && (
        <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">
          {session.description}
        </p>
      )}

      {/* Show current participants with their roles */}
      <div className="mb-4">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          Participants:
        </p>
        <div className="flex flex-wrap gap-1">
          {Object.entries(session.participants || {}).slice(0, 3).map(([uid, participant]) => (
            <span 
              key={uid}
              className="text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200 px-2 py-1 rounded"
            >
              {participant.name} {roles[participant.role]?.emoji}
            </span>
          ))}
          {participantCount > 3 && (
            <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded">
              +{participantCount - 3} more
            </span>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-500 dark:text-gray-400">
          by {session.creatorName}
          {isCreator && <span className="ml-1 text-primary-500">(You)</span>}
        </span>
        <button
          onClick={() => onJoinSession(session.id)}
          disabled={participantCount >= session.maxParticipants || isParticipant}
          className={`px-3 py-1 text-sm rounded transition-colors ${
            isParticipant
              ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 cursor-not-allowed'
              : participantCount >= session.maxParticipants
              ? 'bg-red-300 dark:bg-red-600 text-red-500 cursor-not-allowed'
              : 'bg-primary-500 hover:bg-primary-600 text-white'
          }`}
        >
          {isParticipant ? 'Joined' : participantCount >= session.maxParticipants ? 'Full' : 'Join Session'}
        </button>
      </div>
    </div>
  );
};

const ActiveSessionView = ({ session, user, onLeaveSession, onDeleteSession, onNotesChange, onCursorMove, onRoleChange, roles }) => {
  const [notes, setNotes] = useState(session?.notes || '');
  const [localCursors, setLocalCursors] = useState({});
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState('group');

  // Timer state using an oven timer pattern
  const [sessionTimer, setSessionTimer] = useState({
    timeLeft: 25 * 60, 
    isActive: false,
    mode: 'work',
    customMinutes: 25
  });
  const [showCustomTimer, setShowCustomTimer] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const timerRef = useRef(null);

  // Time options for the timer
  const timeOptions = [];
  for (let i = 15; i <= 60; i += 5) {
    timeOptions.push(i);
  }

  const timerModes = {
    work: { 
      minutes: sessionTimer.customMinutes, 
      label: 'Focus Time', 
      emoji: '🎯', 
      customizable: true 
    },
    shortBreak: { 
      minutes: 5, 
      label: 'Short Break', 
      emoji: '☕', 
      customizable: false 
    },
    longBreak: { 
      minutes: 15, 
      label: 'Long Break', 
      emoji: '🌴', 
      customizable: false 
    }
  };

  // Time logic 
  useEffect(() => {
    if (sessionTimer.isActive) {
      timerRef.current = setInterval(() => {
        setSessionTimer(prev => {
          if (prev.timeLeft <= 1) {
            handleTimerComplete();
            return { ...prev, timeLeft: 0, isActive: false };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [sessionTimer.isActive]);

  // Update timer when custom minutes change
  useEffect(() => {
    if (!sessionTimer.isActive && sessionTimer.mode === 'work') {
      setSessionTimer(prev => ({
        ...prev,
        timeLeft: prev.customMinutes * 60
      }));
    }
  }, [sessionTimer.customMinutes, sessionTimer.mode]);

  const handleTimerComplete = () => {
    // Auto-switch between work and break modes
    if (sessionTimer.mode === 'work') {
      setSessionTimer({
        ...sessionTimer,
        timeLeft: timerModes.shortBreak.minutes * 60,
        isActive: false,
        mode: 'shortBreak'
      });
    } else {
      setSessionTimer({
        ...sessionTimer,
        timeLeft: timerModes.work.minutes * 60,
        isActive: false,
        mode: 'work'
      });
    }
  };

  const startTimer = () => setSessionTimer(prev => ({ ...prev, isActive: true }));
  const pauseTimer = () => setSessionTimer(prev => ({ ...prev, isActive: false }));
  
  const resetTimer = () => {
    const currentMode = timerModes[sessionTimer.mode];
    setSessionTimer(prev => ({
      ...prev,
      timeLeft: currentMode.minutes * 60,
      isActive: false
    }));
  };

  const switchMode = (newMode) => {
    const newMinutes = timerModes[newMode].minutes;
    setSessionTimer({
      ...sessionTimer,
      timeLeft: newMinutes * 60,
      isActive: false,
      mode: newMode
    });
  };

  const handleCustomTimeChange = (minutes) => {
    setSessionTimer(prev => ({
      ...prev,
      customMinutes: minutes,
      timeLeft: minutes * 60
    }));
    setShowCustomTimer(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Real-time notes sync
  useEffect(() => {
    if (!session) return;
    
    const notesRef = ref(database, `sessions/${session.id}/notes`);
    const unsubscribe = onValue(notesRef, (snapshot) => {
      const newNotes = snapshot.val() || '';
      setNotes(newNotes);
    });
    return () => unsubscribe();
  }, [session, session?.id]);

  // Real-time cursor tracking 
  useEffect(() => {
    if (!session) return;
    
    const cursorsRef = ref(database, `sessions/${session.id}/participants`);
    const unsubscribe = onValue(cursorsRef, (snapshot) => {
      const participants = snapshot.val() || {};
      const cursors = {};
      Object.entries(participants).forEach(([uid, participant]) => {
        if (uid !== user.uid && participant.cursor) {
          cursors[uid] = {
            ...participant.cursor,
            name: participant.name,
            color: getParticipantColor(uid)
          };
        }
      });
      setLocalCursors(cursors);
    });
    return () => unsubscribe();
  }, [session, session?.id, user.uid]);

  // Chat functionality
  useEffect(() => {
    if (!session) return;
    
    const chatRef = ref(database, `sessions/${session.id}/chat`);
    const unsubscribe = onValue(chatRef, (snapshot) => {
      const messagesData = snapshot.val();
      if (messagesData) {
        const messagesList = Object.entries(messagesData).map(([id, message]) => ({
          id,
          ...message
        })).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        setChatMessages(messagesList);
      } else {
        setChatMessages([]);
      }
    });
    return () => unsubscribe();
  }, [session, session?.id]);

  const handleNotesInput = (e) => {
    if (!session) return;
    const newNotes = e.target.value;
    setNotes(newNotes);
    onNotesChange(session.id, newNotes);
  };

  const handleTextAreaMouseMove = (e) => {
    if (!session) return;
    const rect = e.target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onCursorMove(session.id, x, y);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !session) return;

    try {
      const chatRef = ref(database, `sessions/${session.id}/chat`);
      const messageRef = push(chatRef);
      
      await set(messageRef, {
        senderId: user.uid,
        senderName: user.displayName,
        message: newMessage.trim(),
        timestamp: new Date().toISOString(),
        type: activeChat === 'group' ? 'group' : 'private',
        recipientId: activeChat !== 'group' ? activeChat : null
      });

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const startPrivateChat = (participantId, participantName) => {
    setActiveChat(participantId);
  };

  // Safety check if session doesnt exist
  if (!session) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Session Not Found
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            This study session may have been deleted or is no longer available.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  const currentRole = session?.participants?.[user.uid]?.role;
  const participants = Object.entries(session?.participants || {});
  const isCreator = session?.createdBy === user.uid;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {session.name}
            {isCreator && (
              <span className="ml-2 text-sm bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200 px-2 py-1 rounded">
                Your Session
              </span>
            )}
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            {session.subject} • {participants.length} participants
          </p>
        </div>
        <div className="flex space-x-2">
          {isCreator && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
            >
              🗑️ Delete Session
            </button>
          )}
          <button
            onClick={() => onLeaveSession(session.id)}
            className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium"
          >
            🚪 Leave Session
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Notes and Timer */}
        <div className="lg:col-span-2 space-y-6">
          {/* Oven Timer Section */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-6 text-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">⏱️ Session Timer</h3>
              <span className="text-2xl font-mono font-bold">
                {formatTime(sessionTimer.timeLeft)}
              </span>
            </div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg">
                {timerModes[sessionTimer.mode].emoji} {timerModes[sessionTimer.mode].label}
                {sessionTimer.mode === 'work' && ` (${sessionTimer.customMinutes} min)`}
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
              </div>
            </div>
            
            {/* Mode switcher buttons */}
            <div className="flex space-x-2 flex-wrap gap-2">
              {Object.entries(timerModes).map(([key, { label, emoji, customizable }]) => (
                <div key={key} className="flex items-center">
                  <button
                    onClick={() => switchMode(key)}
                    className={`px-3 py-2 rounded-lg text-sm ${
                      sessionTimer.mode === key
                        ? 'bg-white text-blue-600 font-bold'
                        : 'bg-blue-400 hover:bg-blue-300 text-white'
                    }`}
                  >
                    {emoji} {label}
                  </button>
                  {customizable && sessionTimer.mode === key && (
                    <button
                      onClick={() => setShowCustomTimer(!showCustomTimer)}
                      className="ml-2 px-2 py-2 bg-white text-blue-600 rounded-lg text-sm hover:bg-blue-50"
                    >
                      ⚙️
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Custom timer options */}
            {showCustomTimer && (
              <div className="mt-4 p-3 bg-white dark:bg-gray-700 rounded-lg">
                <p className="text-gray-700 dark:text-gray-300 mb-2 text-sm font-medium">
                  Set Focus Time:
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {timeOptions.map((minutes) => (
                    <button
                      key={minutes}
                      onClick={() => handleCustomTimeChange(minutes)}
                      className={`px-2 py-2 rounded text-sm ${
                        sessionTimer.customMinutes === minutes
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-300'
                      }`}
                    >
                      {minutes}m
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Role Selection */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Your Role:
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(roles).map(([key, role]) => (
                <button
                  key={key}
                  onClick={() => onRoleChange(session.id, key)}
                  className={`px-3 py-2 rounded-lg border transition-colors ${
                    currentRole === key
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-gray-300 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-600'
                  }`}
                >
                  <span className="mr-2">{role.emoji}</span>
                  {role.name}
                </button>
              ))}
            </div>
          </div>

          {/* Collaborative Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              📝 Collaborative Notes ({roles[currentRole]?.emoji} {roles[currentRole]?.name})
            </label>
            <div className="relative">
              <textarea
                value={notes}
                onChange={handleNotesInput}
                onMouseMove={handleTextAreaMouseMove}
                rows="12"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white resize-none"
                placeholder="Start taking collaborative notes... Everyone in this session can see and edit these notes in real-time!"
              />

              {/* Show other participants' cursors */}
              {Object.entries(localCursors).map(([uid, cursor]) => (
                <div
                  key={uid}
                  className="absolute pointer-events-none"
                  style={{
                    left: cursor.x,
                    top: cursor.y,
                    color: cursor.color
                  }}
                >
                  👆 {cursor.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Chat and Participants */}
        <div className="space-y-6">
          {/* Participants List */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              👥 Participants
            </h3>
            <div className="space-y-2">
              {participants.map(([uid, participant]) => (
                <div
                  key={uid}
                  className="flex items-center justify-between p-2 bg-white dark:bg-gray-600 rounded"
                >
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full animate-pulse"
                      style={{ backgroundColor: getParticipantColor(uid) }}
                    />
                    <span className="text-sm text-gray-900 dark:text-white">
                      {participant.name}
                    </span>
                    <span className="text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200 px-2 py-1 rounded">
                      {roles[participant.role]?.emoji}
                    </span>
                  </div>
                  {uid !== user.uid && (
                    <button
                      onClick={() => startPrivateChat(uid, participant.name)}
                      className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
                    >
                      💬 Message
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Chat Section */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                💬 {activeChat === 'group' ? 'Group Chat' : 'Private Chat'}
              </h3>
              {activeChat !== 'group' && (
                <button
                  onClick={() => setActiveChat('group')}
                  className="text-xs bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded"
                >
                  ← Back to Group
                </button>
              )}
            </div>

            {/* Chat Messages Area */}
            <div className="h-64 overflow-y-auto mb-3 space-y-2">
              {chatMessages
                .filter(msg => 
                  activeChat === 'group' 
                    ? msg.type === 'group'
                    : (msg.senderId === activeChat && msg.recipientId === user.uid) ||
                      (msg.senderId === user.uid && msg.recipientId === activeChat)
                )
                .map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2 rounded-lg ${
                    msg.senderId === user.uid
                      ? 'bg-primary-100 dark:bg-primary-900/30 ml-4'
                      : 'bg-white dark:bg-gray-600 mr-4'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {msg.senderName}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {msg.message}
                  </p>
                </div>
              ))}
              
              {/* Empty chat state */}
              {chatMessages.filter(msg => 
                activeChat === 'group' 
                  ? msg.type === 'group'
                  : (msg.senderId === activeChat && msg.recipientId === user.uid) ||
                    (msg.senderId === user.uid && msg.recipientId === activeChat)
              ).length === 0 && (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  No messages yet. Start the conversation!
                </p>
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={activeChat === 'group' ? "Type a message to the group..." : "Type a private message..."}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:text-white"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white rounded-lg transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <DeleteConfirmationModal
          session={session}
          onConfirm={() => {
            onDeleteSession(session.id);
            setShowDeleteConfirm(false);
          }}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
};

const CreateSessionModal = ({ newSession, setNewSession, loading, onSubmit, onClose }) => {
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewSession(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Create Study Session
          </h3>
          
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Session Name
              </label>
              <input
                type="text"
                name="name"
                value={newSession.name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="e.g., Calculus Study Group"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                name="subject"
                value={newSession.subject}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="e.g., Mathematics, Computer Science"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description (Optional)
              </label>
              <textarea
                name="description"
                value={newSession.description}
                onChange={handleInputChange}
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="What will you be studying?"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Max Participants
              </label>
              <select
                name="maxParticipants"
                value={newSession.maxParticipants}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
              >
                {[2, 3, 4, 5, 6, 8, 10].map(num => (
                  <option key={num} value={num}>{num} participants</option>
                ))}
              </select>
            </div>
            
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white rounded-lg transition-colors"
              >
                {loading ? 'Creating...' : 'Create Session'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const DeleteConfirmationModal = ({ session, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 dark:bg-red-900/30 rounded-full mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white text-center mb-2">
            Delete Study Session
          </h3>
          <p className="text-gray-600 dark:text-gray-300 text-center mb-6">
            Are you sure you want to delete "<span className="font-semibold">{session?.name}</span>"? This action cannot be undone and all session data will be permanently lost.
          </p>
          <div className="flex justify-center space-x-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
            >
              Delete Session
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Simple color generator for participant cursors 
function getParticipantColor(uid) {
  const colors = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
    '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1'
  ];
  const index = uid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
  return colors[index];
}

export default StudySessions;