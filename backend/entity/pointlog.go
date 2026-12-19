package entity

import "gorm.io/gorm"

// PointLog คือสมุดบัญชีแต้ม: ทุกแต้มที่ได้ต้องมีที่มา
// unique (user, source, ref) = เหตุการณ์เดียวกันให้แต้มซ้ำไม่ได้ ที่ระดับ DB
type PointLog struct {
	gorm.Model
	UserID    uint   `gorm:"not null;uniqueIndex:idx_point_event,priority:1" json:"user_id"`
	User      User   `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;" json:"-"`
	Source    string `gorm:"size:30;not null;uniqueIndex:idx_point_event,priority:2" json:"source"`
	SourceRef string `gorm:"size:64;not null;uniqueIndex:idx_point_event,priority:3" json:"source_ref"`
	Amount    uint   `gorm:"not null" json:"amount"`
}