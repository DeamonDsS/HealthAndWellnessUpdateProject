package rewards

import (
	"errors"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/entity"
	"github.com/healthy/services/points"
	"github.com/healthy/utils/authctx"
	"github.com/healthy/utils/timeutil"
	"gorm.io/gorm"
)

// CompleteTip: client บอกแค่ว่า tip ไหน ส่วนแต้มมาจาก DB
// ให้ได้ครั้งเดียวต่อ tip ต่อวัน (วันตามเวลาไทย) ด้วย ref ที่มีวันที่ต่อท้าย
func CompleteTip(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	tipID, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}

	var tip struct{ Point uint }
	err := config.DB().Model(&entity.HealthTip{}).
		Select("point").Where("id = ?", tipID).Take(&tip).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusNotFound, gin.H{"error": "tip not found"})
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	ref := fmt.Sprintf("tip%d:%s", tipID, timeutil.Today().Format("2006-01-02"))
	var given uint
	err = config.DB().Transaction(func(tx *gorm.DB) error {
		awarded, e := points.AwardPoints(tx, userID, tip.Point, points.SourceHealthTip, ref)
		if awarded {
			given = tip.Point
		}
		return e
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"points_awarded": given})
}

// CompleteQuest: ต้องเป็น quest ที่ active และตรงกับวันนี้ (วันไทย) ให้ได้ครั้งเดียวต่อวัน
// หมายเหตุ: server ยืนยันไม่ได้ว่า user ดูวิดีโอจบจริง รู้แค่ว่าสิทธิ์ครบ
func CompleteQuest(c *gin.Context) {
	userID, ok := authctx.UserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	questID, ok := authctx.ParamID(c, "id")
	if !ok {
		return
	}

	var q struct {
		QuestPoints uint
		DayOfWeek   int
		IsActive    bool
	}
	err := config.DB().Model(&entity.Quest{}).
		Select("quest_points", "day_of_week", "is_active").
		Where("id = ?", questID).Take(&q).Error
	if errors.Is(err, gorm.ErrRecordNotFound) || (err == nil && !q.IsActive) {
		c.JSON(http.StatusNotFound, gin.H{"error": "quest not found"})
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	today := timeutil.Today()
	if int(today.Weekday()) != q.DayOfWeek {
		c.JSON(http.StatusConflict, gin.H{"error": "not today's quest"})
		return
	}

	ref := fmt.Sprintf("quest%d:%s", questID, today.Format("2006-01-02"))
	var given uint
	err = config.DB().Transaction(func(tx *gorm.DB) error {
		awarded, e := points.AwardPoints(tx, userID, q.QuestPoints, points.SourceQuest, ref)
		if awarded {
			given = q.QuestPoints
		}
		return e
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"points_awarded": given})
}