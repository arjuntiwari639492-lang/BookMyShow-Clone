import { db } from '../config/db.js';

export async function getEvents(req, res, next) {
  try {
    const { category, city } = req.query;
    let query = 'SELECT * FROM events WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category LIKE ?';
      params.push(`%${category}%`);
    }

    if (city) {
      query += ' AND city = ?';
      params.push(city);
    }

    query += ' ORDER BY created_at DESC';
    const events = db.prepare(query).all(...params);

    res.json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventById(req, res, next) {
  try {
    const { id } = req.params;
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    res.json({
      success: true,
      event,
    });
  } catch (err) {
    next(err);
  }
}
