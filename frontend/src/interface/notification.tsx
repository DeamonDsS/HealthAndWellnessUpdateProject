export interface notificationPost {
  content: string;
  user_id: number;
  receiver_id: number;
  target_id: number;
  target_type_id: number;
  link: string;
}

export interface AppNotification {
  ID: number;
  content: string;
  is_read: boolean;
  link: string;
  CreatedAt: string;
  receiver_id: number;
  target_id: number;
  target_type_id: number;
}
