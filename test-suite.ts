import { newDb } from 'pg-mem';
import pool, { initDB } from './src/config/db';
import app from './src/app';
import http from 'http';

async function runTests() {
  console.log('🚀 Starting EventHive API Verification Suite...\n');

  // 1. Setup in-memory PostgreSQL
  const db = newDb();
  
  // Register necessary pg types/functions if needed
  db.public.registerFunction({
    name: 'now',
    returns: db.public.getType('timestamp with time zone') as any,
    implementation: () => new Date(),
  });

  const pgMock = db.adapters.createPg();
  const mockPool = new pgMock.Pool();

  // Patch pool methods
  (pool as any).query = mockPool.query.bind(mockPool);
  (pool as any).connect = mockPool.connect.bind(mockPool);

  // Initialize DB tables
  console.log('📦 Initializing in-memory DB tables...');
  await initDB();
  console.log('✅ Tables initialized.\n');

  // Start HTTP server
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`🌐 Server running at ${baseUrl}\n`);

  let passed = 0;
  let failed = 0;

  async function request(
    method: string,
    path: string,
    body?: any,
    token?: string
  ) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  }

  function assert(condition: boolean, testName: string, details?: any) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`, details ? details : '');
      failed++;
    }
  }

  try {
    // --- Test 0: Root endpoint ---
    console.log('🔍 Testing Root Health Endpoint:');
    const rootRes = await request('GET', '/');
    assert(rootRes.status === 200 && rootRes.data.success === true, 'GET / returns 200 with success message');

    // --- Test 1: Signup Organizer ---
    console.log('\n🔍 Testing Auth Module:');
    const orgSignup = await request('POST', '/api/v1/auth/signup', {
      name: 'Sarah Connor',
      email: 'sarah@eventhive.com',
      password: 'securePassword123',
      role: 'organizer',
    });
    assert(
      orgSignup.status === 201 &&
      orgSignup.data.success === true &&
      orgSignup.data.data.role === 'organizer' &&
      orgSignup.data.data.password === undefined,
      'POST /api/v1/auth/signup registers organizer without exposing password'
    );

    // Duplicate email
    const dupSignup = await request('POST', '/api/v1/auth/signup', {
      name: 'Sarah Connor Duplicate',
      email: 'sarah@eventhive.com',
      password: 'password123',
    });
    assert(dupSignup.status === 409 && dupSignup.data.success === false, 'POST /api/v1/auth/signup rejects duplicate email with 409');

    // Signup Attendee
    const attSignup = await request('POST', '/api/v1/auth/signup', {
      name: 'John Doe',
      email: 'john@eventhive.com',
      password: 'password123',
    });
    assert(
      attSignup.status === 201 &&
      attSignup.data.data.role === 'attendee',
      'POST /api/v1/auth/signup defaults role to attendee'
    );

    // Login Organizer
    const orgLogin = await request('POST', '/api/v1/auth/login', {
      email: 'sarah@eventhive.com',
      password: 'securePassword123',
    });
    assert(
      orgLogin.status === 200 &&
      orgLogin.data.success === true &&
      typeof orgLogin.data.data.token === 'string' &&
      orgLogin.data.data.user.role === 'organizer',
      'POST /api/v1/auth/login logs in organizer and returns JWT token'
    );
    const orgToken = orgLogin.data.data.token;

    // Login Attendee
    const attLogin = await request('POST', '/api/v1/auth/login', {
      email: 'john@eventhive.com',
      password: 'password123',
    });
    assert(
      attLogin.status === 200 &&
      attLogin.data.data.user.role === 'attendee',
      'POST /api/v1/auth/login logs in attendee'
    );
    const attToken = attLogin.data.data.token;

    // Login invalid credentials
    const badLogin = await request('POST', '/api/v1/auth/login', {
      email: 'sarah@eventhive.com',
      password: 'wrongpassword',
    });
    assert(badLogin.status === 401 && badLogin.data.success === false, 'POST /api/v1/auth/login rejects wrong password with 401');

    // --- Test 2: Events Module ---
    console.log('\n🔍 Testing Events Module:');
    // Attendee cannot create event
    const attCreateEvent = await request(
      'POST',
      '/api/v1/events',
      {
        title: 'Tech Talk',
        description: 'About tech',
        category: 'tech',
        date: new Date(Date.now() + 86400000 * 7).toISOString(),
        location: 'Dhaka',
        total_seats: 100,
        price: 500.0,
      },
      attToken
    );
    assert(attCreateEvent.status === 403, 'POST /api/v1/events rejects attendee with 403');

    // Organizer creates event
    const futureDate = new Date(Date.now() + 86400000 * 14).toISOString();
    const createEventRes = await request(
      'POST',
      '/api/v1/events',
      {
        title: 'TypeScript Advanced Architecture',
        description: 'Deep dive into enterprise TS patterns and modular design.',
        category: 'tech',
        date: futureDate,
        location: 'Dhaka Tech Hub',
        total_seats: 50,
        price: 1500.0,
      },
      orgToken
    );
    assert(
      createEventRes.status === 201 &&
      createEventRes.data.success === true &&
      createEventRes.data.data.available_seats === 50 &&
      createEventRes.data.data.organizer_id === orgLogin.data.data.user.id,
      'POST /api/v1/events creates event with available_seats = total_seats'
    );
    const eventId = createEventRes.data.data.id;

    // Get all events
    const allEvents = await request('GET', '/api/v1/events');
    assert(
      allEvents.status === 200 &&
      Array.isArray(allEvents.data.data) &&
      allEvents.data.data.length >= 1,
      'GET /api/v1/events returns list of events'
    );

    // Search events
    const searchRes = await request('GET', '/api/v1/events?search=Architecture');
    assert(
      searchRes.status === 200 &&
      searchRes.data.data.length === 1 &&
      searchRes.data.data[0].title.includes('Architecture'),
      'GET /api/v1/events?search=... performs ILIKE partial match search'
    );

    // Get single event
    const singleEvent = await request('GET', `/api/v1/events/${eventId}`);
    assert(
      singleEvent.status === 200 &&
      singleEvent.data.data.id === eventId &&
      singleEvent.data.data.organizer.name === 'Sarah Connor',
      'GET /api/v1/events/:id returns event with populated organizer object'
    );

    // Update event
    const updateEventRes = await request(
      'PATCH',
      `/api/v1/events/${eventId}`,
      {
        title: 'TypeScript Masterclass',
        total_seats: 60,
      },
      orgToken
    );
    assert(
      updateEventRes.status === 200 &&
      updateEventRes.data.data.title === 'TypeScript Masterclass' &&
      updateEventRes.data.data.total_seats === 60 &&
      updateEventRes.data.data.available_seats === 60,
      'PATCH /api/v1/events/:id updates fields and recalculates available_seats'
    );

    // Non-owner cannot update
    const nonOwnerUpdate = await request(
      'PATCH',
      `/api/v1/events/${eventId}`,
      { title: 'Hacked Title' },
      attToken
    );
    assert(nonOwnerUpdate.status === 403, 'PATCH /api/v1/events/:id rejects non-owner with 403');

    // --- Test 3: Bookings Module ---
    console.log('\n🔍 Testing Bookings Module:');
    // Organizer cannot book own event
    const orgBookOwn = await request(
      'POST',
      '/api/v1/bookings',
      { event_id: eventId, tickets_booked: 2 },
      orgToken
    );
    assert(orgBookOwn.status === 403, 'POST /api/v1/bookings rejects organizer booking own event with 403');

    // Attendee books tickets
    const bookRes = await request(
      'POST',
      '/api/v1/bookings',
      { event_id: eventId, tickets_booked: 2 },
      attToken
    );
    assert(
      bookRes.status === 201 &&
      bookRes.data.success === true &&
      bookRes.data.data.tickets_booked === 2 &&
      bookRes.data.data.total_price === '3000.00' &&
      bookRes.data.data.status === 'confirmed',
      'POST /api/v1/bookings books tickets with total_price calculated'
    );
    const bookingId = bookRes.data.data.id;

    // Check available_seats decremented on event
    const eventAfterBooking = await request('GET', `/api/v1/events/${eventId}`);
    assert(
      eventAfterBooking.data.data.available_seats === 58,
      'Event available_seats correctly decremented to 58 (60 - 2)'
    );

    // Get user bookings
    const userBookings = await request('GET', '/api/v1/bookings', undefined, attToken);
    assert(
      userBookings.status === 200 &&
      Array.isArray(userBookings.data.data) &&
      userBookings.data.data.length === 1 &&
      userBookings.data.data[0].event.title === 'TypeScript Masterclass',
      'GET /api/v1/bookings returns user bookings with populated event'
    );

    // Deleting event with confirmed bookings must fail
    const delEventBlocked = await request('DELETE', `/api/v1/events/${eventId}`, undefined, orgToken);
    assert(
      delEventBlocked.status === 400 && delEventBlocked.data.success === false,
      'DELETE /api/v1/events/:id prohibits deleting event with confirmed bookings (400)'
    );

    // Cancel booking
    const cancelRes = await request('PATCH', `/api/v1/bookings/${bookingId}/cancel`, undefined, attToken);
    assert(
      cancelRes.status === 200 &&
      cancelRes.data.success === true &&
      cancelRes.data.data.status === 'cancelled',
      'PATCH /api/v1/bookings/:id/cancel cancels booking'
    );

    // Cancel already cancelled booking returns 409
    const cancelAgain = await request('PATCH', `/api/v1/bookings/${bookingId}/cancel`, undefined, attToken);
    assert(
      cancelAgain.status === 409,
      'Cancelling an already cancelled booking returns 409 Conflict'
    );

    // Check available_seats restored
    const eventAfterCancel = await request('GET', `/api/v1/events/${eventId}`);
    assert(
      eventAfterCancel.data.data.available_seats === 60,
      'Available seats restored to 60 after cancellation'
    );

    // Now delete event succeeds (since only cancelled bookings exist)
    const delEventSuccess = await request('DELETE', `/api/v1/events/${eventId}`, undefined, orgToken);
    assert(
      delEventSuccess.status === 200 && delEventSuccess.data.data === null,
      'DELETE /api/v1/events/:id succeeds when no confirmed bookings exist'
    );

    // Get event now returns 404
    const getDeletedEvent = await request('GET', `/api/v1/events/${eventId}`);
    assert(getDeletedEvent.status === 404, 'GET /api/v1/events/:id returns 404 for deleted event');

    // --- Test 4: Comprehensive Edge Cases ---
    console.log('\n🔍 Testing Edge Cases & Guardrails:');

    // 404 on unknown route
    const notFoundRes = await request('GET', '/api/v1/non-existent-route');
    assert(
      notFoundRes.status === 404 && notFoundRes.data.message === 'Route not found',
      'Unmatched route returns 404 with standard message'
    );

    // Missing token on protected route
    const noTokenRes = await request('GET', '/api/v1/bookings');
    assert(noTokenRes.status === 401, 'Protected route without token returns 401 Unauthorized');

    // Invalid token format
    const badTokenRes = await request('GET', '/api/v1/bookings', undefined, 'invalid.token.here');
    assert(badTokenRes.status === 401, 'Protected route with corrupted token returns 401 Unauthorized');

    // Create event with past date
    const pastDate = new Date(Date.now() - 86400000 * 5).toISOString();
    const pastEventRes = await request(
      'POST',
      '/api/v1/events',
      {
        title: 'Past Event',
        description: 'Already happened',
        category: 'tech',
        date: pastDate,
        location: 'Dhaka',
        total_seats: 10,
        price: 100.0,
      },
      orgToken
    );
    const pastEventId = pastEventRes.data.data.id;

    // Booking past event should fail with 400
    const bookPastRes = await request(
      'POST',
      '/api/v1/bookings',
      { event_id: pastEventId, tickets_booked: 1 },
      attToken
    );
    assert(
      bookPastRes.status === 400 && bookPastRes.data.message.includes('already passed'),
      'Booking an event that has already passed returns 400 Bad Request'
    );

    // Create event with 2 seats for sold out test
    const limitedEventRes = await request(
      'POST',
      '/api/v1/events',
      {
        title: 'Limited Event',
        description: 'Only 2 seats',
        category: 'tech',
        date: new Date(Date.now() + 86400000 * 3).toISOString(),
        location: 'Dhaka',
        total_seats: 2,
        price: 200.0,
      },
      orgToken
    );
    const limitedEventId = limitedEventRes.data.data.id;

    // Book 1 ticket
    await request(
      'POST',
      '/api/v1/bookings',
      { event_id: limitedEventId, tickets_booked: 1 },
      attToken
    );

    // Attempt to book 2 more (only 1 available)
    const overbookRes = await request(
      'POST',
      '/api/v1/bookings',
      { event_id: limitedEventId, tickets_booked: 2 },
      attToken
    );
    assert(
      overbookRes.status === 400 && overbookRes.data.message.includes('Insufficient available seats'),
      'Booking more tickets than available returns 400 Insufficient seats'
    );

    // Attempt to reduce total_seats below confirmed tickets sold
    const invalidReduceSeats = await request(
      'PATCH',
      `/api/v1/events/${limitedEventId}`,
      { total_seats: 0 },
      orgToken
    );
    assert(
      invalidReduceSeats.status === 400,
      'Reducing total_seats below sold tickets or <= 0 returns 400 Bad Request'
    );

    // Empty update body returns 400
    const emptyUpdate = await request('PATCH', `/api/v1/events/${limitedEventId}`, {}, orgToken);
    assert(
      emptyUpdate.status === 400,
      'Empty update body returns 400 Bad Request'
    );

    console.log(`\n========================================`);
    console.log(`🎉 ALL TESTS COMPLETED: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================\n`);

  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
