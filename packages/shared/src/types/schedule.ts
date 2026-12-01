export interface Schedule {
  id: string;
  name: string;
  playlistId: string;
  deviceId?: string | null; // Null means global schedule for all standees
  startTime: string; // e.g. "08:00"
  endTime: string;   // e.g. "20:00"
  daysOfWeek: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduleDto {
  name: string;
  playlistId: string;
  deviceId?: string | null;
  startTime: string;
  endTime: string;
  daysOfWeek: number[];
  isActive?: boolean;
}
