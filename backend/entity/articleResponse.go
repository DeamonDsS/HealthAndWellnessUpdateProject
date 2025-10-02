package entity

import "time"

type ArticleResponse struct {
	ID         uint       `json:"ID"`
	CreatedAt  time.Time  `json:"CreatedAt"`
	UpdatedAt  time.Time  `json:"UpdatedAt"`
	DeletedAt  *time.Time `json:"DeletedAt,omitempty"`
	ViewsCount int64      `json:"views_count"`
	LikeCount  int64      `json:"like_count"`
	ShareCount   int64	    `json:"share_count"`
	UserID     uint       `json:"user_id"`
	User       struct {
		UserName  string `json:"user_name"`
		AvatarURL string `json:"avatar_url"`
	} `json:"User"`
	Title       string `json:"title"`
	Description string `json:"description"`
	CoverURL    string `json:"cover_url"`
	CategoryID  uint   `json:"category_id"`
	Contents    string `json:"contents"`
	Category    struct {
		Name string `json:"category_name"`
	}
	StatusID uint `json:"status_id"`
	Tags     []struct {
		ID   uint   `json:"ID"`
		Name string `json:"name"`
	} `json:"Tags"`
	Comments []struct {
		ID uint `json:"ID"`
	} `json:"Comments,omitempty"`
	Files []struct {
		ID      uint   `json:"ID"`
		FileURL string `json:"file_url"`
	}
}
