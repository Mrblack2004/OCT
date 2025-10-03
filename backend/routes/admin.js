import express from 'express';
import db from '../config/database.js';
import { ensureAuthenticated } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const router = express.Router();

/* -------------------- MULTER CONFIG -------------------- */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

/* -------------------- MEETING ROUTES -------------------- */

// Create meeting
router.post('/meetings', ensureAuthenticated, async (req, res) => {
  try {
    const { title, meeting_link, date_time, description } = req.body;
    if (!title || !meeting_link || !date_time) {
      return res.status(400).json({ error: 'Title, meeting link, and date/time are required' });
    }
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can create meetings' });
    }

    await db.execute(
      'INSERT INTO meetings (title, meeting_link, date_time, description, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, meeting_link, date_time, description || null, req.user.id]
    );

    // Send notification to all interns about the new meeting
    const [interns] = await db.execute('SELECT id FROM users WHERE role = ?', ['Intern']);
    for (const intern of interns) {
      await db.execute(
        'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
        [req.user.id, `Admin has scheduled a new meeting: ${title}`, intern.id, 'Intern']
      );
    }

    res.json({ message: 'Meeting created successfully' });
  } catch (err) {
    console.error('Create meeting error:', err);
    res.status(500).json({ error: 'Failed to create meeting' });
  }
});

// Get all meetings (for admin)
router.get('/meetings', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can view all meetings' });
    }

    const [rows] = await db.execute(`
      SELECT * FROM meetings
      ORDER BY date_time ASC
    `);

    res.json(rows);
  } catch (err) {
    console.error('Get meetings error:', err);
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

// Delete meeting (for admin)
router.delete('/meetings/:id', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can delete meetings' });
    }

    const meetingId = req.params.id;
    const [rows] = await db.execute(
      'SELECT * FROM meetings WHERE id = ?',
      [meetingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    await db.execute(
      'DELETE FROM meetings WHERE id = ?',
      [meetingId]
    );

    res.json({ message: 'Meeting deleted successfully' });
  } catch (err) {
    console.error('Delete meeting error:', err);
    res.status(500).json({ error: 'Failed to delete meeting' });
  }
});

/* -------------------- TASK ROUTES -------------------- */

// Create task
router.post('/tasks', ensureAuthenticated, async (req, res) => {
  try {
    const { title, description, deadline, assigned_to } = req.body;
    if (!title || !description || !deadline) {
      return res.status(400).json({ error: 'Title, description, and deadline are required' });
    }
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can create tasks' });
    }

    await db.execute(
      'INSERT INTO tasks (title, description, deadline, assigned_to, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, description, deadline, assigned_to || null, req.user.id]
    );

    // Send notification to intern(s) about the new task
    if (assigned_to) {
      // Send to specific intern
      await db.execute(
        'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
        [req.user.id, `Admin has assigned you a new task: ${title}`, assigned_to, 'Intern']
      );
    } else {
      // Send to all interns
      const [interns] = await db.execute('SELECT id FROM users WHERE role = ?', ['Intern']);
      for (const intern of interns) {
        await db.execute(
          'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
          [req.user.id, `Admin has assigned you a new task: ${title}`, intern.id, 'Intern']
        );
      }
    }

    res.json({ message: 'Task created successfully' });
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Get all tasks (for admin) with submission info
router.get('/tasks', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can view all tasks' });
    }

    const [rows] = await db.execute(`
      SELECT t.*, u.name as assigned_to_name, ts.id as submission_id, ts.file_path as submission_file_path, ts.is_late as submission_is_late
      FROM tasks t 
      LEFT JOIN users u ON t.assigned_to = u.id 
      LEFT JOIN task_submissions ts ON t.id = ts.task_id
      ORDER BY t.created_at DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error('Get tasks error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Get all interns (for task assignment)
router.get('/interns', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can view interns' });
    }

    const adminTeam = req.user.team;

    const [rows] = await db.execute(
      'SELECT id, name, email FROM users WHERE role = ? AND team = ?',
      ['Intern', adminTeam]
    );

    res.json(rows);
  } catch (err) {
    console.error('Get interns error:', err);
    res.status(500).json({ error: 'Failed to fetch interns' });
  }
});

/* -------------------- INTERNSHIP DURATION -------------------- */

router.post('/set-duration', ensureAuthenticated, async (req, res) => {
  try {
    const { intern_id, duration_months } = req.body;

    if (!intern_id) return res.status(400).json({ error: 'Intern ID is required' });
    if (!duration_months) return res.status(400).json({ error: 'Duration in months is required' });

    const internIdNum = parseInt(intern_id);
    const durationNum = parseInt(duration_months);

    if (isNaN(internIdNum) || internIdNum <= 0) return res.status(400).json({ error: 'Invalid intern ID' });
    if (isNaN(durationNum) || durationNum <= 0 || durationNum > 24) {
      return res.status(400).json({ error: 'Duration must be between 1 and 24 months' });
    }
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Only admins can set internship duration' });

    const [internCheck] = await db.execute(
      'SELECT id, name FROM users WHERE id = ? AND role = ?',
      [internIdNum, 'Intern']
    );
    if (internCheck.length === 0) return res.status(404).json({ error: 'Intern not found' });

    const start_date = new Date();
    const end_date = new Date(start_date);
    end_date.setMonth(end_date.getMonth() + durationNum);

    const [result] = await db.execute(`
      INSERT INTO internship_durations (intern_id, duration_months, start_date, end_date, set_by)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        duration_months = VALUES(duration_months),
        start_date = VALUES(start_date),
        end_date = VALUES(end_date),
        set_by = VALUES(set_by),
        updated_at = CURRENT_TIMESTAMP
    `, [internIdNum, durationNum, start_date, end_date, req.user.id]);

    if (result.affectedRows > 0) {
      // Send notification to the intern about their internship duration
      await db.execute(
        'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
        [req.user.id, `Your internship duration has been set to ${durationNum} months (from ${start_date.toISOString().split('T')[0]} to ${end_date.toISOString().split('T')[0]})`, internIdNum, 'Intern']
      );

      res.json({
        message: 'Internship duration set successfully',
        intern_name: internCheck[0].name,
        duration_months: durationNum,
        start_date: start_date.toISOString().split('T')[0],
        end_date: end_date.toISOString().split('T')[0]
      });
    } else {
      res.status(500).json({ error: 'Failed to update database - no changes made' });
    }
  } catch (err) {
    console.error('Set duration error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* -------------------- FILE SHARING -------------------- */

// Share a file with all interns or a specific intern
router.post('/share-file', ensureAuthenticated, upload.single('shared_file'), async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can share files.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file was uploaded.' });
    }

    const { originalname, filename } = req.file;
    const { intern_id } = req.body;

    // Store file_path as 'uploads/filename' for consistency
    const filePath = path.join('uploads', filename);

    await db.execute(
      'INSERT INTO shared_files (file_name, file_path, uploaded_by, intern_id) VALUES (?, ?, ?, ?)',
      [originalname, filePath, req.user.id, intern_id || null]
    );

    // Send notification to intern(s)
    if (intern_id) {
      // Send to specific intern
      await db.execute(
        'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
        [req.user.id, `Admin has shared a file: ${originalname}`, intern_id, 'Intern']
      );
    } else {
      // Send to all interns
      const [interns] = await db.execute('SELECT id FROM users WHERE role = ?', ['Intern']);
      for (const intern of interns) {
        await db.execute(
          'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
          [req.user.id, `Admin has shared a file: ${originalname}`, intern.id, 'Intern']
        );
      }
    }

    res.json({
      message: intern_id
        ? `File shared successfully with intern ID ${intern_id}`
        : 'File shared successfully with all interns'
    });
  } catch (err) {
    console.error('Share file error:', err);
    res.status(500).json({ error: 'Failed to share file due to a server error.' });
  }
});

// Intern fetches shared files
router.get('/my-files', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Intern') return res.status(403).json({ error: 'Only interns can access this' });

    const [files] = await db.execute(
      `SELECT id, file_name, file_path, uploaded_by, created_at 
       FROM shared_files 
       WHERE intern_id = ? OR intern_id IS NULL
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json(files);
  } catch (err) {
    console.error('Get my files error:', err);
    res.status(500).json({ error: 'Failed to fetch files' });
  }
});

// Download file
router.get('/download/:id', ensureAuthenticated, async (req, res) => {
  try {
    const fileId = req.params.id;
    const [rows] = await db.execute(
      'SELECT * FROM shared_files WHERE id = ?',
      [fileId]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'File not found' });
    const file = rows[0];

    if (req.user.role === 'Intern' && file.intern_id && file.intern_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to access this file' });
    }

    const filePath = path.join(__dirname, '../', file.file_path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on server' });

    res.download(filePath, file.file_name);
  } catch (err) {
    console.error('Download file error:', err);
    res.status(500).json({ error: 'Failed to download file' });
  }
});

// Delete shared file (admin only)
router.delete('/delete-file/:id', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can delete shared files.' });
    }

    const fileId = req.params.id;
    const [rows] = await db.execute(
      'SELECT * FROM shared_files WHERE id = ?',
      [fileId]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'File not found' });
    const file = rows[0];

    // Delete file from filesystem
    const filePath = path.join(__dirname, '../', file.file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete record from database
    await db.execute(
      'DELETE FROM shared_files WHERE id = ?',
      [fileId]
    );

    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    console.error('Delete file error:', err);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

/* -------------------- NOTIFICATIONS -------------------- */

// Send notification to a specific intern
router.post('/send-notification', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can send notifications' });
    }

    const { intern_id, message } = req.body;
    if (!intern_id || !message) {
      return res.status(400).json({ error: 'Intern ID and message are required' });
    }

    // Verify intern exists
    const [intern] = await db.execute(
      'SELECT id FROM users WHERE id = ? AND role = ?',
      [intern_id, 'Intern']
    );
    if (intern.length === 0) {
      return res.status(404).json({ error: 'Intern not found' });
    }

    await db.execute(
      'INSERT INTO messages (sender_id, content, receiver_id, target_role) VALUES (?, ?, ?, ?)',
      [req.user.id, message, intern_id, 'Intern']
    );

    res.json({ message: 'Notification sent successfully' });
  } catch (err) {
    console.error('Send notification error:', err);
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

// Get notifications sent by admin
router.get('/notifications-sent', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can view sent notifications' });
    }

    const [rows] = await db.execute(
      'SELECT * FROM messages WHERE sender_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    console.error('Get sent notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch sent notifications' });
  }
});

/* -------------------- INTERN DETAILS -------------------- */

router.get('/intern-details', ensureAuthenticated, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Forbidden: Only admins can access this.' });
  }
  try {
    const [interns] = await db.execute(
      'SELECT id, name, email FROM users WHERE role = ?',
      ['Intern']
    );

    const internDetails = await Promise.all(interns.map(async (intern) => {
      const [tasks] = await db.execute(`
        SELECT t.id, t.title, t.description, t.deadline, t.created_at,
          CASE WHEN ts.id IS NOT NULL THEN 'submitted' ELSE 'pending' END as status,
          CASE WHEN ts.is_late = 1 THEN 'late' ELSE 'on_time' END as submission_status,
          ts.id as submission_id
        FROM tasks t
        LEFT JOIN task_submissions ts ON t.id = ts.task_id AND ts.submitted_by = ?
        WHERE t.assigned_to IS NULL OR t.assigned_to = ?
      `, [intern.id, intern.id]);

      let completed_count = 0;
      let late_count = 0;
      let pending_count = 0;

      tasks.forEach(task => {
        if (task.status === 'submitted') {
          completed_count++;
          if (task.submission_status === 'late') {
            late_count++;
          }
        } else {
          pending_count++;
        }
      });

      return {
        id: intern.id,
        name: intern.name,
        email: intern.email,
        tasks: tasks.map(t => ({ ...t, status: t.status || 'pending' })),
        completed_count,
        pending_count,
        late_count
      };
    }));

    res.json(internDetails);
  } catch (err) {
    console.error('SERVER ERROR: GET /admin/intern-details ->', err);
    res.status(500).json({ error: 'Failed to fetch intern details due to a server error.' });
  }
});


// Download submitted task file by admin
router.get('/download-submission/:id', ensureAuthenticated, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only admins can download submitted files' });
    }

    const submissionId = req.params.id;
    const [rows] = await db.execute(
      'SELECT * FROM task_submissions WHERE id = ?',
      [submissionId]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Submission not found' });
    const submission = rows[0];

    if (!submission.file_path) return res.status(404).json({ error: 'No file submitted for this task' });

    const filePath = path.join(__dirname, '../uploads', submission.file_path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on server' });

    res.download(filePath);
  } catch (err) {
    console.error('Download submission error:', err);
    res.status(500).json({ error: 'Failed to download submission' });
  }
});

export default router;
