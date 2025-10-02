package config

import (
	"fmt"
	"log"
	"os"
	"time"

	"github.com/healthy/entity"
	"github.com/joho/godotenv"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

var db *gorm.DB

func DB() *gorm.DB {
	return db
}

func ConnectionDB() {
	// โหลดค่าจากไฟล์ .env
	port := os.Getenv("BACKEND_PORT")
	if port == "" {
		port = "8080"
	}
	if err := godotenv.Load(); err != nil {
		panic("Error loading .env file")
	}

	// อ่านค่าจากไฟล์ .env
	// dbName := os.Getenv("DB_NAME")
	// dbUser := os.Getenv("DB_USER")
	// dbPassword := os.Getenv("DB_PASSWORD")
	// dsn := fmt.Sprintf("%s:%s@tcp(127.0.0.1:3306)/%s?charset=utf8mb4&parseTime=true&loc=Local", dbUser, dbPassword, dbName)

	// ตั้งค่า DSN สำหรับเชื่อมต่อกับ MySQL
	dbHost := os.Getenv("DB_HOST")
	dbPort := os.Getenv("DB_PORT")
	dbName := os.Getenv("DB_NAME")
	dbUser := os.Getenv("DB_USER")
	dbPassword := os.Getenv("DB_PASSWORD")

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=true&loc=Local", dbUser, dbPassword, dbHost, dbPort, dbName)

	database, err := gorm.Open(mysql.Open(dsn), &gorm.Config{})

	for i := 0; i < 10; i++ {
		database, err = gorm.Open(mysql.Open(dsn), &gorm.Config{})
		if err == nil {
			break
		}
		log.Printf("⏳ Waiting for DB... attempt %d\n", i+1)
		time.Sleep(2 * time.Second)
	}

	if err != nil {
		panic("failed to connect database")
	}
	fmt.Println("Connected to database")

	db = database

}

func SetupDatabase() {
	// สร้างหรืออัปเดตตารางตามโครงสร้างของ entity
	db.AutoMigrate(
		&entity.User{},
		&entity.Roles{}, //ok
		&entity.Category{},
		&entity.Comment{},
		&entity.Tag{},
		&entity.Notification{},
		&entity.Article{},
		&entity.Report{},
		&entity.Statuses{},
		&entity.TargetType{},
		&entity.ActivityLog{},
		&entity.Action{},
		&entity.ArticleFile{},
		&entity.ArticleStatusLog{},

		&entity.Point{},
		&entity.Leaderboard{},
		&entity.Dailylog{},
		&entity.Waterintake{},
		&entity.Gender{},
		&entity.CardioExercise{},
		&entity.CardioExerciseType{},
		&entity.StrengthExercise{},
		&entity.StrengthExerciseType{},
		&entity.Accessory{},
		&entity.Quest{},
		&entity.QuizList{},

		&entity.ChatSession{}, // <-- ต้องมีตัวนี้
		&entity.ChatMessage{}, // <-- ต้องมีตัวนี้
		&entity.ChatKeyword{}, // <-- ต้องมีตัวนี้
		&entity.EncryptedPII{},
		&entity.EvaluationSet{},
		&entity.EvaluationQuestion{},
		&entity.EvaluationResult{},
		&entity.EvaluationResponse{},
		&entity.LineKeywordLog{},
		&entity.ChatbotKeyword{},
		&entity.CategoryKeyword{},
		&entity.Document{},

		// Quizs
		&entity.QuizQuestion{},
		&entity.QuizAttempt{},
		&entity.QuizChoice{},
		&entity.QuizSession{},
		&entity.HealthTip{},

		&entity.TrainingRequest{},
		&entity.Dailysubmission{},

		// Archievement
		&entity.Achievement{},
		&entity.UserAchievement{},
		
		// Health and Disese
		&entity.Healthstats{},
		&entity.HealthstatsLog{},
		&entity.ChronicDisease{},
		&entity.DiseaseWaterIntake{},

	)

	// สร้างข้อมูล roles ถ้ายังไม่มี
	var roles = []entity.Roles{
		{Name: "admin"},
		{Name: "staff"},
		{Name: "user"},
	}
	statuses := []entity.Statuses{
		// สำหรับบทความ
		{Name: "draft", NameTH: "แบบร่าง"},
		{Name: "pending_approval", NameTH: "รอตรวจสอบ"},
		{Name: "published", NameTH: "เผยแพร่"},
		{Name: "rejected", NameTH: "ถูกปฏิเสธ"},
		{Name: "archived", NameTH: "เก็บถาวร"},
		{Name: "deleted", NameTH: "ลบแล้ว"},
		{Name: "revision_requested", NameTH: "ต้องแก้ไข"},

		// สำหรับรายงาน
		{Name: "report_pending", NameTH: "รอดำเนินการ"},
		{Name: "report_done", NameTH: "เสร็จสิ้น"},
		{Name: "report_rejected", NameTH: "ปฏิเสธรายงาน"},

		// สำหรับคำร้อง
		{Name: "training_pending", NameTH: "รอดำเนินการ"},
		{Name: "training_approved", NameTH: "เสร็จสิ้น"},
		{Name: "training_rejected", NameTH: "ปฏิเสธรายงาน"},

		{Name: "submission_pending", NameTH: "รอดำเนินการ"},
		{Name: "submission_approved", NameTH: "เสร็จสิ้น"},
		{Name: "submission_rejected", NameTH: "ปฏิเสธรายงาน"},
	}

	targets := []entity.TargetType{
		{Name: "article", NameTH: "บทความ"},
		{Name: "user", NameTH: "ผู้ใช้"},
		{Name: "tag", NameTH: "แท็ก"},
		{Name: "report", NameTH: "รายงาน"},
		{Name: "category", NameTH: "หมวดหมู่"},
		{Name: "comment", NameTH: "ความคิดเห็น"},
		{Name: "like", NameTH: "ถูกใจ"},
		{Name: "favorite", NameTH: "รายการโปรด"},
		{Name: "training-request", NameTH: "คำร้องขอจัดการอบรม"},
		{Name: "submission", NameTH: "กิจกรรมสุขภาพ"},
		{Name: "quiz", NameTH: "ควิซ"},
		{Name: "quest", NameTH: "ภารกิจ"},
		{Name: "request", NameTH: "คำร้องขอจัดการอบรม"},
		{Name: "historychat", NameTH: "ประวัติการสนทนาแอดมิน"},
		{Name: "chatbot-keyword", NameTH: "คีย์เวิร์ดแชทบอท"},
		{Name: "category-keyword", NameTH: "หมวดหมู่คีย์เวิร์ด"},
		{Name: "document", NameTH: "เอกสารความรู้"},
		{Name: "model-management", NameTH: "การจัดการโมเดล"},
		{Name: "model-evaluation", NameTH: "การประเมินผลโมเดล"},
		{Name: "evaluation-set", NameTH: "ชุดคำถามประเมินผล"},
		{Name: "chat_sessions", NameTH: "ประวัติการสนทนาผู้ใช้"},
		
	}

	actions := []entity.Action{
		{Name: "create", NameTH: "สร้าง"},
		{Name: "edit", NameTH: "แก้ไข"},
		{Name: "archive", NameTH: "เก็บถาวร"},
		{Name: "delete", NameTH: "ลบ"},
		{Name: "restore", NameTH: "กู้คืน"},

		{Name: "approve", NameTH: "อนุมัติ"},
		{Name: "reject", NameTH: "ปฏิเสธ"},
		{Name: "need vision", NameTH: "ขอให้แก้ไข"},

		{Name: "report", NameTH: "รายงาน"},
		{Name: "view", NameTH: "ดู"},

		{Name: "like", NameTH: "ถูกใจ"},
		{Name: "favorite", NameTH: "รายการโปรด"},
		{Name: "unlike", NameTH: "ยกเลิกถูกใจ"},
		{Name: "unfavorite", NameTH: "ยกเลิกรายการโปรด"},

		{Name: "reply", NameTH: "โต้ตอบ"},

		{Name: "done", NameTH: "ทำ"},

		{Name: "login", NameTH: "เข้าสู่ระบบ"},
		{Name: "logout", NameTH: "ออกจากสู่ระบบ"},
	}
	for _, action := range actions {
		db.FirstOrCreate(&action, entity.Action{Name: action.Name})
	}

	for _, target := range targets {
		db.FirstOrCreate(&target, entity.TargetType{Name: target.Name})
	}

	for _, status := range statuses {
		db.FirstOrCreate(&status, entity.Statuses{Name: status.Name})
	}
	for i := range roles {
		db.FirstOrCreate(&roles[i], entity.Roles{Name: roles[i].Name})
		db.First(&roles[i], "name = ?", roles[i].Name)
	}

	// สร้างผู้ใช้ admin
	hashedPassword, _ := HashPassword("123456")

	users := []entity.User{
		{
			Email:           "GlobalAdmin@gmail.com",
			UserName:        "แอดมินสุดหล่อ",
			Password:        hashedPassword,
			RoleID:          roles[0].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "Admin01@gmail.com",
			UserName:        "แอดมินสุดหล่อ01",
			Password:        hashedPassword,
			RoleID:          roles[0].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "Admin02@gmail.com",
			UserName:        "แอดมินสุดหล่อ02",
			Password:        hashedPassword,
			RoleID:          roles[0].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "staff01@gmail.com",
			UserName:        "พี่เอ",
			Password:        hashedPassword,
			RoleID:          roles[1].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "staff02@gmail.com",
			UserName:        "พี่บี",
			Password:        hashedPassword,
			RoleID:          roles[1].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "user01@gmail.com",
			UserName:        "น้องหนึ่ง",
			Password:        hashedPassword,
			RoleID:          roles[2].ID,
			IsEmailVerified: true,
		},
		{
			Email:           "user02@gmail.com",
			UserName:        "น้องสอง",
			Password:        hashedPassword,
			RoleID:          roles[2].ID,
			IsEmailVerified: true,
		},
	}

	for _, user := range users {
		var existingUser entity.User
		// Check if user exists by Email first
		err := db.Where("email = ?", user.Email).First(&existingUser).Error
		if err != nil && err == gorm.ErrRecordNotFound {
			db.Create(&user)
		}
	}

	var tags = []entity.Tag{
		{Name: "โภชนาการ"},
		{Name: "ออกกำลังกาย"},
		{Name: "สุขภาพจิต"},
		{Name: "การนอนหลับ"},
		{Name: "สุขภาพหัวใจ"},
		{Name: "ลดน้ำหนัก"},
		{Name: "การดูแลผิว"},
		{Name: "อาหารเสริม"},
		{Name: "สุขภาพผู้สูงอายุ"},
		{Name: "การตรวจสุขภาพ"},
	}
	for i := range tags {
		db.FirstOrCreate(&tags[i], entity.Tag{Name: tags[i].Name})
	}

	var genders = []entity.Gender{
		{Gender: "Male"},
		{Gender: "Female"},
	}
	for i := range genders {
		db.FirstOrCreate(&genders[i], entity.Gender{Gender: genders[i].Gender})
	}

	server := os.Getenv("SERVER")

	var categories = []entity.Category{
		{
			Icon:  server + "/uploads/icon/icon-daily.png",
			Name:  "อาหารและโภชนาการ",
			Cover: server + "/uploads/cover/04.jpg",
		},
		{
			Icon:  server + "/uploads/icon/icon-dumbbell.png",
			Name:  "การออกกำลังกาย",
			Cover: server + "/uploads/cover/02.jpg",
		},
		{
			Icon:  server + "/uploads/icon/icon-heart.png",
			Name:  "สุขภาพจิต",
			Cover: server + "/uploads/cover/01.jpg",
		},
		{
			Icon:  server + "/uploads/icon/icon-sleepy.png",
			Name:  "การนอนหลับ",
			Cover: server + "/uploads/cover/03.jpg",
		},
		{
			Icon:  server + "/uploads/icon/icon-virus.png",
			Name:  "โรคระบาด",
			Cover: server + "/uploads/cover/05.jpg",
		},
		{
			Icon:  server + "/uploads/icon/icon-other.png",
			Name:  "อื่นๆ",
			Cover: server + "/uploads/cover/06.jpg",
		},
	}

	for i := range categories {
		db.FirstOrCreate(&categories[i], entity.Category{Name: categories[i].Name})
	}

	var ctypes = []entity.CardioExerciseType{
		{Name: "Running", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 11.4},
		{Name: "Walking", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 4.0},
		{Name: "Jump Rope", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 12.3},
		{Name: "Cycling", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 8.5},
		{Name: "Swimming", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 9.5},
		{Name: "Stair Climbing", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 8.8},
		{Name: "Rowing", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 7.0},
		{Name: "Hiking", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 6.5},
		{Name: "Dancing", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 6.0},
		{Name: "Elliptical Trainer", CardioPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSE_MOVwUutHKno2mouJ6eLZ8zh9g1YO1JYpw&s", CaloriePerMin: 7.5},
	}

	for _, ct := range ctypes {
		db.FirstOrCreate(&ct, entity.CardioExerciseType{Name: ct.Name})
	}

	var stypes = []entity.StrengthExerciseType{
		{Name: "Bench Press", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Chest", Equipment: "Barbell"},
		{Name: "Incline Dumbbell Press", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Chest", Equipment: "Dumbbell"},
		{Name: "Push-Up", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Chest", Equipment: "Bodyweight"},

		{Name: "Barbell Squat", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Legs", Equipment: "Barbell"},
		{Name: "Leg Press", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Legs", Equipment: "Machine"},
		{Name: "Lunges", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Legs", Equipment: "Bodyweight"},

		{Name: "Deadlift", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Back", Equipment: "Barbell"},
		{Name: "Pull-Up", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Back", Equipment: "Bodyweight"},
		{Name: "Lat Pulldown", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Back", Equipment: "Machine"},

		{Name: "Shoulder Press", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Shoulders", Equipment: "Dumbbell"},
		{Name: "Lateral Raise", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Shoulders", Equipment: "Dumbbell"},
		{Name: "Front Raise", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Shoulders", Equipment: "Dumbbell"},

		{Name: "Barbell Curl", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Arms", Equipment: "Barbell"},
		{Name: "Dumbbell Curl", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Arms", Equipment: "Dumbbell"},
		{Name: "Tricep Pushdown", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Arms", Equipment: "Cable"},

		{Name: "Plank", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Core", Equipment: "Bodyweight"},
		{Name: "Sit-Up", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Core", Equipment: "Bodyweight"},
		{Name: "Hanging Leg Raise", StrengthPicture: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR70lEGJB0Ld6mgOQJ0-Q2o8lEa5aN3wikys6GvV0Uos_QOCPP1xA-Hr0QHO8DVtggX3Js&usqp=CAU", BodyPart: "Core", Equipment: "Bodyweight"},
	}

	for _, ex := range stypes {
		db.FirstOrCreate(&ex, entity.StrengthExerciseType{Name: ex.Name})
	}

	var icons = []entity.Accessory{
		{Emoji: "👑", Name: "Golden Crown", Description: "For the ultimate champion", RequiredPoints: 0, Category: "crown"},
		{Emoji: "💎", Name: "Diamond Crown", Description: "Rare and precious", RequiredPoints: 1000, Category: "crown"},

		// Hat Category
		{Emoji: "🎩", Name: "Top Hat", Description: "Classic and elegant", RequiredPoints: 0, Category: "hat"},
		{Emoji: "🧢", Name: "Baseball Cap", Description: "Casual and sporty", RequiredPoints: 0, Category: "hat"},
		{Emoji: "🎓", Name: "Graduation Cap", Description: "For the scholars", RequiredPoints: 500, Category: "hat"},

		// Flower Category
		{Emoji: "🌸", Name: "Cherry Blossom", Description: "Beautiful and delicate", RequiredPoints: 0, Category: "flower"},
		{Emoji: "🌹", Name: "Red Rose", Description: "Symbol of passion", RequiredPoints: 300, Category: "flower"},
		{Emoji: "🌻", Name: "Sunflower", Description: "Bright and cheerful", RequiredPoints: 400, Category: "flower"},

		// Cool Category
		{Emoji: "🕶️", Name: "Cool Sunglasses", Description: "Stay cool and stylish", RequiredPoints: 0, Category: "cool"},
		{Emoji: "⚡", Name: "Lightning Bolt", Description: "Electric personality", RequiredPoints: 600, Category: "cool"},
		{Emoji: "🎯", Name: "Target", Description: "Always on target", RequiredPoints: 700, Category: "cool"},

		// Cute Category
		{Emoji: "🎀", Name: "Pink Bow", Description: "Sweet and adorable", RequiredPoints: 0, Category: "cute"},
		{Emoji: "🦋", Name: "Butterfly", Description: "Graceful transformation", RequiredPoints: 350, Category: "cute"},
		{Emoji: "🌟", Name: "Shining Star", Description: "You're a star!", RequiredPoints: 800, Category: "cute"},

		// Special Category
		{Emoji: "🔥", Name: "Fire", Description: "You're on fire!", RequiredPoints: 1500, Category: "special"},
		{Emoji: "✨", Name: "Magic Sparkles", Description: "Magical and mystical", RequiredPoints: 2000, Category: "special"},
	}
	for i := range icons {
		db.FirstOrCreate(&icons[i], entity.Accessory{Emoji: icons[i].Emoji, Name: icons[i].Name, Description: icons[i].Description, RequiredPoints: icons[i].RequiredPoints, Category: icons[i].Category})
	}

	var quest = []entity.Quest{
		{
			Title:       "Sunday Reflection",
			Description: "Reflect on your week and plan ahead",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
			Duration:    15,
			Points:      130,
			DayOfWeek:   0, // Sunday
			Thumbnail:   "https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Morning Motivation",
			Description: "Start your week with positive energy",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
			Duration:    596,
			Points:      100,
			DayOfWeek:   1, // Monday
			Thumbnail:   "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Healthy Habits",
			Description: "Learn about building healthy routines",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
			Duration:    653,
			Points:      120,
			DayOfWeek:   2, // Tuesday
			Thumbnail:   "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Mindfulness Wednesday",
			Description: "Practice mindfulness and meditation",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
			Duration:    15,
			Points:      80,
			DayOfWeek:   3, // Wednesday
			Thumbnail:   "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Fitness Thursday",
			Description: "Exercise tips and techniques",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
			Duration:    15,
			Points:      110,
			DayOfWeek:   4, // Thursday
			Thumbnail:   "https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Nutrition Friday",
			Description: "Learn about healthy eating habits",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
			Duration:    60,
			Points:      90,
			DayOfWeek:   5, // Friday
			Thumbnail:   "https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
		{
			Title:       "Weekend Wellness",
			Description: "Relax and recharge for the week ahead",
			VideoURL:    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
			Duration:    15,
			Points:      150,
			DayOfWeek:   6, // Saturday
			Thumbnail:   "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
			IsActive:    true,
			UserID:      1,
		},
	}

	for i := range quest {
		db.FirstOrCreate(&quest[i], entity.Quest{Title: quest[i].Title, Description: quest[i].Description, VideoURL: quest[i].VideoURL, Duration: quest[i].Duration, Points: quest[i].Points, DayOfWeek: quest[i].DayOfWeek, Thumbnail: quest[i].Thumbnail, IsActive: quest[i].IsActive, UserID: quest[i].UserID})
	}

	var tips = []entity.HealthTip{
		{
			Title:    "Hydration Power",
			Tip:      "Drink a glass of water immediately after waking up to kickstart your metabolism",
			Point:    10,
			Category: "nutrition",
		},
		{
			Title:    "Movement Magic",
			Tip:      "Take a 5-minute walk every hour to improve circulation and reduce stress",
			Point:    15,
			Category: "exercise",
		},
		{
			Title:    "Mindful Moment",
			Tip:      "Practice deep breathing for 30 seconds before meals to aid digestion",
			Point:    12,
			Category: "mental",
		},
		{
			Title:    "Sleep Setup",
			Tip:      "Keep your bedroom temperature between 60-67°F for optimal sleep quality",
			Point:    20,
			Category: "sleep",
		},
		{
			Title:    "Posture Perfect",
			Tip:      "Set hourly reminders to check and correct your posture throughout the day",
			Point:    8,
			Category: "exercise",
		},
	}

	for i := range tips {
		db.FirstOrCreate(&tips[i], entity.HealthTip{Title: tips[i].Title, Tip: tips[i].Tip, Point: tips[i].Point, Category: tips[i].Category})
	}

	// seeding โรคประจำตัว
	var chronicDiseases = []entity.ChronicDisease{
		{Name: "ความดันโลหิตสูง (Hypertension)"},
		{Name: "เบาหวาน (Diabetes Mellitus)"},
		{Name: "โรคไตเรื้อรัง (Chronic Kidney Disease)"},
		{Name: "โรคหัวใจ (Heart Failure / Cardiovascular Disease)"},
		{Name: "โรคตับแข็ง (Liver Cirrhosis)"},
		{Name: "โรคเกาต์ (Gout)"},
		{Name: "นิ่วในทางเดินปัสสาวะ (Kidney Stones / Urolithiasis)"},
		{Name: "โรคอ้วน (Obesity / Metabolic Syndrome)"},
	}

	for i := range chronicDiseases {
		db.FirstOrCreate(&chronicDiseases[i], entity.ChronicDisease{Name: chronicDiseases[i].Name})
	}

	// seeding mapping น้ำดื่มของแต่ละโรค
	var diseaseWater = []entity.DiseaseWaterIntake{
		{
			ChronicDiseaseID: 1,
			MinIntakeLiters:  1.5,
			MaxIntakeLiters:  2.0,
			Notes:            "ระวังถ้ามี CKD ร่วม ต้องจำกัดน้ำ",
		},
		{
			ChronicDiseaseID: 2,
			MinIntakeLiters:  2.0,
			MaxIntakeLiters:  2.5,
			Notes:            "หากไม่มี CKD ให้ดื่มน้ำมากขึ้นเพื่อป้องกัน dehydration",
		},
		{
			ChronicDiseaseID: 3,
			MinIntakeLiters:  0.8,
			MaxIntakeLiters:  1.0,
			Notes:            "ตามปริมาณปัสสาวะ + 500 ml",
		},
		{
			ChronicDiseaseID: 4,
			MinIntakeLiters:  1.0,
			MaxIntakeLiters:  1.5,
			Notes:            "ขึ้นอยู่กับ severity ของโรคหัวใจ",
		},
		{
			ChronicDiseaseID: 5,
			MinIntakeLiters:  1.0,
			MaxIntakeLiters:  1.5,
			Notes:            "ถ้ามี ascites ต้องจำกัดน้ำมากขึ้น",
		},
		{
			ChronicDiseaseID: 6,
			MinIntakeLiters:  2.5,
			MaxIntakeLiters:  3.0,
			Notes:            "ควรดื่มน้ำมากเพื่อป้องกันการตกผลึกของกรดยูริก",
		},
		{
			ChronicDiseaseID: 7,
			MinIntakeLiters:  2.5,
			MaxIntakeLiters:  3.0,
			Notes:            "ป้องกันการเกิดนิ่วซ้ำ",
		},
		{
			ChronicDiseaseID: 8,
			MinIntakeLiters:  0,
			MaxIntakeLiters:  0,
			Notes:            "คำนวณตามน้ำหนัก: 30–35 ml/kg",
		},
	}

	for i := range diseaseWater {
		db.FirstOrCreate(&diseaseWater[i], entity.DiseaseWaterIntake{
			ChronicDiseaseID: diseaseWater[i].ChronicDiseaseID,
		})
	}
}


func SeedSystemCategories(db *gorm.DB) {
	log.Println("🌱 Seeding system categories...")

	// 1. กำหนดข้อมูลของหมวดหมู่ Emergency
	emergencyCategory := entity.CategoryKeyword{
		Name:             "สถานการณ์ฉุกเฉิน", // ⭐️ ใช้ Name เป็น Key
		Description:      "สำหรับเคสฉุกเฉินที่ต้องการการดูแลด่วน",
		IsSystemCategory: true,
	}

	// 2. ค้นหาด้วย "Name" ถ้าเจอให้อัปเดต, ถ้าไม่เจอให้สร้างใหม่
	if err := db.Where(entity.CategoryKeyword{Name: emergencyCategory.Name}).
		Assign(emergencyCategory).
		FirstOrCreate(&emergencyCategory).Error; err != nil {
		log.Printf("❌ Failed to seed 'สถานการณ์ฉุกเฉิน' category: %v\n", err)
	} else {
		log.Println("✅ 'สถานการณ์ฉุกเฉิน' category seeded successfully.")
	}

    // (ทางเลือก) Seed หมวดหมู่ General
    generalCategory := entity.CategoryKeyword{
        Name: "ข้อมูลทั่วไป", // ⭐️ ใช้ Name เป็น Key
        Description: "สำหรับเอกสารที่ไม่เข้าหมวดหมู่อื่น",
        IsSystemCategory: true, // อาจจะตั้งเป็น false เพื่อให้ลูกค้าแก้ไขชื่อได้
    }
    if err := db.Where(entity.CategoryKeyword{Name: generalCategory.Name}).
		Assign(generalCategory).
		FirstOrCreate(&generalCategory).Error; err != nil {
		log.Printf("❌ Failed to seed 'ข้อมูลทั่วไป' category: %v\n", err)
	} else {
		log.Println("✅ 'ข้อมูลทั่วไป' category seeded successfully.")
	}
}