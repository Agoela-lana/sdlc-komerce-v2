export interface APIMeta {
  message: string;
  code: number;
  status: string;
}

export interface APIResponse<T> {
  meta: APIMeta;
  data: T;
}

export interface RoleResponse {
  id: number;
  name: string;
  description: string;
}

export interface UserBrief {
  id: number;
  name: string;
  email?: string;
  profile_picture?: string;
}

export interface UserResponse {
  id: number;
  komerce_id?: number | null;
  name: string;
  email: string;
  profile_picture: string;
  clickup_id?: string;
  gitlab_token?: string;
  has_gitlab_token?: boolean;
  role_id?: number | null;
  /** Normalized to empty string when backend returns null */
  role_name: string;
  target_point: number;
  has_api_key?: boolean;
  joined_at?: string;
}

export interface ProductResponse {
  id: number;
  name: string;
  logo: string;
}

export interface ProductStatusResponse {
  id: number;
  product_id: number;
  name: string;
  color: string;
  icon: string;
  order_index: number;
  is_default: boolean;
}

export interface TagResponse {
  id: number;
  tag_id?: number;
  name: string;
  color: string;
}
