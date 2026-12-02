// routes/events.js
const express = require('express');
const supabase = require('../supabaseClient');

const router = express.Router();

// GET /api/events (returns active events sorted chronologically by event_date)
router.get('/', async (req, res) => {
  try {
    const { data: events, error } = await supabase
      .from('events')
      .select('*')
      .is('cancelled_at', null)
      .order('event_date', { ascending: true });
    if (error) throw error;
    res.json({ events });
  } catch (error) {
    console.error('[GET /events]', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
