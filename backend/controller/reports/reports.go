package reports

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services"
)

func CreateReport(c *gin.Context) {
	claims := c.MustGet("token").(*services.JwtClaim)
	userID := claims.UserID
	db := config.DB()
	var input struct {
		TargetID     uint   `json:"target_id" binding:"required"`
		TargetTypeID uint   `json:"target_type_id" binding:"required"`
		Reason       string `json:"reason" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง", "details": err.Error()})
		return
	}

	report := entity.Report{
		UserID:       userID,
		TargetID:     input.TargetID,
		TargetTypeID: input.TargetTypeID,
		Reason:       input.Reason,
		StatusID:     8,
	}

	if err := db.Create(&report).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถสร้างรายงานได้"})
		return
	}
	services.ActivityLog(c, 1, 4, report.ID,services.GetTokenUser(c))

	c.JSON(http.StatusCreated, gin.H{"message": "ส่งรายงานสำเร็จ", "report": report})
}

type Pagination struct {
	Page     int `form:"page,default=1"`
	PageSize int `form:"page_size,default=20"`
}

const (
	TargetTypeArticle = 1
	TargetTypeComment = 6
)

func GetAllReport(c *gin.Context) {
	var pagination Pagination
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

	search := strings.TrimSpace(c.Query("search"))
	statusID := c.Query("status_id")
	typeReport := strings.TrimSpace(c.DefaultQuery("type", "article"))

	db := config.DB()

	var summaryStats struct {
		TotalReports    int64 `json:"total_reports"`
		PendingReports  int64 `json:"pending_reports"`
		ResolvedReports int64 `json:"resolved_reports"`
		RejectedReports int64 `json:"rejected_reports"`
	}

	// Get summary for the specific report type
	var targetTypeID int
	switch typeReport {
	case "article":
		targetTypeID = TargetTypeArticle
	case "comment":
		targetTypeID = TargetTypeComment
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "type must be 'article' or 'comment'"})
		return
	}
	db.Table("reports").Where("target_type_id = ?", targetTypeID).Count(&summaryStats.TotalReports)

	// Count by status
	db.Table("reports").Where("target_type_id = ? AND status_id = ?", targetTypeID, 8).Count(&summaryStats.PendingReports)   // Pending
	db.Table("reports").Where("target_type_id = ? AND status_id = ?", targetTypeID, 9).Count(&summaryStats.ResolvedReports)  // Resolved/Done
	db.Table("reports").Where("target_type_id = ? AND status_id = ?", targetTypeID, 10).Count(&summaryStats.RejectedReports) // Rejected

	var totalCount int64

	var reports interface{}

	switch typeReport {
	case "article":
		type ArticleReportResp struct {
			ReportID       uint      `json:"report_id"`
			ArticleID      uint      `json:"article_id"`
			Title          string    `json:"title"`
			CoverURL       string    `json:"cover_url"`
			OwnerID        uint      `json:"owner_id"`
			OwnerName      string    `json:"owner_name"`
			OwnerAvatar    string    `json:"owner_avatar"`
			ReporterID     string    `json:"reporter_id"`
			ReporterName   string    `json:"reporter_name"`
			ReporterAvatar string    `json:"reporter_avatar"`
			Reason         string    `json:"reason"`
			CreatedAt      time.Time `json:"created_at"`
			Status         string    `json:"status"`
		}

		query := db.Table("reports").
			Select(`
				reports.id        AS report_id,
				articles.id       AS article_id,
				articles.title    AS title,
				articles.cover_url AS cover_url,   
				owner.id   AS owner_id,
				owner.user_name   AS owner_name,
				owner.avatar_url  AS owner_avatar,
				reporter.id AS reporter_id,
				reporter.user_name AS reporter_name,
				reporter.avatar_url AS reporter_avatar,
				reports.reason    AS reason,
				reports.created_at AS created_at,
				statuses.id     AS status 
				     
			`).
			Joins("JOIN articles ON articles.id = reports.target_id").
			Joins("JOIN users AS owner ON owner.id = articles.user_id").
			Joins("JOIN users AS reporter ON reporter.id = reports.user_id").
			Joins("JOIN statuses ON statuses.id = reports.status_id").
			Where("reports.target_type_id = ?", TargetTypeArticle)

		if statusID != "" {
			query = query.Where("reports.status_id = ?", statusID)
		}

		if search != "" {
			like := "%" + search + "%"
			query = query.Where(
				"(articles.title LIKE ? OR articles.description LIKE ? OR articles.contents LIKE ? OR reports.reason LIKE ? OR reporter_name LIKE ? OR owner_name LIKE ? )",
				like, like, like, like, like, like,
			)
		}

		// นับ
		query.Count(&totalCount)

		var data []ArticleReportResp
		if err := query.
			Order("reports.created_at DESC").
			Offset(offset).
			Limit(pagination.PageSize).
			Scan(&data).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		reports = data

	case "comment":
		type CommentReportResp struct {
			ReportID       uint      `json:"report_id"`
			CommentID      uint      `json:"comment_id"`
			Content        string    `json:"content"`
			OwnerID        uint      `json:"owner_id"`
			OwnerName      string    `json:"owner_name"`
			OwnerAvatar    string    `json:"owner_avatar"`
			ReporterID     string    `json:"reporter_id"`
			ReporterName   string    `json:"reporter_name"`
			ReporterAvatar string    `json:"reporter_avatar"`
			Reason         string    `json:"reason"`
			CreatedAt      time.Time `json:"created_at"`
			Status         string    `json:"status"`
		}

		query := db.Table("reports").
			Select(`
			        reports.id  AS report_id,
			        comments.id AS comment_id,
                    comments.content,
					owner.id   AS owner_id,
					reporter.id AS reporter_id,
                    owner.user_name AS owner_name,
                    reporter.user_name AS reporter_name,
					owner.avatar_url  AS owner_avatar,
				    reporter.avatar_url AS reporter_avatar,
                    reports.reason,
                    reports.created_at,
                    statuses.id AS status`).
			Joins("JOIN comments ON comments.id = reports.target_id").
			Joins("JOIN users AS owner ON owner.id = comments.user_id").
			Joins("JOIN users AS reporter ON reporter.id = reports.user_id").
			Joins("JOIN statuses ON statuses.id = reports.status_id").
			Where("reports.target_type_id = ?", TargetTypeComment)

		if statusID != "" {
			query = query.Where("reports.status_id = ?", statusID)
		}

		if search != "" {
			like := "%" + search + "%"
			query = query.Where(
				"(comments.content LIKE ? OR reports.reason LIKE ? OR reporter_name LIKE ? OR owner_name LIKE ? )",
				like, like, like, like, 
			)
		}

		query.Count(&totalCount)

		var data []CommentReportResp
		if err := query.
			Order("reports.created_at DESC").
			Offset(offset).
			Limit(pagination.PageSize).
			Scan(&data).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		reports = data

	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "type must be 'article' or 'comment'"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":        reports,
		"page":        pagination.Page,
		"page_size":   pagination.PageSize,
		"total_count": totalCount,
		"total_pages": (totalCount + int64(pagination.PageSize) - 1) / int64(pagination.PageSize),
		"summary": gin.H{
			"total_reports":    summaryStats.TotalReports,
			"pending_reports":  summaryStats.PendingReports,
			"resolved_reports": summaryStats.ResolvedReports,
			"rejected_reports": summaryStats.RejectedReports,
		},
	})
}

func UpdateStatusReport(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()
	var report entity.Report
	if err := db.First(&report, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Report not found"})
		return
	}
	var input entity.Report
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	report.StatusID = input.StatusID
	if err := db.Save(&report).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, report)
}
