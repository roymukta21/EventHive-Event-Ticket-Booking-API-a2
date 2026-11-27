export interface JwtUserPayload {
  id: number;
  role: 'attendee' | 'organizer';
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
