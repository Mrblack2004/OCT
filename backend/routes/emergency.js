import express from 'express';
import twilio from 'twilio';
import { ensureAuthenticated } from '../middleware/auth.js';

const router = express.Router();

// Twilio configuration
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const emergencyPhoneNumber = process.env.EMERGENCY_PHONE_NUMBER;

const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

// Send emergency alert
router.post('/send-alert', ensureAuthenticated, async (req, res) => {
  try {
    const { message } = req.body;
    const user = req.user;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`🚨 Emergency alert from ${user.name} (${user.email}): ${message}`);

    // Send SMS if Twilio is configured
    if (client && twilioPhoneNumber && emergencyPhoneNumber) {
      try {
        await client.messages.create({
          body: `EMERGENCY ALERT from ${user.name} (${user.team}): ${message}`,
          from: twilioPhoneNumber,
          to: emergencyPhoneNumber,
        });
        console.log('✅ Emergency SMS sent successfully');
      } catch (smsError) {
        console.error('❌ Failed to send emergency SMS:', smsError);
      }
    } else {
      console.log('⚠️ Twilio not configured, SMS not sent');
    }

    res.json({ message: 'Emergency alert sent successfully' });
  } catch (error) {
    console.error('Emergency alert error:', error);
    res.status(500).json({ error: 'Failed to send emergency alert' });
  }
});

export default router;
