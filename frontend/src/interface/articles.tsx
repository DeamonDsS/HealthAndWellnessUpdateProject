export interface ArticleFile {
  ID?: number;
  file_url: string;
  article_id: number;
  created_at?: string;
  updated_at?: string;
}

export interface ArticleFile {
  ID?: number;
  file_url: string;
  article_id: number;
  created_at?: string;
  updated_at?: string;
}
export interface Tag {
  ID: number;
  name?: string;
}
export interface ArticleData {
  ID?: number;
  title?: string;
  description?: string;
  cover_url?: string;
  contents: string;
  user_id?: number;
  User?: {
    ID?: number;
    user_name: string;
    avatar_url?: string;
  };
  category_id: number;
  Category?: { category_name: string };
  status_id: number;
  Status?: {
    name?: string;
    name_th?: string;
  };
  Tags: Tag[];
  views_count?: number;
  like_count?: number;
  share_count?: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  Files: Files[];
}

export interface Files {
  ID: number
  file_url?: string
  file_type?: string
  file_size?: string
}

export interface ArticleDataPost {
  title?: string;
  description?: string;
  cover_url?: string;
  contents?: string;
  user_id?: number;
  category_id?: number;
  status_id?: number;
  tags?: number[];
}

export interface PaginatedArticlesResponse {
  data: ArticleData[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface ArticleDataPost {
  title?: string;
  description?: string;
  cover_url?: string;
  contents?: string;
  user_id?: number;
  category_id?: number;
  status_id?: number;
  tags?: number[];
}

export interface Category {
  ID: number;
  category_name: string;
  cover: string;
  icon_path: string;
}

//respone api

export interface ApiResArticle {
  data: ArticleData[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}
export interface ApiResReportArt {
  data: ReportArticleResponse[];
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


//summary articles
export interface DataSummary {
  total_articles: number;
  total_likes: number;
  total_views: number;
  total_comments: number;
  status_distribution: { [key: string]: number };
  top_articles: {
    ID: number;
    title: string;
    views_count: number;
    status_id: number;
  }[];
  monthly_views: { month: string; views: number }[];
}

//report articles

export interface ReportArticleResponse {
  report_id: number;
  article_id: number;
  title: string;
  cover_url:string;
  owner_id:number;
  owner_name: string;
  reporter_id:number;
  reporter_name: string;
  reason: string;
  created_at: string;
  status: string;
  owner_avatar: string;
  reporter_avatar: string;
  article?: {
    views_count?: number;
    User?: {
      avatar_url?: string;
    };
  };
}
