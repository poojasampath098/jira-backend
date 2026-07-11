import { google, calendar_v3 } from "googleapis";
import { calendarConfig } from "../config/env";

export interface CalendarEvent {
  title: string;
  startTime: string;
  endTime: string;
}

export class CalendarService {
  private calendar: calendar_v3.Calendar;

  constructor() {
    const oauth2Client = new google.auth.OAuth2(
      calendarConfig.clientId,
      calendarConfig.clientSecret
    );

    oauth2Client.setCredentials({
      refresh_token: calendarConfig.refreshToken,
    });

    this.calendar = google.calendar({ version: "v3", auth: oauth2Client });
  }

  async getTodayEvents(): Promise<CalendarEvent[]> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const { data } = await this.calendar.events.list({
      calendarId: "primary",
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
    });

    return (data.items ?? []).map((event) => ({
      title: event.summary ?? "(no title)",
      startTime: event.start?.dateTime ?? event.start?.date ?? "",
      endTime: event.end?.dateTime ?? event.end?.date ?? "",
    }));
  }
}
