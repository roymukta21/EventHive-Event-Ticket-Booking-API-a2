import pool from '../../config/db';
import AppError from '../../utils/AppError';

export interface ICreateBookingInput {
  event_id: number;
  tickets_booked: number;
  attendee_id: number;
}

export const createBooking = async (input: ICreateBookingInput) => {
  const { event_id, tickets_booked, attendee_id } = input;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch event with row-level lock for concurrency safety
    const eventRes = await client.query(
      `SELECT id, date, available_seats, price, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [event_id]
    );

    if (eventRes.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = eventRes.rows[0];

    // 2. Organizers cannot book their own events
    if (event.organizer_id === attendee_id) {
      throw new AppError('Organizers cannot book tickets for their own events', 403);
    }

    // 3. Check if event date has passed
    const eventDate = new Date(event.date);
    if (eventDate.getTime() < Date.now()) {
      throw new AppError('Cannot book tickets for an event that has already passed', 400);
    }

    // 4. Check available seats
    if (event.available_seats < tickets_booked) {
      throw new AppError('Insufficient available seats for this event', 400);
    }

    // 5. Calculate total_price
    const pricePerTicket = parseFloat(event.price);
    const totalPrice = (pricePerTicket * tickets_booked).toFixed(2);

    // 6. Decrement available seats on event
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1::int,
           updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id]
    );

    // 7. Insert booking record
    const bookingRes = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event_id, attendee_id, tickets_booked, totalPrice]
    );

    await client.query('COMMIT');
    const row = bookingRes.rows[0];
    return {
      ...row,
      total_price:
        typeof row.total_price === 'number'
          ? row.total_price.toFixed(2)
          : parseFloat(row.total_price).toFixed(2),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getUserBookings = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id as event_id, e.title as event_title, e.date as event_date, e.location as event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price:
      typeof row.total_price === 'number'
        ? row.total_price.toFixed(2)
        : parseFloat(row.total_price).toFixed(2),
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBooking = async (bookingId: number, userId: number) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch booking with row lock
    const bookingRes = await client.query(
      `SELECT id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
       FROM bookings
       WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );

    if (bookingRes.rows.length === 0) {
      throw new AppError('Booking not found', 404);
    }

    const booking = bookingRes.rows[0];

    // 2. Check ownership
    if (booking.attendee_id !== userId) {
      throw new AppError('Forbidden: You can only cancel your own bookings', 403);
    }

    // 3. Check if already cancelled
    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 409);
    }

    // 4. Fetch associated event to check date
    const eventRes = await client.query(
      `SELECT id, date, available_seats FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id]
    );

    if (eventRes.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = eventRes.rows[0];
    const eventDate = new Date(event.date);
    if (eventDate.getTime() < Date.now()) {
      throw new AppError('Cannot cancel booking for an event that has already passed', 400);
    }

    // 5. Update booking status to cancelled
    const updatedBookingRes = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );

    // 6. Return seats back to event
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1::int,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query('COMMIT');
    const row = updatedBookingRes.rows[0];
    return {
      ...row,
      total_price:
        typeof row.total_price === 'number'
          ? row.total_price.toFixed(2)
          : parseFloat(row.total_price).toFixed(2),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const BookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
