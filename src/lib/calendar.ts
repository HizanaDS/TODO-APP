export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink?: string;
}

/**
 * Fetch calendar events starting from the beginning of today to the end of today.
 */
export async function fetchTodayEvents(accessToken: string): Promise<CalendarEvent[]> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const params = new URLSearchParams({
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
  });

  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Google Calendar request failed: ${res.statusText}. Code ${res.status}. Response: ${errorBody}`);
  }

  const data = await res.json();
  return data.items || [];
}

/**
 * Create an event in the user's primary calendar.
 */
export async function createCalendarEvent(
  accessToken: string,
  summary: string,
  description: string,
  startTime: string,
  durationMinutes: number = 30
): Promise<CalendarEvent> {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + durationMinutes * 60000);

  const body = {
    summary,
    description,
    start: {
      dateTime: start.toISOString(),
    },
    end: {
      dateTime: end.toISOString(),
    },
  };

  const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Google Calendar insert event failed: ${res.statusText}. Code ${res.status}. Response: ${errorBody}`);
  }

  return await res.json();
}
