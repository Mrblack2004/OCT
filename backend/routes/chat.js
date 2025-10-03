 import express from 'express';
import db from '../config/database.js';
import { ensureAuthenticated } from '../middleware/auth.js';

const router = express.Router();

// Get chat messages for the user
router.get('/messages', ensureAuthenticated, async (req, res) => {
  try {
    console.log('Fetch messages request:', { user: req.user.id, team: req.user.team });
    // Get all chat messages for the user's team (group chat)
    const query = `
      SELECT cm.*, u.name as sender_name, u.role as sender_role
      FROM chat_messages cm
      LEFT JOIN users u ON cm.sender_id = u.id
      WHERE u.team = ? AND cm.receiver_id IS NULL
      ORDER BY cm.sent_at ASC
    `;
    const params = [req.user.team];

    const [messages] = await db.execute(query, params);
    console.log('Fetched messages:', messages.length);
    res.json(messages);
  } catch (err) {
    console.error('Get chat messages error:', err);
    res.status(500).json({ error: 'Failed to fetch chat messages' });
  }
});

// Send a chat message
router.post('/send', ensureAuthenticated, async (req, res) => {
  try {
    console.log('Send message request:', { user: req.user.id, team: req.user.team, message: req.body.message });
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    // Insert message as group message with receiver_id null
    const [result] = await db.execute(
      'INSERT INTO chat_messages (sender_id, receiver_id, message) VALUES (?, NULL, ?)',
      [req.user.id, message.trim()]
    );
    console.log('Insert result:', result);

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
