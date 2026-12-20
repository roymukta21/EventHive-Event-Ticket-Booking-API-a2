# EventHive – Event & Ticket Booking System

## Database Design Assignment

### 1. Project Overview

EventHive is an event and ticket booking management system built with PostgreSQL. It allows users to register as attendees or organizers, create events, book tickets, and manage their bookings.

The database is designed to maintain relationships between users, events, and bookings while ensuring data consistency and integrity.

### 2. Technology Used

- Database: PostgreSQL
- Database Management Tool: pgAdmin 4
- ER Diagram Tool: DrawSQL
- Query Language: SQL

### 3. Database Tables

The database consists of three main tables:

#### Users Table

Stores information about registered users.

| Attribute | Description |
|---|---|
| id | Primary key |
| name | User's full name |
| email | Unique email address |
| password | Hashed password |
| role | attendee or organizer |
| created_at | Account creation timestamp |
| updated_at | Last update timestamp |

#### Events Table

Stores information about events created by organizers.

| Attribute | Description |
|---|---|
| id | Primary key |
| title | Event title |
| description | Event details |
| category | Event category |
| date | Event date and time |
| location | Event location |
| total_seats | Total available capacity |
| available_seats | Remaining seats |
| price | Ticket price |
| organizer_id | Foreign key referencing users(id) |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

#### Bookings Table

Stores ticket booking information.

| Attribute | Description |
|---|---|
| id | Primary key |
| event_id | Foreign key referencing events(id) |
| attendee_id | Foreign key referencing users(id) |
| tickets_booked | Number of tickets booked |
| total_price | Total booking amount |
| status | confirmed or cancelled |
| created_at | Booking timestamp |
| updated_at | Last update timestamp |

### 4. Relationships

The database contains the following relationships:

1. Users and Events: One-to-Many. One organizer can create multiple events.
2. Users and Bookings: One-to-Many. One user can make multiple bookings.
3. Events and Bookings: One-to-Many. One event can have multiple bookings.

The Bookings table connects Users and Events and represents their Many-to-Many relationship.

### 5. Entity Relationship Diagram (ERD)

The ER diagram illustrates the database structure, primary keys, foreign keys, and relationships between the three tables.

**DrawSQL ERD Link:** https://drawsql.app/teams/mukta-roy/diagrams/eventhive

### 6. SQL Queries and Explanations

All four SQL queries are available in the
[`queries.sql`](https://github.com/roymukta21/EventHive-Event-Ticket-Booking-API-a2/blob/main/queries.sql)
file in this repository.

#### Query 1: Retrieve Booking Information

Uses INNER JOIN to retrieve booking information along with attendee names and event details from the three related tables.

#### Query 2: Find Events That Have Never Been Booked

Uses NOT EXISTS to identify events that do not have any associated booking records.

#### Query 3: Find Available Technology Events

Uses WHERE, AND, and ORDER BY to retrieve technology events that have available seats and are scheduled on or after the specified date.

#### Query 4: Calculate Booking Statistics

Uses GROUP BY, HAVING, COUNT, and SUM to calculate confirmed bookings, tickets sold, and revenue for events with more than two confirmed bookings.

### 7. Viva Video

**Viva Video Link:** https://drive.google.com/file/d/1kTfE_nVMEISQqhJ8ckhJohyWKgxMNkOz/view?usp=sharing
### 8. Important Design Considerations

- Primary keys uniquely identify records in each table.
- Foreign keys maintain relationships and referential integrity.
- Email addresses must be unique.
- Each event belongs to one organizer.
- Users can make multiple bookings for the same event.
- Ticket quantities must be greater than zero.
- Event capacity and available seats must remain valid.
- Booking status is restricted to confirmed or cancelled.
- Cancelled bookings are retained as booking history.
- Only confirmed bookings are included in sales and revenue calculations.

### 9. Conclusion

EventHive uses a relational database structure to manage users, events, and ticket bookings efficiently. PostgreSQL constraints, primary keys, foreign keys, and SQL queries help maintain data integrity and retrieve meaningful information from the database.

The project demonstrates practical knowledge of relational database design, SQL joins, subqueries, filtering, grouping, and aggregate functions.