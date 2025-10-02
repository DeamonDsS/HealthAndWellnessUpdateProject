export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface User {
  ID?: number;
  user_name?: string;
  email?: string;
  role_id: number;
  Roles?: {
    name?: string;
  };
  avatar_url?: string;
  is_online?: boolean;
  is_email_verified?:boolean
}

export interface Role {
  ID: number;
  Name: string;
}

export interface Category {
  ID: number;
  category_name: string;
  icon_path: string;
}
