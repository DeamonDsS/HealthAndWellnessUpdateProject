// D:\health-and-wellness\backend\services\rag_service.go

package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"os"
	"time"

	"github.com/healthy/types"
)
type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError ) Error() string {
	return fmt.Sprintf("API error (status %d): %s", e.StatusCode, e.Message)
}

// RAGRequest defines the structure for the JSON request to the Python RAG service.
type RAGRequest struct {
	Question  string                 `json:"question"`
	History   []types.HistoryMessage `json:"history"`
	SessionID uint                   `json:"session_id"`
}

// ⭐️ 1. แก้ไข RAGResponse ให้รับข้อมูล Metrics ทั้งหมดจาก Python ⭐️
// RAGResponse defines the structure of the JSON response from the Python RAG service.
type RAGResponse struct {
	Route        string   `json:"route"`
	Answer       string   `json:"answer"`
	Sources      []string `json:"sources"`
	Keywords     []string `json:"keywords"`      //  <-- เพิ่ม
	HealthScore  int      `json:"health_score"`  //  <-- เพิ่ม
	HealthStatus string   `json:"health_status"` //  <-- เพิ่ม
	IsUnanswered bool     `json:"is_unanswered"` //  <-- เพิ่ม
	ResponseTime float64  `json:"response_time"` //  <-- เพิ่ม
	AuditReasons []string `json:"audit_reasons"` //  <-- เพิ่ม
	SessionID    uint     `json:"session_id"`    //  <-- เพิ่ม (เผื่อต้องใช้)
	Question     string   `json:"question"`      //  <-- เพิ่ม (เผื่อต้องใช้)
}

// RAGService handles communication with the external Python RAG API.
type RAGService struct {
	Client  *http.Client
	BaseURL string
}

// NewRAGService creates and configures a new RAGService.
func NewRAGService( ) (*RAGService, error) {
	ragAPIURL := os.Getenv("RAG_API_URL")
	if ragAPIURL == "" {
		// ใช้ log.Println แทน fmt.Println เพื่อให้มี timestamp
		log.Println("Warning: RAG_API_URL environment variable not set. Using default:", ragAPIURL)
	}

	return &RAGService{
		Client: &http.Client{
			Timeout: 180 * time.Second, // ตั้ง Timeout ให้สอดคล้องกับ Python
		},
		BaseURL: ragAPIURL,
	}, nil
}

// ⭐️ 2. แก้ไขฟังก์ชัน AskQuestion ให้สมบูรณ์ ⭐️
// AskQuestion sends a question and history to the RAG service and gets a full response back.
func (s *RAGService ) AskQuestion(question string, history []types.HistoryMessage, sessionID uint) (*RAGResponse, error) {

	// 1. เตรียมข้อมูลที่จะส่ง (Body)
	requestPayload := RAGRequest{
		Question:  question,
		History:   history,
		SessionID: sessionID,
	}
	requestBody, err := json.Marshal(requestPayload)
	if err != nil {
		return nil, fmt.Errorf("error marshalling request body: %w", err)
	}

	// 2. สร้าง HTTP Request
	req, err := http.NewRequest("POST", s.BaseURL+"/ask", bytes.NewBuffer(requestBody ))
	if err != nil {
		return nil, fmt.Errorf("error creating request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	// 3. ส่ง Request
	resp, err := s.Client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("error sending request to RAG service: %w", err)
	}
	defer resp.Body.Close()

	// 4. อ่านและแปลง Response Body
	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("error reading response body: %w", err)
	}

	// 5. ตรวจสอบ Status Code (ย้ายมาทำหลังอ่าน body เพื่อให้เห็น error message จาก Python)
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("RAG service returned non-OK status: %s, body: %s", resp.Status, string(bodyBytes ))
	}

	// 6. แปลง JSON response ที่ได้รับกลับมาเป็น Struct
	var ragResponse RAGResponse
	if err := json.Unmarshal(bodyBytes, &ragResponse); err != nil {
		// เพิ่ม log ให้ละเอียดขึ้น
		log.Printf("Raw RAG response body on unmarshal error: %s", string(bodyBytes))
		return nil, fmt.Errorf("error unmarshalling RAG response: %w", err)
	}

	// ⭐️ เพิ่มการส่งค่า SessionID และ Question กลับไปด้วย เพื่อให้ HandleChat มีข้อมูลครบ ⭐️
	ragResponse.SessionID = sessionID
	ragResponse.Question = question

	return &ragResponse, nil
}

type EvaluationResponse struct {
	Answer        string                 `json:"answer"`
	Route         string                 `json:"route"`
	ResponseTime  float64                `json:"response_time"`
	HealthScore   int                    `json:"health_score"`
	HealthStatus  string                 `json:"health_status"`
	IsUnanswered  bool                   `json:"is_unanswered"`
	AuditDetails  map[string]interface{} `json:"audit_details"`
	AuditReasons  []string               `json:"audit_reasons"`
	Sources       []string               `json:"sources"`
}

// ✨ 2. เพิ่มฟังก์ชันใหม่นี้เข้าไปใน Service
// EvaluateQuestion calls the Python service's /evaluate-question endpoint.
func (s *RAGService) EvaluateQuestion(question string, modelName string) (*EvaluationResponse, error) {
	url := s.BaseURL + "/evaluate-question"

	// สร้าง request body สำหรับส่งไปให้ Python
	requestBody, err := json.Marshal(map[string]string{
		"question":   question,
		"model_name": modelName,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to marshal evaluation request body: %w", err)
	}

	// สร้าง HTTP Request
	req, err := http.NewRequest("POST", url, bytes.NewBuffer(requestBody ))
	if err != nil {
		return nil, fmt.Errorf("failed to create evaluation request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	// ส่ง Request
	resp, err := s.Client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to send evaluation request to python service: %w", err)
	}
	defer resp.Body.Close()

	// อ่าน Response Body
	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("error reading evaluation response body: %w", err)
	}

	// ตรวจสอบ Status Code
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("python service returned non-OK status for evaluation: %d - %s", resp.StatusCode, string(bodyBytes ))
	}

	// แปลง JSON response กลับเป็น Struct
	var evalResponse EvaluationResponse
	if err := json.Unmarshal(bodyBytes, &evalResponse); err != nil {
		log.Printf("Raw evaluation response body on unmarshal error: %s", string(bodyBytes))
		return nil, fmt.Errorf("failed to decode evaluation response from python service: %w", err)
	}

	return &evalResponse, nil
}

func (s *RAGService) UpdateConfig(config interface{}) (map[string]interface{}, error) {
	configURL := s.BaseURL + "/config"

	jsonData, err := json.Marshal(config)
	if err != nil {
		log.Printf("Error marshalling config data: %v", err)
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Internal server error while preparing request"}
	}

	resp, err := s.Client.Post(configURL, "application/json", bytes.NewBuffer(jsonData ))
	if err != nil {
		log.Printf("Error calling Python config API: %v", err)
		return nil, &APIError{StatusCode: http.StatusServiceUnavailable, Message: "Cannot connect to AI service"}
	}
	defer resp.Body.Close( )

	var responseBody map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&responseBody); err != nil {
		log.Printf("Error decoding Python config response: %v", err)
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Invalid response from AI service"}
	}

	if resp.StatusCode != http.StatusOK {
		errorMessage := "Unknown error from AI service"
		// พยายามดึง error message จาก response ของ Python
		if detail, ok := responseBody["detail"].(string ); ok {
			errorMessage = detail
		}
		return nil, &APIError{StatusCode: resp.StatusCode, Message: errorMessage}
	}

	return responseBody, nil
}

// ⭐️ [ใหม่] GetConfig retrieves the current configuration from the Python service.
func (s *RAGService) GetConfig() (map[string]interface{}, error) {
	configURL := s.BaseURL + "/config"

	resp, err := s.Client.Get(configURL)
	if err != nil {
		log.Printf("Error calling Python config API: %v", err)
		return nil, &APIError{StatusCode: http.StatusServiceUnavailable, Message: "Cannot connect to AI service"}
	}
	defer resp.Body.Close( )

	var responseBody map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&responseBody); err != nil {
		log.Printf("Error decoding Python config response: %v", err)
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Invalid response from AI service"}
	}

	if resp.StatusCode != http.StatusOK {
		errorMessage := "Unknown error from AI service"
		if detail, ok := responseBody["detail"].(string ); ok {
			errorMessage = detail
		}
		return nil, &APIError{StatusCode: resp.StatusCode, Message: errorMessage}
	}

	return responseBody, nil
}

// ⭐️ [แก้ไข] ForwardDocument sends a file to the Python service for processing.
func (s *RAGService) ForwardDocument(fileHeader *multipart.FileHeader, category string) (map[string]interface{}, error) {
	log.Printf("Starting ForwardDocument - filename: %s, size: %d, category: %s", fileHeader.Filename, fileHeader.Size, category)
	
	// 1. เปิดไฟล์ที่ได้รับจาก Gin
	file, err := fileHeader.Open()
	if err != nil {
		log.Printf("Error opening file: %v", err)
		return nil, fmt.Errorf("could not open file header: %w", err)
	}
	defer file.Close()

	// 2. สร้าง body ของ request แบบ multipart/form-data
	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)

	// 3. เพิ่มไฟล์เข้าไปใน form-data
	part, err := writer.CreateFormFile("file", fileHeader.Filename)
	if err != nil {
		log.Printf("Error creating form file: %v", err)
		return nil, fmt.Errorf("could not create form file: %w", err)
	}
	
	bytesWritten, err := io.Copy(part, file)
	if err != nil {
		log.Printf("Error copying file content: %v", err)
		return nil, fmt.Errorf("could not copy file content: %w", err)
	}
	log.Printf("File content copied: %d bytes", bytesWritten)

	// 4. ⭐️ แก้ไข field name ให้ตรงกับ Python ⭐️
	if err := writer.WriteField("category_name", category); err != nil {
		log.Printf("Error writing category field: %v", err)
		return nil, fmt.Errorf("could not write category field: %w", err)
	}

	// 5. ปิด writer (สำคัญมาก!)
	if err := writer.Close(); err != nil {
		log.Printf("Error closing writer: %v", err)
		return nil, fmt.Errorf("could not close multipart writer: %w", err)
	}

	// 6. สร้างและส่ง HTTP request
	uploadURL := s.BaseURL + "/documents/upload"
	log.Printf("Sending request to: %s", uploadURL)
	
	req, err := http.NewRequest("POST", uploadURL, body)
	if err != nil {
		return nil, fmt.Errorf("could not create upload request: %w", err)
	}
	
	// ตั้งค่า Content-Type ให้ถูกต้องสำหรับ multipart/form-data
	contentType := writer.FormDataContentType()
	req.Header.Set("Content-Type", contentType)
	log.Printf("Request Content-Type: %s", contentType)
	log.Printf("Request Content-Length: %d", body.Len())

	resp, err := s.Client.Do(req)
	if err != nil {
		log.Printf("Error sending request: %v", err)
		return nil, &APIError{StatusCode: http.StatusServiceUnavailable, Message: "Cannot connect to AI service for upload"}
	}
	defer resp.Body.Close()

	// 7. อ่าน response body ก่อนเช็ค status
	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		log.Printf("Error reading response body: %v", err)
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Could not read response from AI service"}
	}
	
	log.Printf("Python service responded with status: %d", resp.StatusCode)
	log.Printf("Response body: %s", string(bodyBytes))

	// 8. เช็ค status code
	if resp.StatusCode != http.StatusOK {
		errorMsg := fmt.Sprintf("AI service upload failed with status %d: %s", resp.StatusCode, string(bodyBytes))
		log.Printf("Upload failed: %s", errorMsg)
		return nil, &APIError{StatusCode: resp.StatusCode, Message: errorMsg}
	}

	// 9. Parse JSON response
	var responseBody map[string]interface{}
	if err := json.Unmarshal(bodyBytes, &responseBody); err != nil {
		log.Printf("Error parsing response JSON: %v", err)
		log.Printf("Raw response: %s", string(bodyBytes))
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Invalid upload response from AI service"}
	}

	log.Printf("Upload successful, response: %v", responseBody)
	return responseBody, nil
}

// ⭐️ [ใหม่] ListDocuments retrieves the list of documents from the Python service.
func (s *RAGService) ListDocuments() (map[string]interface{}, error) {
	resp, err := s.Client.Get(s.BaseURL + "/documents")
	if err != nil {
		return nil, &APIError{StatusCode: http.StatusServiceUnavailable, Message: "Cannot connect to AI service to list documents"}
	}
	defer resp.Body.Close( )

	var responseBody map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&responseBody); err != nil {
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Invalid list response from AI service"}
	}

	if resp.StatusCode != http.StatusOK {
		return nil, &APIError{StatusCode: resp.StatusCode, Message: fmt.Sprintf("AI service list failed: %v", responseBody["detail"] )}
	}

	return responseBody, nil
}

// ⭐️ [ใหม่] DeleteDocument sends a request to delete a document.
func (s *RAGService) DeleteDocument(sourceName string) (map[string]interface{}, error) {
	requestPayload := map[string]string{"source": sourceName}
	requestBody, _ := json.Marshal(requestPayload)

	req, err := http.NewRequest("DELETE", s.BaseURL+"/documents", bytes.NewBuffer(requestBody ))
	if err != nil {
		return nil, fmt.Errorf("could not create delete request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.Client.Do(req)
	if err != nil {
		return nil, &APIError{StatusCode: http.StatusServiceUnavailable, Message: "Cannot connect to AI service to delete document"}
	}
	defer resp.Body.Close( )

	var responseBody map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&responseBody); err != nil {
		return nil, &APIError{StatusCode: http.StatusInternalServerError, Message: "Invalid delete response from AI service"}
	}

	if resp.StatusCode != http.StatusOK {
		return nil, &APIError{StatusCode: resp.StatusCode, Message: fmt.Sprintf("AI service delete failed: %v", responseBody["detail"] )}
	}

	return responseBody, nil
}