import React, { useState, useEffect } from 'react';
import { auth } from './firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import './index.css';

// Available color themes for the app
const colorSchemes = {
  blue: {
    primary: { 50: '#f0f9ff', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8' },
    name: 'Ocean Blue',
    emoji: '🔵'
  },
  green: {
    primary: { 50: '#f0fdf4', 500: '#22c55e', 600: '#16a34a', 700: '#15803d' },
    name: 'Forest Green',
    emoji: '🟢'
  },
  purple: {
    primary: { 50: '#faf5ff', 500: '#a855f7', 600: '#9333ea', 700: '#7c3aed' },
    name: 'Royal Purple',
    emoji: '🟣'
  },
  orange: {
    primary: { 50: '#fff7ed', 500: '#f97316', 600: '#ea580c', 700: '#c2410c' },
    name: 'Sunset Orange',
    emoji: '🟠'
  }
};

function App() {
  const [user, setUser] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [colorScheme, setColorScheme] = useState('blue');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Load user preferences from localStorage on app start
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode');
    const savedColorScheme = localStorage.getItem('colorScheme');
    
    if (savedDarkMode) setDarkMode(JSON.parse(savedDarkMode));
    if (savedColorScheme) setColorScheme(savedColorScheme);
    
    // Auto-detect system dark mode preference if no setting saved
    if (!savedDarkMode && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }

    // Close mobile menu on resize to desktop
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Apply theme preferences whenever they change
  useEffect(() => {
    // Save preferences to localStorage
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    localStorage.setItem('colorScheme', colorScheme);
    
    // Toggle dark mode class on document
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    // Apply custom color scheme CSS variables
    const scheme = colorSchemes[colorScheme];
    document.documentElement.style.setProperty('--color-primary-50', scheme.primary[50]);
    document.documentElement.style.setProperty('--color-primary-500', scheme.primary[500]);
    document.documentElement.style.setProperty('--color-primary-600', scheme.primary[600]);
    document.documentElement.style.setProperty('--color-primary-700', scheme.primary[700]);
  }, [darkMode, colorScheme]);

  // Monitor authentication state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = () => {
    signOut(auth);
    setIsMobileMenuOpen(false);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowColorPicker(false);
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className={`min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200`}>
      {/* App Header with Navigation */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* App Logo */}
            <div className="flex items-center">
              <h1 className="text-xl md:text-2xl font-bold text-primary-600 dark:text-primary-400">
                StudySync
              </h1>
            </div>
            
            {/* Desktop Header Controls */}
            <div className="hidden md:flex items-center space-x-3">
              {/* Color Theme Picker */}
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowColorPicker(!showColorPicker);
                  }}
                  className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Change color theme"
                >
                  🎨
                </button>
                
                {/* Color Theme Dropdown */}
                {showColorPicker && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                    <div className="p-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                        Colour Scheme
                      </h3>
                      {Object.entries(colorSchemes).map(([key, scheme]) => (
                        <button
                          key={key}
                          onClick={() => {
                            setColorScheme(key);
                            setShowColorPicker(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors ${
                            colorScheme === key
                              ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                              : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                        >
                          <span className="flex items-center">
                            <span className="mr-2">{scheme.emoji}</span>
                            {scheme.name}
                          </span>
                          {colorScheme === key && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Dark/Light Mode Toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>

              {/* Sign Out Button (shown when user is logged in) */}
              {user && (
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center space-x-2">
              {/* Quick theme toggle for mobile */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>

          {/* Mobile Menu Dropdown */}
          {isMobileMenuOpen && (
            <div className="md:hidden bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-3">
              <div className="space-y-3">
                {/* Color Theme Picker for Mobile */}
                <div className="px-4">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    Colour Scheme
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(colorSchemes).map(([key, scheme]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setColorScheme(key);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`flex items-center justify-center p-3 rounded-lg border transition-colors ${
                          colorScheme === key
                            ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 text-primary-700 dark:text-primary-300'
                            : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                        }`}
                      >
                        <span className="mr-2">{scheme.emoji}</span>
                        <span className="text-sm">{scheme.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sign Out Button for Mobile */}
                {user && (
                  <div className="px-4 pt-2 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={handleSignOut}
                      className="w-full px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-[calc(100vh-4rem)]">
        {user ? <Dashboard user={user} /> : <Auth />}
      </main>

      {/* Mobile Bottom Navigation for logged-in users */}
      {user && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-3">
          <div className="flex justify-around items-center">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="flex flex-col items-center p-2 rounded-lg transition-colors"
            >
              <span className="text-lg">{darkMode ? '☀️' : '🌙'}</span>
              <span className="text-xs mt-1 text-gray-600 dark:text-gray-400">
                {darkMode ? 'Light' : 'Dark'}
              </span>
            </button>
            
            <button
              onClick={() => setShowColorPicker(true)}
              className="flex flex-col items-center p-2 rounded-lg transition-colors"
            >
              <span className="text-lg">🎨</span>
              <span className="text-xs mt-1 text-gray-600 dark:text-gray-400">
                Theme
              </span>
            </button>

            <button
              onClick={handleSignOut}
              className="flex flex-col items-center p-2 rounded-lg transition-colors"
            >
              <span className="text-lg">🚪</span>
              <span className="text-xs mt-1 text-gray-600 dark:text-gray-400">
                Sign Out
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;