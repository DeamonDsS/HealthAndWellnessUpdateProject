package chatbot

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

type CategoryKeywordController struct {
	DB *gorm.DB
}

func NewCategoryKeywordController(db *gorm.DB) *CategoryKeywordController {
	return &CategoryKeywordController{DB: db}
}

type CategoryKeywordRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
}

// --- Controller Methods ---

// CreateCategory creates a new category
func (cc *CategoryKeywordController) CreateCategory(c *gin.Context) {
	var req CategoryKeywordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error()})
		return
	}

	category := entity.CategoryKeyword{
		Name:        req.Name,
		Description: req.Description,
	}

	if err := cc.DB.Create(&category).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create category", "details": err.Error()})
		return
	}
	services.ActivityLog(c, 1, 16, category.ID, services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"data": category})
}

func (cc *CategoryKeywordController) GetAllCategories(c *gin.Context) {
	var categories []entity.CategoryKeyword
	if err := cc.DB.Order("created_at desc").Find(&categories).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch categories", "details": err.Error()})
		return
	}

	if categories == nil {
		categories = []entity.CategoryKeyword{}
	}

	c.JSON(http.StatusOK, gin.H{"data": categories})
}

func (cc *CategoryKeywordController) GetCategory(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid category ID"})
		return
	}

	var category entity.CategoryKeyword
	if err := cc.DB.First(&category, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": category})
}

func (cc *CategoryKeywordController) UpdateCategory(c *gin.Context) {
	idStr := c.Param("id")
	// แปลง ID เป็น uint สำหรับใช้กับ ActivityLog
	id, _ := strconv.ParseUint(idStr, 10, 32)
	var category entity.CategoryKeyword

	// 1. ค้นหาหมวดหมู่ที่ต้องการแก้ไขจาก ID ที่ส่งมา
	if err := cc.DB.First(&category, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}

	// ⭐️ 2. ด่านตรวจ: ตรวจสอบว่าเป็นหมวดหมู่ของระบบหรือไม่
	if category.IsSystemCategory {
		// ถ้าใช่, ส่งข้อความแจ้งเตือนและหยุดการทำงานทันที
		c.JSON(http.StatusForbidden, gin.H{"error": "Cannot modify a system category."})
		return
	}

	// 3. ถ้าผ่านด่านตรวจ (ไม่ใช่หมวดหมู่ระบบ) ให้ทำงานตามปกติ
	var payload entity.CategoryKeyword
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	cc.DB.Model(&category).Updates(entity.CategoryKeyword{
		Name:        payload.Name,
		Description: payload.Description,
	})
	services.ActivityLog(c, 2, 16, uint(id), services.GetTokenUser(c))

	c.JSON(http.StatusOK, gin.H{"data": category})
}

func (cc *CategoryKeywordController) DeleteCategory(c *gin.Context) {
	idStr := c.Param("id")
	// แปลง ID เป็น uint สำหรับใช้กับ ActivityLog
	id, _ := strconv.ParseUint(idStr, 10, 32)
	var category entity.CategoryKeyword

	// 1. ค้นหาหมวดหมู่ที่ต้องการลบ
	if err := cc.DB.First(&category, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}

	// ⭐️ 2. ด่านตรวจ: ตรวจสอบว่าเป็นหมวดหมู่ของระบบหรือไม่
	if category.IsSystemCategory {
		// ถ้าใช่, ส่งข้อความแจ้งเตือนและหยุดการทำงานทันที
		c.JSON(http.StatusForbidden, gin.H{"error": "Cannot delete a system category."})
		return
	}

	// 3. ถ้าผ่านด่านตรวจ ให้ลบข้อมูลตามปกติ
	if err := cc.DB.Delete(&category).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete category"})
		return
	}
	services.ActivityLog(c, 4, 16, uint(id), services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Category deleted successfully"})
}

// ... (imports)

// ⭐️ [เพิ่มฟังก์ชันใหม่]
// GetAllCategoryNames ดึง "ชื่อ" ของหมวดหมู่ทั้งหมดสำหรับใช้สร้างตัวเลือก
func (cc *CategoryKeywordController) GetAllCategoryNames(c *gin.Context) {
	var categoryNames []string

	// ใช้ Pluck เพื่อดึงข้อมูลจากคอลัมน์ 'name' มาเป็น []string โดยตรง
	if err := cc.DB.Model(&entity.CategoryKeyword{}).
		Order("name asc").
		Pluck("name", &categoryNames).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch category names"})
		return
	}

	if categoryNames == nil {
		c.JSON(http.StatusOK, gin.H{"data": make([]string, 0)})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": categoryNames})
}
