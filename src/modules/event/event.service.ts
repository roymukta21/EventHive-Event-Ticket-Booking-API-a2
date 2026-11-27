import pool from '../../config/db';
import AppError from '../../utils/AppError';

export interface ICreateEventInput {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface IUpdateEventInput {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
}

export const createEvent = async (input: ICreateEventInput) => {
  const { title, description, category, date, location, total_seats, price, organizer_id } =
    input;

  const result = await pool.query(
    `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [title, description, category, date, location, total_seats, price, organizer_id]
  );

  const row = result.rows[0];
  return {
    ...row,
    price: typeof row.price === 'number' ? row.price.toFixed(2) : String(row.price),
  };
};

export const getAllEvents = async (search?: string) => {
  let query = `
    SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
    FROM events
  `;
  const params: unknown[] = [];

  if (search && search.trim() !== '') {
    query += ` WHERE title ILIKE $1 OR description ILIKE $1`;
    params.push(`%${search.trim()}%`);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, params);
  return result.rows.map((row) => ({
    ...row,
    price: typeof row.price === 'number' ? row.price.toFixed(2) : String(row.price),
  }));
};

export const getEventById = async (id: number) => {
  // Query event with organizer details
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.id as user_id, u.name as user_name, u.email as user_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const row = result.rows[0];
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: typeof row.price === 'number' ? row.price.toFixed(2) : String(row.price),
    organizer_id: row.organizer_id,
    organizer: {
      id: row.user_id,
      name: row.user_name,
      email: row.user_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const updateEvent = async (
  eventId: number,
  userId: number,
  payload: IUpdateEventInput
) => {
  // 1. Check if event exists
  const eventRes = await pool.query(
    `SELECT id, total_seats, available_seats, organizer_id FROM events WHERE id = $1`,
    [eventId]
  );

  if (eventRes.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const existingEvent = eventRes.rows[0];

  // 2. Check ownership
  if (existingEvent.organizer_id !== userId) {
    throw new AppError('Forbidden: You can only update your own events', 403);
  }

  // 3. Handle seat adjustment if total_seats is being updated
  let newAvailableSeats = existingEvent.available_seats;
  if (payload.total_seats !== undefined) {
    // Count confirmed tickets sold
    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int as sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );

    const sold = soldRes.rows[0]?.sold || 0;
    if (payload.total_seats < sold) {
      throw new AppError(
        'Cannot reduce total seats below the number of confirmed tickets already sold',
        400
      );
    }

    newAvailableSeats = payload.total_seats - sold;
  }

  // 4. Build dynamic query
  const setClauses: string[] = [];
  const queryParams: unknown[] = [];
  let paramIndex = 1;

  if (payload.title !== undefined) {
    setClauses.push(`title = $${paramIndex++}`);
    queryParams.push(payload.title);
  }
  if (payload.description !== undefined) {
    setClauses.push(`description = $${paramIndex++}`);
    queryParams.push(payload.description);
  }
  if (payload.category !== undefined) {
    setClauses.push(`category = $${paramIndex++}`);
    queryParams.push(payload.category);
  }
  if (payload.date !== undefined) {
    setClauses.push(`date = $${paramIndex++}`);
    queryParams.push(payload.date);
  }
  if (payload.location !== undefined) {
    setClauses.push(`location = $${paramIndex++}`);
    queryParams.push(payload.location);
  }
  if (payload.total_seats !== undefined) {
    setClauses.push(`total_seats = $${paramIndex++}`);
    queryParams.push(payload.total_seats);
    setClauses.push(`available_seats = $${paramIndex++}`);
    queryParams.push(newAvailableSeats);
  }
  if (payload.price !== undefined) {
    setClauses.push(`price = $${paramIndex++}`);
    queryParams.push(payload.price);
  }

  setClauses.push(`updated_at = NOW()`);

  queryParams.push(eventId);
  const eventIdParamIndex = paramIndex;

  const updateQuery = `
    UPDATE events
    SET ${setClauses.join(', ')}
    WHERE id = $${eventIdParamIndex}
    RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
  `;

  const updatedRes = await pool.query(updateQuery, queryParams);
  const row = updatedRes.rows[0];
  return {
    ...row,
    price: typeof row.price === 'number' ? row.price.toFixed(2) : String(row.price),
  };
};

export const deleteEvent = async (eventId: number, userId: number) => {
  // 1. Check if event exists
  const eventRes = await pool.query(`SELECT id, organizer_id FROM events WHERE id = $1`, [
    eventId,
  ]);

  if (eventRes.rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const existingEvent = eventRes.rows[0];

  // 2. Check ownership
  if (existingEvent.organizer_id !== userId) {
    throw new AppError('Forbidden: You can only delete your own events', 403);
  }

  // 3. Check for confirmed bookings
  const confirmedRes = await pool.query(
    `SELECT COUNT(*)::int as count FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );

  const confirmedCount = confirmedRes.rows[0]?.count || 0;
  if (confirmedCount > 0) {
    throw new AppError('Cannot delete event with confirmed bookings', 400);
  }

  // 4. Delete event (cascade delete removes cancelled bookings)
  await pool.query(`DELETE FROM events WHERE id = $1`, [eventId]);

  return null;
};

export const EventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
