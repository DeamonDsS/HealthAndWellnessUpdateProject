// D:\health-and-wellness\backend\entity\model_evaluation.go
package entity

import (
    "gorm.io/gorm"
    "time"
)

type ModelEvaluation struct {
    gorm.Model
    ModelName           string    `gorm:"size:255;not null;index"`
    EvaluatedAt         time.Time `gorm:"not null"`
    AvgHealthScore      float64
    SuccessRate         float64
    AvgResponseTime     float64
    FallbackRate        float64
    TotalTestCases      int
    // เก็บผลลัพธ์การ Audit โดยละเอียดเป็น JSON
    AuditStatsJSON      string `gorm:"type:text"`
    // เก็บผล Route Distribution เป็น JSON
    RouteDistributionJSON string `gorm:"type:text"`
    // สถานะ: Completed, Failed
    Status              string `gorm:"size:50;default:'Completed'"`
}
