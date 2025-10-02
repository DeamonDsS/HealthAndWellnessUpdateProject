// Interface for comment data
export interface CommentData {
  content: string;
  article_id: number;
  parent_id?: number | null;
  user_id: number;
}
export interface Comment {
  CreatedAt: string;
  ID: number;
  content: string;
  article_id: number;
  user_id: number;
  parent_id?: number;
  created_at: string;
  updated_at: string;
  User: {
    id: number;
    user_name: string;
    avatar_url: string;
    email: string;
  };
  Replies?: Comment[];
}

///

export interface ApiCommentResponse {
  comment_id: number;
  parent_id: number;
  article_id: number;
  content: string;
  owner_name: string;
  owner_avatar: string;
  created_at: string;
  deleted_at: string;
}
export interface ApiResComment {
  data: ApiCommentResponse[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}
export interface ReportCommentResponse {
  report_id: Number;
  comment_id: number;
  content: string;
  owner_name: string;
  reporter_name: string;
  reason: string;
  created_at: string;
  status: string;
  owner_id: number;
  reporter_id: number;
  owner_avatar: string;
  reporter_avatar: string;
  article?: {
    views_count?: number;
    User?: {
      avatar_url?: string;
    };
  };
}

export interface ApiResReportCM {
  data: ReportCommentResponse[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
  summary: ReportSummary;
}
export interface ReportSummary {
  total_reports: number;
  pending_reports: number;
  resolved_reports: number;
  rejected_reports: number;
}
