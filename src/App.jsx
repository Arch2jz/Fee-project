import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import LogWorkout from './pages/LogWorkout';
import History from './pages/History';
import WorkoutDetail from './pages/WorkoutDetail';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  const [workouts, setWorkouts] = useState([]);
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('liftly_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('liftly_user');
      return null;
    }
  });

  

  // 1. Load workouts from MySQL whenever user logs in
  useEffect(() => {
    if (!user?.user_id) {
      setWorkouts([]);
      return;
    }

    fetch(`http://localhost:5001/api/workouts/${user.user_id}`)
      .then((res) => res.json())
      .then((data) => setWorkouts(data))
      .catch((err) => console.error('DB Fetch Error:', err));
  }, [user]);

  const handleLogin = (userData) => {
    // userData is { user_id, username } from the backend
    setUser(userData);
    localStorage.setItem('liftly_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setWorkouts([]);
    localStorage.removeItem('liftly_user');
  };

  // 2. Save new workout to MySQL
  const handleAddWorkout = async (newWorkout) => {
    const payload = { ...newWorkout, user_id: user.user_id };

    try {
      const res = await fetch('http://localhost:5001/api/workouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const saved = await res.json();
        setWorkouts((prev) => [saved, ...prev]);
      }
    } catch (err) {
      console.error('Failed to save workout:', err);
    }
  };

  // 3. Delete workout from MySQL
  const handleDeleteWorkout = async (id) => {
    try {
      const res = await fetch(`http://localhost:5001/api/workouts/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setWorkouts((prev) => prev.filter((w) => w.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete workout:', err);
    }
  };

  return (
    <div className="app-layout">
      <Navbar user={user?.username} onLogout={handleLogout} />
      <main className="main-content">
        <Routes>
          {/* Public / Auth Route */}
          <Route
            path="/login"
            element={user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />}
          />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute user={user}>
                <Dashboard workouts={workouts} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/log"
            element={
              <ProtectedRoute user={user}>
                <LogWorkout onAdd={handleAddWorkout} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute user={user}>
                <History workouts={workouts} onDelete={handleDeleteWorkout} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workout/:id"
            element={
              <ProtectedRoute user={user}>
                <WorkoutDetail workouts={workouts} />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}