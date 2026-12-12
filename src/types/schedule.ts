export interface ScheduleData {
  title: string;
  start_datetime: string;
  end_datetime: string;
  location: string;
  description: string;
}

export interface ScheduleHistoryItem {
  id: string;
  createdAt: string;
  sourceLabel: string;
  schedule: ScheduleData;
}
