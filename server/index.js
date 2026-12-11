const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Abcde@12345',
  allowPublicKeyRetrieval: true,
  database: 'liftly_db'
});

// 1. Login / Auto-Register User
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length > 0) {
      return res.json({ user_id: rows[0].user_id, username: rows[0].username });
    }
    const [result] = await db.query(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, password]
    );
    res.json({ user_id: result.insertId, username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Fetch All Workouts for a User
app.get('/api/workouts/:userId', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT workout_id AS id, exercise, target_muscle AS targetMuscle, 
              sets, reps, weight, DATE_FORMAT(workout_date, '%Y-%m-%d') AS date 
       FROM workouts WHERE user_id = ? ORDER BY workout_date DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Insert a New Workout
app.post('/api/workouts', async (req, res) => {
  const { id, user_id, exercise, targetMuscle, sets, reps, weight, date } = req.body;
  try {
    await db.query(
      `INSERT INTO workouts (workout_id, user_id, exercise, target_muscle, sets, reps, weight, workout_date) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, user_id, exercise, targetMuscle, sets, reps, weight, date]
    );
    res.status(201).json({ id, exercise, targetMuscle, sets, reps, weight, date });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Delete a Workout
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM workouts WHERE workout_id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(5001, () => console.log('Backend running on http://localhost:5001'));    