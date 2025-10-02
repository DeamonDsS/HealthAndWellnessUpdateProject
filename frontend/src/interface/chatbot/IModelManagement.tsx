// frontend/src/interface/chatbot/IModelManagement.ts

/**
 * Interface สำหรับข้อมูลของโมเดลแต่ละตัวที่ได้จาก Ollama API
 */
export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  // เพิ่ม property นี้เพื่อใช้ใน UI สำหรับระบุว่าโมเดลไหนกำลังถูกใช้งานอยู่
  isActive?: boolean; 
}

/**
 * Interface สำหรับการตอบกลับจาก API /api-chatbot/list-models
 */
export interface ListOllamaModelsResponse {
  models: OllamaModel[];
}

// frontend/src/interface/chatbot/IEvaluation.ts

/**
 * Interface สำหรับข้อมูลคำถามแต่ละข้อในชุดประเมิน
 * ตรงกับ GORM model: EvaluationQuestion
 */
export interface IEvaluationQuestion {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  SetID: number;
  Question: string;
}

/**
 * Interface สำหรับข้อมูลชุดคำถาม
 * ตรงกับ GORM model: EvaluationSet
 */
export interface IEvaluationSet {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  Name: string;
  Description: string;
  // Questions อาจจะมีหรือไม่มีก็ได้ ขึ้นอยู่กับว่า API ส่งมาหรือไม่
  Questions?: IEvaluationQuestion[];
}

/**
 * Interface สำหรับการตอบกลับจาก API ที่ดึงรายการชุดคำถามทั้งหมด
 * (GET /api-chatbot/evaluation/sets)
 */
export interface IGetEvaluationSetsResponse {
  data: IEvaluationSet[];
}

/**
 * Interface สำหรับการตอบกลับจาก API ที่ดึงรายละเอียดชุดคำถาม 1 ชุด
 * (GET /api-chatbot/evaluation/sets/:id)
 */
export interface IGetEvaluationSetDetailsResponse {
  data: IEvaluationSet;
}

/**
 * Interface สำหรับ Payload ที่ใช้สร้างชุดคำถามใหม่
 * (POST /api-chatbot/evaluation/sets)
 */
export interface ICreateSetPayload {
  name: string;
  description: string;
}

export interface IUpdateSetPayload {
  name?: string;
  description?: string;
}
/**
 * Interface สำหรับ Payload ที่ใช้เพิ่มคำถามใหม่
 * (POST /api-chatbot/evaluation/sets/:id/questions)
 */
export interface IAddQuestionPayload {
  question: string;
}


// ✨ --- Interfaces for Evaluation Results --- ✨

/**
 * Interface สำหรับคำตอบแต่ละข้อในการประเมิน 1 ครั้ง
 * ตรงกับ GORM model: EvaluationResponse
 */
export interface IEvaluationResultResponse {
  ID: number;
  ResultID: number;
  EvaluationQuestionID: number;
  QuestionText: string;
  Answer: string;
  ResponseTime: number;
  Score: number;
  Route: string;
}

/**
 * Interface สำหรับ "ใบงาน" หรือ "ประวัติการประเมิน" 1 ครั้ง
 * ตรงกับ GORM model: EvaluationResult
 */
export interface IEvaluationResult {
  ID: number;
  CreatedAt: string;
  Name: string;
  ModelName: string;
  Status: 'pending' | 'running' | 'completed' | 'failed';
  SetID: number;
  // Set อาจจะมีหรือไม่มีก็ได้ ขึ้นอยู่กับว่า API ส่งมาหรือไม่
  Set?: IEvaluationSet; 
  // Responses อาจจะมีหรือไม่มีก็ได้
  Responses?: IEvaluationResultResponse[];
}

/**
 * Interface สำหรับ Payload ที่ใช้เริ่มการประเมิน
 * (POST /api-chatbot/evaluation/run)
 */
export interface IRunEvaluationPayload {
  model_name: string;
  set_id: number;
}

/**
 * Interface สำหรับการตอบกลับจาก API ที่ดึงรายการประวัติการประเมินทั้งหมด
 * (GET /api-chatbot/evaluation/results)
 */
export interface IGetEvaluationResultsResponse {
  data: IEvaluationResult[];
}

export interface IGetEvaluationResultDetailsResponse {
  data: IEvaluationResult;
}



export interface IChatbotConfig {
  active_model: string;
  active_mode: 'llm' | 'keyword'; // ใช้ Union Type เพื่อความปลอดภัย
}


export interface IGetChatbotConfigResponse extends IChatbotConfig {}


export type IUpdateChatbotConfigPayload = Partial<IChatbotConfig>;

export interface IUpdateChatbotConfigResponse {
  message: string;
  current_config: IChatbotConfig;
}

// ⭐️ [ใหม่] เพิ่ม Interfaces สำหรับ Performance Analytics
export interface IPerformanceTrendPoint {
  time_label: string;
  avg_time: number;
}

export interface ISlowestQuestion {
  question: string;
  response_time: number;
  timestamp: string;
}

export interface IPerformanceAnalyticsResponse {
  avg_response_time: number;
  response_time_trend: IPerformanceTrendPoint[];
  slowest_questions: ISlowestQuestion[];
}

export interface IFeedbackSummary {
  likes: number;
  dislikes: number;
  not_rated: number;
}

export interface ITopDislikedQuestion {
  question: string;
  dislike_count: number;
}

export interface IFeedbackAnalyticsResponse {
  summary: IFeedbackSummary;
  top_disliked: ITopDislikedQuestion[];
}