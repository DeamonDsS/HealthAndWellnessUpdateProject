package chatbot

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/ioutil"
	"log"
	"net/http"
	"os"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/healthy/entity"
	"github.com/healthy/services"
	"gorm.io/gorm"
)

type UpdateConfigRequest struct {
	ActiveModel string `json:"active_model,omitempty"`
	ActiveMode  string `json:"active_mode,omitempty"`
}

// GetOllamaModels ทำหน้าที่เรียก API จาก Python service เพื่อดึงรายชื่อโมเดล
func GetOllamaModels(c *gin.Context) {
    // URL ของ FastAPI service ที่คุณรันอยู่
	fastAPIServiceURL := os.Getenv("RAG_API_URL") + "/list-models"

    resp, err := http.Get(fastAPIServiceURL )
    if err != nil {
        c.JSON(http.StatusServiceUnavailable, gin.H{
            "error": "ไม่สามารถเชื่อมต่อกับ Chatbot Service (Python ) ได้",
            "details": err.Error(),
        })
        return
    }
    defer resp.Body.Close()

    body, err := ioutil.ReadAll(resp.Body)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{
            "error": "เกิดข้อผิดพลาดในการอ่านข้อมูลจาก Chatbot Service",
            "details": err.Error( ),
        })
        return
    }

    // ส่งต่อ status code และ body ที่ได้รับจาก Python service ไปยัง client โดยตรง
    c.Data(resp.StatusCode, "application/json; charset=utf-8", body)
}

type EvaluationController struct {
	DB         *gorm.DB
	RAGService *services.RAGService // ✨ เพิ่ม RAGService dependency
}

// NewEvaluationController creates a new instance of EvaluationController.
func NewEvaluationController(db *gorm.DB, ragService *services.RAGService) *EvaluationController {
	return &EvaluationController{
		DB:         db,
		RAGService: ragService, // ✨ เพิ่ม RAGService
	}
}

type CreateSetRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
}

type AddQuestionRequest struct {
	Question string `json:"question" binding:"required"`
}
//สำหรับรับข้อมูลตอนกด "Start Evaluation"
type RunEvaluationRequest struct {
	ModelName       string `json:"model_name" binding:"required"`
	EvaluationSetID uint   `json:"set_id" binding:"required"`
}


// --- Evaluation Set Management ---

// CreateEvaluationSet handles the creation of a new, empty evaluation set.
func (ec *EvaluationController) CreateEvaluationSet(c *gin.Context) {
	var req CreateSetRequest
	// 1. ดักจับ Error: ตรวจสอบว่า JSON payload ที่ส่งมาถูกต้องหรือไม่
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	set := entity.EvaluationSet{
		Name:        req.Name,
		Description: req.Description,
	}

	// 2. ดักจับ Error: ตรวจสอบข้อผิดพลาดจากการบันทึกลงฐานข้อมูล
	if err := ec.DB.Create(&set).Error; err != nil {
		// อาจจะเป็นข้อผิดพลาดจาก DB connection หรือ unique constraint violation
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create evaluation set", "details": err.Error( )})
		return
	}
	services.ActivityLog(c, 1, 20, set.ID, services.GetTokenUser(c))

	c.JSON(http.StatusCreated, gin.H{"data": set} )
}

// GetEvaluationSets retrieves a list of all available evaluation sets.
func (ec *EvaluationController) GetEvaluationSets(c *gin.Context) {
	var sets []entity.EvaluationSet

	// 1. ดักจับ Error: ตรวจสอบข้อผิดพลาดจากการ query ฐานข้อมูล
	if err := ec.DB.Preload("Questions").Order("created_at desc").Find(&sets).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch evaluation sets", "details": err.Error( )})
		return
	}

	// ถ้าไม่มีข้อมูลเลย ให้ส่ง array ว่างกลับไป
	if sets == nil {
		sets = []entity.EvaluationSet{}
	}

	// ป้องกันการ trả về (return) `null` ใน JSON หากไม่มีข้อมูล
	if sets == nil {
		sets = []entity.EvaluationSet{}
	}

	c.JSON(http.StatusOK, gin.H{"data": sets} )
}

// GetEvaluationSetDetails retrieves a single evaluation set and all its associated questions.
func (ec *EvaluationController) GetEvaluationSetDetails(c *gin.Context) {
	// 1. ดักจับ Error: ตรวจสอบว่า ID ที่ส่งมาเป็นตัวเลขที่ถูกต้องหรือไม่
	setID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid set ID format"} )
		return
	}

	var set entity.EvaluationSet
	// ใช้ Preload เพื่อดึงข้อมูล Questions ที่ผูกกันอยู่
	// 2. ดักจับ Error: ตรวจสอบว่าหา ID นั้นเจอหรือไม่ (gorm.ErrRecordNotFound)
	if err := ec.DB.Preload("Questions").First(&set, setID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evaluation set not found"} )
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error fetching set details", "details": err.Error( )})
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": set} )
}

// AddQuestionToSet adds a new question to an existing evaluation set.
func (ec *EvaluationController) AddQuestionToSet(c *gin.Context) {
	// 1. ดักจับ Error: ตรวจสอบ ID ของ Set
	setID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid set ID format"} )
		return
	}

	// 2. ดักจับ Error: ตรวจสอบ JSON payload ของคำถาม
	var req AddQuestionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	// 3. ดักจับ Error: ตรวจสอบก่อนว่า Set ID นี้มีอยู่จริงหรือไม่
	var set entity.EvaluationSet
	if err := ec.DB.First(&set, setID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Cannot add question: Evaluation set not found"} )
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error checking for set", "details": err.Error( )})
		}
		return
	}

	question := entity.EvaluationQuestion{
		SetID:    uint(setID),
		Question: req.Question,
	}

	// 4. ดักจับ Error: ตรวจสอบข้อผิดพลาดจากการบันทึกคำถามลง DB
	if err := ec.DB.Create(&question).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add question to the set", "details": err.Error( )})
		return
	}
	services.ActivityLog(c, 1, 20, uint(setID), services.GetTokenUser(c))
	c.JSON(http.StatusCreated, gin.H{"data": question} )
}

// DeleteQuestionFromSet handles the deletion of a single question.
func (ec *EvaluationController) DeleteQuestionFromSet(c *gin.Context) {
	// 1. ดักจับ Error: ตรวจสอบ ID ของคำถาม
	questionID, err := strconv.ParseUint(c.Param("questionId"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid question ID format"} )
		return
	}

	var question entity.EvaluationQuestion
    if err := ec.DB.First(&question, questionID).Error; err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "Question not found"} )
        return
    }
    setID := question.SetID 

	// 2. ดักจับ Error: ทำการลบและตรวจสอบผลลัพธ์
	result := ec.DB.Delete(&entity.EvaluationQuestion{}, questionID)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete question", "details": result.Error.Error( )})
		return
	}
	// ถ้าไม่เจอแถวที่จะลบ (อาจจะถูกลบไปแล้ว)
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Question not found or already deleted"} )
		return
	}
	 services.ActivityLog(c, 4, 20, setID, services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Question deleted successfully"} )
}

// DeleteEvaluationSet handles the deletion of an entire evaluation set and its questions.
func (ec *EvaluationController) DeleteEvaluationSet(c *gin.Context) {
	// 1. ดักจับ Error: ตรวจสอบ ID ของ Set
	setID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid set ID format"} )
		return
	}

	// ใช้ Transaction เพื่อความปลอดภัย: ถ้าขั้นตอนใดล้มเหลว จะย้อนกลับทั้งหมด
	err = ec.DB.Transaction(func(tx *gorm.DB) error {
		// 2. ลบคำถามทั้งหมดที่อยู่ใน Set ก่อน
		if txErr := tx.Where("set_id = ?", setID).Delete(&entity.EvaluationQuestion{}).Error; txErr != nil {
			return txErr // ส่ง error ออกไปเพื่อให้ Transaction Rollback
		}

		// 3. ลบตัว Set เอง
		result := tx.Delete(&entity.EvaluationSet{}, setID)
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return errors.New("evaluation set not found or already deleted")
		}

		return nil // ถ้าทุกอย่างสำเร็จ, Transaction จะ Commit
	})

	// 4. ดักจับ Error: จาก Transaction
	if err != nil {
		if err.Error() == "evaluation set not found or already deleted" {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error( )})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete evaluation set", "details": err.Error( )})
		}
		return
	}
	services.ActivityLog(c, 4, 20, uint(setID), services.GetTokenUser(c))

	c.JSON(http.StatusOK, gin.H{"message": "Evaluation set and all its questions deleted successfully"} )
}

//ส่วน evaluate model
// ListEvaluationResults retrieves a list of all past and present evaluation runs.
func (ec *EvaluationController) ListEvaluationResults(c *gin.Context) {
	var results []entity.EvaluationResult

	// เราใช้ Preload("Set") เพื่อดึงข้อมูลของชุดคำถาม (EvaluationSet) ที่เกี่ยวข้องมาด้วย
	// จะทำให้เรารู้ว่าการประเมินแต่ละครั้งใช้ Set ชื่ออะไร
	// และเรียงลำดับจากล่าสุดไปเก่าสุด
	if err := ec.DB.Preload("Set").Order("created_at desc").Find(&results).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve evaluation results", "details": err.Error( )})
		return
	}

	// ถ้าไม่มีข้อมูลเลย, ให้ส่งกลับเป็น array ว่าง แทนที่จะเป็น null
	if results == nil {
		results = []entity.EvaluationResult{}
	}

	c.JSON(http.StatusOK, gin.H{"data": results} )
}

// RunEvaluation starts a new model evaluation process in the background.
func (ec *EvaluationController) RunEvaluation(c *gin.Context) {
	var req RunEvaluationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	// 1. ตรวจสอบว่า Evaluation Set มีอยู่จริง และดึงคำถามทั้งหมดออกมา
	var evalSet entity.EvaluationSet
	if err := ec.DB.Preload("Questions").First(&evalSet, req.EvaluationSetID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evaluation set not found"} )
		return
	}

	if len(evalSet.Questions) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot run evaluation on a set with no questions"} )
		return
	}

	// 2. สร้าง "ใบงาน" (EvaluationResult) ใหม่ใน database
	result := entity.EvaluationResult{
		Name:      fmt.Sprintf("Eval of '%s' on set '%s'", req.ModelName, evalSet.Name),
		ModelName: req.ModelName,
		SetID:     req.EvaluationSetID,
		Status:    "running", // ✨ เริ่มต้นด้วยสถานะ "running"
	}

	if err := ec.DB.Create(&result).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create evaluation result record", "details": err.Error( )})
		return
	}
	services.ActivityLog(c, 1, 19, result.ID, services.GetTokenUser(c))

	// 3. ✨ ใช้ Goroutine เพื่อรันกระบวนการประเมินใน Background ✨
	go func(resultID uint, modelName string, questions []entity.EvaluationQuestion) {
		log.Printf("🚀 [EVAL] Starting evaluation result ID %d for model '%s' with %d questions.", resultID, modelName, len(questions))

		// วนลูปส่งแต่ละคำถามไปให้ Python
		for _, q := range questions {
			log.Printf("  -> Evaluating Q: '%s' (ID: %d)", q.Question, q.ID)
			
			// เรียกใช้ Service เพื่อคุยกับ Python
			pythonResponse, err := ec.RAGService.EvaluateQuestion(q.Question, modelName)
			
			// สร้าง response record เพื่อบันทึกลง DB
			responseRecord := entity.EvaluationResponse{
				ResultID:             resultID,
				EvaluationQuestionID: q.ID,
				QuestionText:         q.Question,
			}

			if err != nil {
				log.Printf("  ❌ Error evaluating question ID %d: %v", q.ID, err)
				responseRecord.Answer = fmt.Sprintf("ERROR: %v", err)
				responseRecord.Score = 0
			} else {
				log.Printf("  ✅ Successfully evaluated question ID %d. Score: %d, Time: %.2fs", q.ID, pythonResponse.HealthScore, pythonResponse.ResponseTime)
				responseRecord.Answer = pythonResponse.Answer
				responseRecord.ResponseTime = pythonResponse.ResponseTime
				responseRecord.Score = pythonResponse.HealthScore
				responseRecord.Route = pythonResponse.Route
			}
			
			ec.DB.Create(&responseRecord)
		}

		// 4. เมื่อทำครบทุกคำถามแล้ว, อัปเดตสถานะของ Result เป็น "completed"
		ec.DB.Model(&entity.EvaluationResult{}).Where("id = ?", resultID).Update("status", "completed")
		log.Printf("🏁 [EVAL] Finished evaluation result ID %d.", resultID)

	}(result.ID, req.ModelName, evalSet.Questions) // ส่งค่าที่จำเป็นเข้าไปใน Goroutine
	
	// 5. ตอบกลับ Frontend ทันทีว่าเริ่มต้นแล้ว
	c.JSON(http.StatusAccepted, gin.H{
		"message":   "Evaluation run started successfully in the background.",
		"result_id": result.ID,
	} )
}


// GetEvaluationResultDetails retrieves a single evaluation result and all its associated responses.
func (ec *EvaluationController) GetEvaluationResultDetails(c *gin.Context) {
	// 1. ดักจับ Error: ตรวจสอบว่า ID ที่ส่งมาเป็นตัวเลขที่ถูกต้องหรือไม่
	resultID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid result ID format"} )
		return
	}

	var result entity.EvaluationResult
	
	// 2. ใช้ Preload เพื่อดึงข้อมูลที่ผูกกันอยู่ทั้งหมด
	// - Preload("Set"): ดึงข้อมูลของ EvaluationSet ที่ใช้ในการประเมินนี้
	// - Preload("Responses"): ดึงคำตอบ (EvaluationResponse) ทั้งหมดที่อยู่ใน Result นี้
	err = ec.DB.
		Preload("Set").
		Preload("Responses").
		First(&result, resultID).Error

	// 3. ดักจับ Error: ตรวจสอบว่าหา ID นั้นเจอหรือไม่
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evaluation result not found"} )
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error fetching result details", "details": err.Error( )})
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": result} )
}

func (ec *EvaluationController) SoftDeleteEvaluationResult(c *gin.Context) {
	resultID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid result ID format"} )
		return
	}

	// GORM's .Delete() จะทำการ soft delete โดยอัตโนมัติ (อัปเดต field `deleted_at`)
	// โดยไม่ลบข้อมูลออกจาก DB จริงๆ
	result := ec.DB.Delete(&entity.EvaluationResult{}, resultID)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete evaluation result", "details": result.Error.Error( )})
		return
	}
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evaluation result not found or already deleted"} )
		return
	}
	services.ActivityLog(c, 4, 19, uint(resultID), services.GetTokenUser(c))
	c.JSON(http.StatusOK, gin.H{"message": "Evaluation result moved to trash successfully"} )
}


func (cc *ChatbotController) UpdateChatbotConfig(c *gin.Context) {
	// Middleware `AuthorizesAdmin` ได้ตรวจสอบสิทธิ์ให้เราแล้ว ไม่ต้องเช็คซ้ำ

	var req UpdateConfigRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	if req.ActiveModel == "" && req.ActiveMode == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Request must contain at least 'active_model' or 'active_mode'"} )
		return
	}

	// ใช้ RAGService ที่มีอยู่แล้วในการเรียก Python API
	// เราจะเพิ่มฟังก์ชันใหม่ใน RAGService เพื่อทำหน้าที่นี้
	pythonResponse, err := cc.RAGService.UpdateConfig(req)
	if err != nil {
		// RAGService.UpdateConfig ควรจะจัดการเรื่อง status code และ error message มาให้แล้ว
		// เราแค่ส่งมันกลับไปให้ client
		if apiErr, ok := err.(*services.APIError); ok {
			c.JSON(apiErr.StatusCode, gin.H{"error": apiErr.Message})
		} else {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": err.Error( )})
		}
		return
	}
	 services.ActivityLog(c, 2, 18, 0, services.GetTokenUser(c))
	// ส่ง response จาก Python กลับไปให้ UI ตรงๆ
	c.JSON(http.StatusOK, pythonResponse )
}

// ⭐️ [ใหม่] GetChatbotConfig retrieves the current configuration from the Python service.
func (cc *ChatbotController) GetChatbotConfig(c *gin.Context) {
	// Middleware `AuthorizesAdmin` ได้ตรวจสอบสิทธิ์ให้เราแล้ว

	pythonResponse, err := cc.RAGService.GetConfig()
	if err != nil {
		if apiErr, ok := err.(*services.APIError); ok {
			c.JSON(apiErr.StatusCode, gin.H{"error": apiErr.Message})
		} else {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": err.Error( )})
		}
		return
	}

	c.JSON(http.StatusOK, pythonResponse )
}


type UpdateSetRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

// ⭐️ [ใหม่] UpdateEvaluationSet handles updating the name and/or description of an evaluation set.
func (ec *EvaluationController) UpdateEvaluationSet(c *gin.Context) {
	// 1. ดึง ID จาก URL และแปลงเป็นตัวเลข
	setID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid set ID format"} )
		return
	}

	// 2. Bind JSON body ที่ส่งมาเข้ากับ struct
	var req UpdateSetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body: " + err.Error( )})
		return
	}

	// 3. ตรวจสอบว่ามีข้อมูลที่จะอัปเดตอย่างน้อย 1 อย่าง
	if req.Name == "" && req.Description == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No update data provided. 'name' or 'description' must be present."} )
		return
	}

	// 4. ค้นหา Set ที่มีอยู่จาก ID
	var set entity.EvaluationSet
	if err := ec.DB.First(&set, setID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evaluation set not found"} )
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error finding set", "details": err.Error( )})
		}
		return
	}

	// 5. สร้าง map สำหรับเก็บเฉพาะ field ที่จะอัปเดต
	//    วิธีนี้ป้องกันการเขียนทับ field อื่นๆ ด้วยค่าว่าง
	updates := make(map[string]interface{})
	if req.Name != "" {
		updates["Name"] = req.Name
	}
	// อนุญาตให้ตั้ง Description เป็นค่าว่างได้
	updates["Description"] = req.Description
	

	// 6. ทำการอัปเดตข้อมูลในฐานข้อมูล
	if err := ec.DB.Model(&set).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update evaluation set", "details": err.Error( )})
		return
	}
	services.ActivityLog(c, 2, 20, uint(setID), services.GetTokenUser(c))
	// 7. ส่งข้อมูลที่อัปเดตแล้วกลับไป
	c.JSON(http.StatusOK, gin.H{"data": set} )
}

func (h *EvaluationController) GetFriendlyModels(c *gin.Context) {
    // URL ของ Python/FastAPI service ของคุณ
    // ควรจะดึงมาจาก Environment Variable จะดีที่สุด
    pythonServiceURL := os.Getenv("RAG_API_URL")+"/list-models" 

    // สร้าง HTTP GET request ไปยัง Python service
    resp, err := http.Get(pythonServiceURL )
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to contact AI service"} )
        return
    }
    defer resp.Body.Close()

    // ตรวจสอบ Status Code
    if resp.StatusCode != http.StatusOK {
        c.JSON(resp.StatusCode, gin.H{"error": "AI service returned an error"} )
        return
    }

    // อ่านข้อมูล JSON ที่ได้กลับมา
    body, err := ioutil.ReadAll(resp.Body)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read response from AI service"} )
        return
    }

    // ส่งต่อข้อมูล JSON ที่ได้มาให้ Frontend ตรงๆ
    // เราต้อง unmarshal แล้ว marshal ใหม่เพื่อให้แน่ใจว่าเป็น JSON ที่ถูกต้อง
    var data interface{}
    if err := json.Unmarshal(body, &data); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid JSON from AI service"} )
        return
    }

    c.JSON(http.StatusOK, data )
}