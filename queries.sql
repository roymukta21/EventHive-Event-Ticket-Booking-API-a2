
-- ==========================================
-- Query 1: Retrieve all bookings with user
-- and event information
-- ==========================================

SELECT
    b.id AS booking_id,
    u.name AS attendee_name,
    e.id AS event_id,
    e.title AS event_title,
    b.tickets_booked,
    b.total_price,
    b.status
FROM bookings b
INNER JOIN users u
    ON b.attendee_id = u.id
INNER JOIN events e
    ON b.event_id = e.id
ORDER BY b.id ASC;


-- ==========================================
-- Query 2: Find events that have never been booked
-- ==========================================

SELECT
    e.id AS event_id,
    e.title,
    e.category
FROM events e
WHERE NOT EXISTS (
    SELECT 1
    FROM bookings b
    WHERE b.event_id = e.id
)
ORDER BY e.id ASC;


-- ==========================================
-- Query 3: Find available technology events
-- ==========================================

SELECT
    id AS event_id,
    title,
    available_seats,
    price
FROM events
WHERE category = 'technology'
    AND available_seats > 0
    AND date >= '2027-02-01 09:00:00+06'::TIMESTAMPTZ
ORDER BY date ASC, id ASC;


-- ==========================================
-- Query 4: Calculate confirmed booking statistics
-- for events with more than 2 confirmed bookings
-- ==========================================

SELECT
    e.id AS event_id,
    e.title,
    COUNT(b.id) AS confirmed_bookings,
    SUM(b.tickets_booked) AS tickets_sold,
    SUM(b.total_price) AS revenue
FROM events e
INNER JOIN bookings b
    ON e.id = b.event_id
WHERE b.status = 'confirmed'
GROUP BY e.id, e.title
HAVING COUNT(b.id) > 2
ORDER BY revenue DESC, e.id ASC;
