package point

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/utils/access"
	"github.com/healthy/utils/authctx"
)

type PointPayload struct {
	Point  uint `json:"point"`
	UserID uint `json:"user_id"`
}

type RankedPoint struct {
	Rank int `json:"rank"`
	entity.Point
}

func pageParams(c *gin.Context) (limit, offset int) {
	limit, _ = strconv.Atoi(c.DefaultQuery("limit", "100"))
	if limit < 1 || limit > 100 {
		limit = 100
	}
	offset, _ = strconv.Atoi(c.DefaultQuery("offset", "0"))
	if offset < 0 {
		offset = 0
	}
	return
}

func userExists(id uint) bool {
	var n int64
	config.DB().Model(&entity.User{}).Where("id = ?", id).Count(&n)
	return n > 0
}

func GetAll(c *gin.Context) {
	limit, offset := pageParams(c)
	var rows []entity.Point
	if err := config.DB().Preload("User", access.PublicUser).
		Order("id asc").Limit(limit).Offset(offset).Find(&rows).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, rows)
}

func Get(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var row entity.Point
	if err := config.DB().Preload("User", access.PublicUser).First(&row, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Point not found"})
		return
	}
	c.JSON(http.StatusOK, row)
}

// POST /point (admin เท่านั้นที่ route)
func Create(c *gin.Context) {
	var p PointPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	if !userExists(p.UserID) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid user_id"})
		return
	}
	row := entity.Point{Point: p.Point, UserID: p.UserID}
	if err := config.DB().Create(&row).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Point Create success", "data": row})
}

// PUT /point/:id (admin เท่านั้นที่ route)
func Update(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	var p PointPayload
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}
	if !userExists(p.UserID) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid user_id"})
		return
	}
	db := config.DB()
	var row entity.Point
	if err := db.First(&row, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "point record not found"})
		return
	}
	row.Point = p.Point
	row.UserID = p.UserID
	if err := db.Save(&row).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Point updated", "data": row})
}

// DELETE /point/:id (admin เท่านั้นที่ route)
func Delete(c *gin.Context) {
	id, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}
	db := config.DB()
	var row entity.Point
	if err := db.First(&row, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}
	if err := db.Delete(&row).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": row.ID})
}

func GetAllByPoint(c *gin.Context) {
	limit, offset := pageParams(c)
	var rows []entity.Point
	if err := config.DB().Preload("User", access.PublicUser).
		Order("point desc, id asc").Limit(limit).Offset(offset).Find(&rows).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, rows)
}

func GetByUserID(c *gin.Context) {
	uid, ok := access.RequireUserParam(c, "id")
	if !ok {
		return
	}
	var row entity.Point
	if err := config.DB().Preload("User", access.PublicUser).
		Where("user_id = ?", uid).First(&row).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Point not found for user"})
		return
	}
	c.JSON(http.StatusOK, row)
}

func GetRankedPoints(c *gin.Context) {
	limit, offset := pageParams(c)
	var rows []entity.Point
	if err := config.DB().Preload("User", access.PublicUser).
		Order("point desc, id asc").Limit(limit).Offset(offset).Find(&rows).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	ranked := make([]RankedPoint, 0, len(rows))
	for i, p := range rows {
		ranked = append(ranked, RankedPoint{Rank: offset + i + 1, Point: p})
	}
	c.JSON(http.StatusOK, ranked)
}