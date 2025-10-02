package point

import(
	"net/http"
	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
)

type PointPayload struct{
	Point  uint  `json:"point"`
	UserID uint  `json:"user_id"`
}

type RankedPoint struct {
	Rank  int           `json:"rank"`
	entity.Point
}

func GetAll(c *gin.Context) {
	var point []entity.Point
	db := config.DB()

	if result := db.Preload("User").Find(&point); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, point)
}

func Get(c *gin.Context) {
	id := c.Param("id")
	var point entity.Point
	db := config.DB()

	if result := db.Preload("User").First(&point, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, point)
}

func Create(c *gin.Context) {
	var payload PointPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	point := entity.Point{
		Point: payload.Point,
		UserID: payload.UserID,
	}

	db := config.DB()
	if err := db.Create(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Point Create success", "data": point})
}

func Update(c *gin.Context) {
	id := c.Param("id")
	var payload PointPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	var point entity.Point
	db := config.DB()

	if err := db.First(&point, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "point record not found"})
		return
	}

	point.Point = payload.Point
	point.UserID = payload.UserID

	if err := db.Save(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Point updated", "data": point})
}

func Delete(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var point entity.Point
	if err := db.First(&point, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	if err := db.Delete(&point).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted", "id": point.ID})
}

func GetAllByPoint(c *gin.Context) {
	var point []entity.Point
	db := config.DB()

	result := db.Preload("User").Order("point desc").Find(&point)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, point)
}

// for Large Leaderboard
// func GetAllByPoint(c *gin.Context) {
// 	var points []entity.Point
// 	db := config.DB()

// 	limit := c.DefaultQuery("limit", "10")
// 	offset := c.DefaultQuery("offset", "0")

// 	if err := db.Preload("User").
// 		Order("point desc").
// 		Limit(limit).
// 		Offset(offset).
// 		Find(&points).Error; err != nil {
// 		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
// 		return
// 	}

// 	c.JSON(http.StatusOK, points)
// }

func GetByUserID(c *gin.Context) {
	userID := c.Param("id")
	var point entity.Point
	db := config.DB()

	if err := db.Preload("User").Where("user_id = ?", userID).First(&point).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Point not found for user"})
		return
	}

	c.JSON(http.StatusOK, point)
}

func GetRankedPoints(c *gin.Context) {
	var points []entity.Point
	db := config.DB()

	if err := db.Preload("User").Order("point desc").Find(&points).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var ranked []RankedPoint
	for i, p := range points {
		ranked = append(ranked, RankedPoint{
			Rank:  i + 1,
			Point: p,
		})
	}

	c.JSON(http.StatusOK, ranked)
}