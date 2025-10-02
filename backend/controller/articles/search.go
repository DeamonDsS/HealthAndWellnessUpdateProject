package articles

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

// Struct สำหรับ summary data
type DataSummary struct {
	TotalArticles      int64            `json:"total_articles"`
	TotalLikes         int64            `json:"total_likes"`
	TotalViews         int64            `json:"total_views"`
	TotalShares        int64            `json:"total_shares"`
	TotalComments      int64            `json:"total_comments"`
	StatusDistribution map[string]int64 `json:"status_distribution"`
	TopArticles        []TopArticle     `json:"top_articles"`
	MonthlyViews       []MonthlyView    `json:"monthly_views"`
	TrendData          TrendDataSummary `json:"trend_data"`
}

type TrendDataSummary struct {
	Day   []TrendItem `json:"day"`
	Week  []TrendItem `json:"week"`
	Month []TrendItem `json:"month"`
	Year  []TrendItem `json:"year"`
}

type TrendItem struct {
	Label string `json:"label"`
	Views int64  `json:"views"`
	Date  string `json:"date"`
}

type TopArticle struct {
	ID         uint   `json:"ID"`
	Title      string `json:"title"`
	ViewsCount int64  `json:"views_count"`
	StatusID   uint   `json:"status_id"`
}

type MonthlyView struct {
	Month string `json:"month"`
	Views int64  `json:"views"`
}

// Helper function สำหรับแปลง status ID เป็นข้อความ
func getStatusText(statusID uint) string {
	switch statusID {
	case 1:
		return "Draft"
	case 2:
		return "Review"
	case 3:
		return "Published"
	case 4:
		return "Rejected"
	case 5:
		return "Archived"
	case 7:
		return "Pending Edit"
	default:
		return "Other"
	}
}

// Helper function สำหรับสร้าง monthly views
func generateTrendData(logs []entity.ActivityLog, period string) []TrendItem {
	var trends []TrendItem
	now := time.Now()

	switch period {
	case "day": // Last 24 hours (hourly)
		for i := 23; i >= 0; i-- {
			targetHour := now.Add(time.Duration(-i) * time.Hour)
			hourStart := time.Date(targetHour.Year(), targetHour.Month(), targetHour.Day(), targetHour.Hour(), 0, 0, 0, targetHour.Location())
			hourEnd := hourStart.Add(time.Hour)

			views := int64(0)
			for _, log := range logs {
				if log.ActionID == 10 && log.CreatedAt.After(hourStart) && log.CreatedAt.Before(hourEnd) {
					views++
				}
			}
			trends = append(trends, TrendItem{
				Label: targetHour.Format("15:04"),
				Views: views,
				Date:  targetHour.Format(time.RFC3339),
			})
		}
	case "week": // Last 7 days (daily)
		// daysOfWeek := []string{"อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"}
		daysOfWeek := []string{"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"}
		for i := 6; i >= 0; i-- {
			targetDay := now.AddDate(0, 0, -i)
			dayStart := time.Date(targetDay.Year(), targetDay.Month(), targetDay.Day(), 0, 0, 0, 0, targetDay.Location())
			dayEnd := dayStart.AddDate(0, 0, 1).Add(-time.Nanosecond) // End of the day

			views := int64(0)
			for _, log := range logs {
				if log.ActionID == 10 && log.CreatedAt.After(dayStart) && log.CreatedAt.Before(dayEnd) {
					views++
				}
			}
			trends = append(trends, TrendItem{
				Label: daysOfWeek[targetDay.Weekday()],
				Views: views,
				Date:  targetDay.Format(time.RFC3339),
			})
		}
	case "month": // Last 30 days (daily)
		for i := 29; i >= 0; i-- {
			targetDay := now.AddDate(0, 0, -i)
			dayStart := time.Date(targetDay.Year(), targetDay.Month(), targetDay.Day(), 0, 0, 0, 0, targetDay.Location())
			dayEnd := dayStart.AddDate(0, 0, 1).Add(-time.Nanosecond)

			views := int64(0)
			for _, log := range logs {
				if log.ActionID == 10 && log.CreatedAt.After(dayStart) && log.CreatedAt.Before(dayEnd) {
					views++
				}
			}
			trends = append(trends, TrendItem{
				Label: targetDay.Format("2 Jan"), 
				Views: views,
				Date:  targetDay.Format(time.RFC3339),
			})
		}
	case "year": // Last 12 months (monthly)
		// months := []string{"ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."}
		months := []string{"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"}
		for i := 11; i >= 0; i-- {
			targetMonth := now.AddDate(0, -i, 0)
			monthStart := time.Date(targetMonth.Year(), targetMonth.Month(), 1, 0, 0, 0, 0, targetMonth.Location())
			monthEnd := monthStart.AddDate(0, 1, 0).Add(-time.Nanosecond)

			views := int64(0)
			for _, log := range logs {
				if log.ActionID == 10 && log.CreatedAt.After(monthStart) && log.CreatedAt.Before(monthEnd) {
					views++
				}
			}
			trends = append(trends, TrendItem{
				Label: months[targetMonth.Month()-1],
				Views: views,
				Date:  targetMonth.Format(time.RFC3339),
			})
		}
	}
	return trends
}

func generateMonthlyViews(logs []entity.ActivityLog) []MonthlyView {
	months := []string{"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"}
	monthlyData := make(map[string]int64)

	// Initialize last 12 months
	currentTime := time.Now()
	for i := 11; i >= 0; i-- {
		date := currentTime.AddDate(0, -i, 0)
		monthKey := fmt.Sprintf("%s %d", months[date.Month()-1], date.Year())
		monthlyData[monthKey] = 0
	}

	fmt.Println("=== Debug: Activity Logs ===")
	for i, log := range logs {
		fmt.Printf("[%d] ID=%d, ActionID=%d,Owner=%d CreatedAt=%v\n", i, log.ID, log.UserID, log.ActionID, log.CreatedAt)

		// นับเฉพาะ action_id = 10
		if log.ActionID == 10 {
			month := log.CreatedAt.Month() - 1
			year := log.CreatedAt.Year()
			monthKey := fmt.Sprintf("%s %d", months[month], year)
			if _, exists := monthlyData[monthKey]; exists {
				monthlyData[monthKey] += 1
			}
		}
	}

	fmt.Println("=== Debug: Monthly Data ===")
	for month, count := range monthlyData {
		fmt.Printf("%s: %d\n", month, count)
	}

	// Convert to slice maintaining order
	var result []MonthlyView
	for i := 11; i >= 0; i-- {
		date := currentTime.AddDate(0, -i, 0)
		monthKey := fmt.Sprintf("%s %d", months[date.Month()-1], date.Year())
		result = append(result, MonthlyView{
			Month: monthKey,
			Views: monthlyData[monthKey],
		})
	}

	return result
}

func SearchArticles(c *gin.Context) {
	var userID uint = 0
	if token, exists := c.Get("token"); exists {
		claims := token.(*services.JwtClaim)
		userID = claims.UserID
	}

	fmt.Printf("[SearchArticles] USER (userID=%d) is accessing articles\n", userID)

	statusID := c.Query("status_id")
	search := c.Query("search")
	selfOnly := c.DefaultQuery("self_only", "false")
	categoryID := c.Query("category_id")
	tagIDsStr := c.Query("tag_ids")
	isPublicPage := c.Query("public") == "true"

	var pagination entity.Pagination
	if err := c.ShouldBindQuery(&pagination); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pagination parameters"})
		return
	}
	if pagination.Page <= 0 {
		pagination.Page = 1
	}
	if pagination.PageSize <= 0 {
		pagination.PageSize = 20
	}
	offset := (pagination.Page - 1) * pagination.PageSize

	db := config.DB()
	query := db.Model(&entity.Article{}).Distinct()

	var isAdmin bool
	var isLoggedIn bool

	if userID != 0 {
		var currentUser entity.User
		if err := db.First(&currentUser, userID).Error; err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "ไม่สามารถดึงข้อมูลผู้ใช้ได้"})
			return
		}
		isAdmin = currentUser.RoleID == 1
		isLoggedIn = true
	}
	fmt.Print("isPublicPage,isPublicPage", isPublicPage)
	// Public page: เฉพาะบทความที่เผยแพร่แล้ว
	if isPublicPage {
		query = query.Where("status_id = ?", 3)
	} else if isLoggedIn {
		// Admin
		if isAdmin {
			if selfOnly == "true" {
				query = query.Where("user_id = ?", userID)
			} else if selfOnly == "false" {
				query = query.Unscoped()
			}
			if statusID != "" {
				query = query.Where("status_id = ?", statusID)
			}
		} else {
			// Non-admin
			if selfOnly == "true" {
				query = query.Where("user_id = ?", userID)
				if statusID != "" && statusID != "5" && statusID != "6" {
					query = query.Where("status_id = ?", statusID)
				}
			}
		}
	}

	if categoryID != "" {
		query = query.Where("category_id = ?", categoryID)
	}

	if search != "" {
		query = query.Where(
			"title LIKE ? OR description LIKE ? OR contents LIKE ?",
			"%"+search+"%", "%"+search+"%", "%"+search+"%",
		)
	}
	if tagIDsStr != "" {
		tagIDs := strings.Split(tagIDsStr, ",")
		query = query.Joins("JOIN article_tags ON article_tags.article_id = articles.id").
			Where("article_tags.tag_id IN ?", tagIDs)
	}

	var totalCount int64
	if err := query.Count(&totalCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถนับจำนวนบทความได้"})
		return
	}

	var articles []entity.Article
	if err := query.Preload("User").
		Preload("Tags").
		Preload("Comments").
		Order("updated_at DESC").
		Limit(pagination.PageSize).
		Offset(offset).
		Find(&articles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "ไม่สามารถดึงบทความได้",
			"details": err.Error(),
		})
		return
	}

	// Mapping ข้อมูลลงใน struct แบบย่อ
	var responseData []entity.ArticleResponse
	for _, a := range articles {
		var r entity.ArticleResponse
		r.ID = a.ID
		r.CreatedAt = a.CreatedAt
		r.UpdatedAt = a.UpdatedAt
		if a.DeletedAt.Valid {
			r.DeletedAt = &a.DeletedAt.Time
		}
		r.ViewsCount = a.ViewsCount
		r.LikeCount = a.LikeCount
		r.ShareCount = a.ShareCount
		r.UserID = a.UserID
		r.User.UserName = a.User.UserName
		r.User.AvatarURL = a.User.AvatarURL
		r.Title = a.Title
		r.Description = a.Description
		r.CoverURL = a.CoverURL
		r.CategoryID = a.CategoryID
		r.StatusID = a.StatusID

		for _, tag := range a.Tags {
			r.Tags = append(r.Tags, struct {
				ID   uint   `json:"ID"`
				Name string `json:"name"`
			}{
				ID:   tag.ID,
				Name: tag.Name,
			})
		}

		for _, comment := range a.Comments {
			r.Comments = append(r.Comments, struct {
				ID uint `json:"ID"`
			}{
				ID: comment.ID,
			})
		}

		for _, file := range a.Files {
			r.Files = append(r.Files, struct {
				ID      uint   `json:"ID"`
				FileURL string `json:"file_url"`
			}{
				ID:      file.ID,
				FileURL: file.FileURL,
			})
		}

		responseData = append(responseData, r)
	}

	// ===============================
	// สร้าง Summary Data
	// ===============================

	// ดึงข้อมูลทั้งหมดสำหรับ summary (ไม่จำกัดด้วย pagination)
	var allArticles []entity.Article
	var allViews []entity.ActivityLog
	summaryQuery := db.Model(&entity.Article{}).Distinct()

	// ใช้เงื่อนไขเดียวกันกับการดึงข้อมูลหลัก แต่ไม่มี limit/offset
	if isLoggedIn {
		if isAdmin {
			summaryQuery = summaryQuery.Unscoped()
			if selfOnly == "true" {
				summaryQuery = summaryQuery.Where("user_id = ?", userID)
			}
		} else {
			if selfOnly == "true" {
				summaryQuery = summaryQuery.Where("user_id = ?", userID)
			} else {
				summaryQuery = summaryQuery.Where("status_id = ?", 3)
			}
		}
	} else {
		summaryQuery = summaryQuery.Where("status_id = ?", 3)
	}

	if categoryID != "" {
		summaryQuery = summaryQuery.Where("category_id = ?", categoryID)
	}
	if statusID != "" && isAdmin {
		summaryQuery = summaryQuery.Where("status_id = ?", statusID)
	}
	if statusID != "" && !isAdmin && isLoggedIn && statusID != "5" && statusID != "6" {
		summaryQuery = summaryQuery.Where("status_id = ?", statusID)
	}
	if search != "" {
		summaryQuery = summaryQuery.Where(
			"title LIKE ? OR description LIKE ? OR contents LIKE ? OR user_name LIKE ?",
			"%"+search+"%", "%"+search+"%", "%"+search+"%", "%"+search+"%",
		)
	}
	if tagIDsStr != "" {
		tagIDs := strings.Split(tagIDsStr, ",")
		summaryQuery = summaryQuery.Joins("JOIN article_tags ON article_tags.article_id = articles.id").
			Where("article_tags.tag_id IN ?", tagIDs)
	}

	if err := summaryQuery.Preload("Comments").Find(&allArticles).Error; err != nil {
		// หากเกิดข้อผิดพลาด ให้ใช้ข้อมูลจาก articles ที่มีอยู่แทน
		allArticles = articles
	}

	// คำนวณ summary statistics
	var totalLikes int64 = 0
	var totalViews int64 = 0
	var totalComments int64 = 0
	var TotalShares	int64 = 0
	statusDistribution := make(map[string]int64)

	for _, article := range allArticles {
		totalLikes += article.LikeCount
		totalViews += article.ViewsCount
		TotalShares += article.ShareCount
		totalComments += int64(len(article.Comments))

		statusText := getStatusText(article.StatusID)
		statusDistribution[statusText]++
	}

	// Top 5 articles by views
	var topArticles []TopArticle
	if len(allArticles) > 0 {
		// Sort articles by views (simple bubble sort for small data)
		articlesCopy := make([]entity.Article, len(allArticles))
		copy(articlesCopy, allArticles)

		for i := 0; i < len(articlesCopy)-1; i++ {
			for j := 0; j < len(articlesCopy)-i-1; j++ {
				if articlesCopy[j].ViewsCount < articlesCopy[j+1].ViewsCount {
					articlesCopy[j], articlesCopy[j+1] = articlesCopy[j+1], articlesCopy[j]
				}
			}
		}

		limit := 5
		if len(articlesCopy) < limit {
			limit = len(articlesCopy)
		}

		for i := 0; i < limit; i++ {
			topArticles = append(topArticles, TopArticle{
				ID:         articlesCopy[i].ID,
				Title:      articlesCopy[i].Title,
				ViewsCount: articlesCopy[i].ViewsCount,
				StatusID:   articlesCopy[i].StatusID,
			})
		}
	}

	if isLoggedIn {
		logsQuery := db.Model(&entity.ActivityLog{}).
			Select("activity_logs.*").
			Joins("JOIN articles ON articles.id = activity_logs.target_id").
			Where("activity_logs.action_id = ?", 10).
			Where("activity_logs.target_type_id = ?", 1)

		if selfOnly == "true" {
			logsQuery = logsQuery.Where("articles.user_id = ?", userID)
		}

		if categoryID != "" {
			summaryQuery = summaryQuery.Where("category_id = ?", categoryID)
		}
		if statusID != "" && isAdmin {
			summaryQuery = summaryQuery.Where("status_id = ?", statusID)
		}
		if statusID != "" && !isAdmin && isLoggedIn && statusID != "5" && statusID != "6" {
			summaryQuery = summaryQuery.Where("status_id = ?", statusID)
		}
		if search != "" {
			summaryQuery = summaryQuery.Where(
				"title LIKE ? OR description LIKE ? OR contents LIKE ? OR user_name LIKE ?",
				"%"+search+"%", "%"+search+"%", "%"+search+"%", "%"+search+"%",
			)
		}
		if tagIDsStr != "" {
			tagIDs := strings.Split(tagIDsStr, ",")
			summaryQuery = summaryQuery.Joins("JOIN article_tags ON article_tags.article_id = articles.id").
				Where("article_tags.tag_id IN ?", tagIDs)
		}

		if err := logsQuery.Find(&allViews).Error; err != nil {
			allViews = []entity.ActivityLog{}
		}
	}

	// สร้าง monthly views
	monthlyViews := generateMonthlyViews(allViews)

	// สร้าง trend data สำหรับแต่ละช่วงเวลา
	dayTrend := generateTrendData(allViews, "day")
	weekTrend := generateTrendData(allViews, "week")
	monthTrend := generateTrendData(allViews, "month")
	yearTrend := generateTrendData(allViews, "year")

	// สร้าง summary object
	summary := DataSummary{
		TotalArticles:      totalCount,
		TotalLikes:         totalLikes,
		TotalViews:         totalViews,
		TotalComments:      totalComments,
		TotalShares:        TotalShares,
		StatusDistribution: statusDistribution,
		TopArticles:        topArticles,
		MonthlyViews:       monthlyViews,
		TrendData: TrendDataSummary{
			Day:   dayTrend,
			Week:  weekTrend,
			Month: monthTrend,
			Year:  yearTrend,
		},
	}

	// ส่ง response กลับ
	c.JSON(http.StatusOK, gin.H{
		"data":        responseData,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
		"summary":     summary,
	})
}