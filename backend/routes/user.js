import express from 'express';
import db from '../config/database.js';
import { ensureAuthenticated } from '../middleware/auth.js';
const router = express.Router();

// Update user profile
router.post('/complete-profile', ensureAuthenticated, async (req, res) => {
  try {
    const { name, phone, role, team } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!name || !phone || !role || !team) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['Intern', 'Admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    if (!['ROS', 'CAD', 'PCB', 'WEB DEVELOPMENT', 'GRAPHIC DESIGNING'].includes(team)) {
      return res.status(400).json({ error: 'Invalid team' });
    }

    // Update user in database
    await db.execute(
      'UPDATE users SET name = ?, phone = ?, role = ?, team = ? WHERE id = ?',
      [name, phone, role, team, userId]
    );

    // Fetch updated user
    const [updatedUser] = await db.execute(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    // Update the user object in the session
    req.user = updatedUser[0];
    res.json({
      message: 'Profile updated successfully',
      user: updatedUser[0]
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Set user team
router.post('/set-team', ensureAuthenticated, async (req, res) => {
  try {
    const { team } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!team) {
      return res.status(400).json({ error: 'Team is required' });
    }

    if (!['ROS', 'CAD', 'PCB', 'WEB DEVELOPMENT', 'GRAPHIC DESIGNING'].includes(team)) {
      return res.status(400).json({ error: 'Invalid team' });
    }

    // Update user in database
    await db.execute(
      'UPDATE users SET team = ? WHERE id = ?',
      [team, userId]
    );

    // Fetch updated user
    const [updatedUser] = await db.execute(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    // Update the user object in the session
    req.user = updatedUser[0];
    res.json({
      message: 'Team updated successfully',
      user: updatedUser[0]
    });
  } catch (error) {
    console.error('Team update error:', error);
    res.status(500).json({ error: 'Failed to update team' });
  }
});

// Get user profile
router.get('/profile', ensureAuthenticated, (req, res) => {
  res.json({ user: req.user });
});

// Get team members
router.get('/team-members', ensureAuthenticated, async (req, res) => {
  try {
    const userTeam = req.user.team;
    const [members] = await db.execute(
      'SELECT id, name, email, role FROM users WHERE team = ? AND id != ?',
      [userTeam, req.user.id]
    );
    res.json(members);
  } catch (error) {
    console.error('Get team members error:', error);
    res.status(500).json({ error: 'Failed to fetch team members' });
  }
});

export default router;
