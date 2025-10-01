import express from 'express';
import db from '../config/database.js';
import { ensureAuthenticated } from '../middleware/auth.js';

const router = express.Router();

// Get chat messages for the user
router.get('/messages', ensureAuthenticated, async (req, res) => {
  try {
    let query, params;

    if (req.user.role === 'Admin') {
      // Admin can see messages from all interns and other admins
      query = `
        SELECT cm.*, u.name as sender_name, u.role as sender_role
        FROM chat_messages cm
        LEFT JOIN users u ON cm.sender_id = u.id
        WHERE (cm.target_role = 'Admin' OR cm.sender_id = ? OR cm.receiver_id = ?)
        ORDER BY cm.sent_at ASC
      `;
      params = [req.user.id, req.user.id];
    } else {
      // Intern can see messages from all admins and other interns
      query = `
        SELECT cm.*, u.name as sender_name, u.role as sender_role
        FROM chat_messages cm
        LEFT JOIN users u ON cm.sender_id = u.id
        WHERE (cm.target_role = 'Intern' OR cm.sender_id = ? OR cm.receiver_id = ?)
        ORDER BY cm.sent_at ASC
      `;
      params = [req.user.id, req.user.id];
    }

    const [messages] = await db.execute(query, params);
    res.json(messages);
  } catch (err) {
    console.error('Get chat messages error:', err);
    res.status(500).json({ error: 'Failed to fetch chat messages' });
  }
});

// Send a chat message
router.post('/send', ensureAuthenticated, async (req, res) => {
  try {
    const { message, target_role } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    // For now, we'll send to all users of the target role
    // In the future, this could be enhanced to send to specific users
    const targetRole = req.user.role === 'Admin' ? 'Intern' : 'Admin';

    await db.execute(
      'INSERT INTO chat_messages (sender_id, target_role, message) VALUES (?, ?, ?)',
      [req.user.id, targetRole, message.trim()]
    );

    res.json({ message: 'Message sent successfully' });
  } catch (err) {
    console.error('Send chat message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Mark messages as read (optional, for future enhancement)
router.post('/mark-read', ensureAuthenticated, async (req, res) => {
  try {
    const { message_ids } = req.body;

    if (!Array.isArray(message_ids)) {
      return res.status(400).json({ error: 'Message IDs must be an array' });
    }

    await db.execute(
      'UPDATE chat_messages SET is_read = TRUE WHERE id IN (?) AND sender_id != ?',
      [message_ids, req.user.id]
    );

    res.json({ message: 'Messages marked as read' });
  } catch (err) {
    console.error('Mark read error:', err);
    res.status(500).json({ error: 'Failed to mark messages as read' });
  }
});

export default router;
