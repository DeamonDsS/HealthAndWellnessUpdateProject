package main

import (
	"log"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/healthy/config"
	"github.com/healthy/controller/accessory"
	"github.com/healthy/controller/activitylog"
	"github.com/healthy/controller/articlefiles"
	"github.com/healthy/controller/articles"
	"github.com/healthy/controller/cardioexercises"
	"github.com/healthy/controller/categories"
	"github.com/healthy/controller/chatbot"
	"github.com/healthy/controller/chronicdisease"
	"github.com/healthy/controller/comments"
	"github.com/healthy/controller/count"
	"github.com/healthy/controller/dailylogs"
	"github.com/healthy/controller/dailysubmission"
	"github.com/healthy/controller/favoriteds"
	"github.com/healthy/controller/healthstats"
	healthstatslog "github.com/healthy/controller/healthstatsLog"
	"github.com/healthy/controller/leaderboard"
	"github.com/healthy/controller/likes"
	"github.com/healthy/controller/line"
	"github.com/healthy/controller/media"
	notification "github.com/healthy/controller/notifications"
	"github.com/healthy/controller/point"
	"github.com/healthy/controller/quest"
	"github.com/healthy/controller/quizattempts"
	"github.com/healthy/controller/quizchoices"
	"github.com/healthy/controller/quizlists"
	"github.com/healthy/controller/quizquestions"
	"github.com/healthy/controller/quizsessions"
	"github.com/healthy/controller/reports"
	"github.com/healthy/controller/strengthexercises"
	"github.com/healthy/controller/tags"
	"github.com/healthy/controller/trainingrequest"
	"github.com/healthy/controller/users"
	"github.com/healthy/controller/waterbehavior"
	"github.com/healthy/controller/waterintakes"
	"github.com/healthy/controller/achievement"
	"github.com/healthy/controller/userachievement"
	"github.com/healthy/controller/rewards"
	"github.com/healthy/middlewares"
	"github.com/healthy/services"
	"github.com/joho/godotenv"
	"github.com/line/line-bot-sdk-go/v7/linebot"
	"github.com/robfig/cron/v3"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found. RAG service might not work.")
	}

	services.InitPIIService()

	// open connection database
	config.ConnectionDB()
	config.SetupDatabase()
	config.SeedSystemCategories(config.DB())
	c := cron.New()

	// Every day at midnight
	// c.AddFunc("0 0 * * *", dailylogs.AutoCreateDailylogs)
	c.AddFunc("0 1 * * *", dailylogs.AutoCreateDailylogsFor7Days)
	
	// When start server, can remove later
	dailylogs.AutoCreateDailylogsFor7Days()
	

	
	telegramBotToken := os.Getenv("TELEGRAM_BOT_TOKEN")
	telegramChatIDsStr := os.Getenv("TELEGRAM_CHAT_IDS")

	var telegramService *services.TelegramNotifier
	if telegramBotToken != "" && telegramChatIDsStr != "" {
		chatIDs := strings.Split(telegramChatIDsStr, ",")
		telegramService = services.NewTelegramNotifier(telegramBotToken, chatIDs)
		log.Println("✅ Telegram Notifier is configured.")
	} else {
		log.Println("⚠️ Telegram Notifier is NOT configured.")
	}

	ragService, err := services.NewRAGService()
	if err != nil {
		log.Fatalf("FATAL: Could not initialize RAG Service: %v", err)
	}
	// ส่ง db เข้าไปเป็น argument ตัวที่สอง
	chatbotController := chatbot.NewChatbotController(ragService, config.DB(), telegramService) // <--- แก้ไขบรรทัดนี้
	evaluationController := chatbot.NewEvaluationController(config.DB(), ragService)
	documentController := chatbot.NewDocumentController(ragService)
	ChatbotKeywordController := chatbot.NewKeywordController(config.DB())
	CategoryController := chatbot.NewCategoryKeywordController(config.DB())
	internalServiceController := chatbot.NewServiceController(config.DB())

	channelSecret := os.Getenv("LINE_CHANNEL_SECRET")
	channelToken := os.Getenv("LINE_CHANNEL_ACCESS_TOKEN")

	bot, err := linebot.New(channelSecret, channelToken)
	if err != nil {
		log.Fatal("Failed to create LINE bot client:", err)
	}
	log.Println("✅ LINE bot client created successfully")

	ragServiceURL := os.Getenv("RAG_API_URL")
	lineController := line.NewLineController(bot, ragServiceURL, config.DB(), telegramService)

	notificationService := services.NewNotificationService(config.DB())
	notificationController := notification.NewNotificationController(notificationService)

	c.Start()

	r := gin.Default()
	media.SeedUploads(r)
	c.Start()
	r.Use(CORSMiddleware())

	// =======================
	// Static Media
	// =======================
	r.Static("/uploads", "./uploads")
	r.POST("/upload/:type/:id", media.UploadMedia)
	// =======================
	// Line
	// =======================

	r.POST("/line/webhook", lineController.HandleWebhook)

	// =======================
	// Auth Routes
	// =======================

	// Auth Route
	r.POST("/signup", users.SignUp)
	r.POST("/signin", users.SignIn)
	r.GET("/verify", users.VerifyEmail)
	r.PUT("/logout/:id", users.Logout)

	// OAuth routes
	auth := r.Group("/auth")
	{
		auth.POST("/signup", users.SignUp)
		auth.POST("/signin", users.SignIn)
		auth.GET("/verify", users.VerifyEmail)

		auth.POST("/forgot-password", users.ForgotPassword)
		auth.POST("/reset-password", users.ResetPassword)

		auth.GET("/google/login", users.GoogleLogin)
		auth.GET("/google/callback", users.GoogleCallback)
	}

	// =======================
	// Public Content Routes
	// =======================
	articleGroup := r.Group("/articles")
	articleGroup.Use(middlewares.OptionalAuthMiddleware())
	{
		articleGroup.GET("/:id", articles.GetArticleByID)
		articleGroup.GET("/search", articles.SearchArticles)

		articleGroup.GET("/up/:id", articles.GetArticleByIDForUpdate)
		articleGroup.GET("/user/:user_id", articles.GetArticleByUserID)
		articleGroup.GET("/top", articles.GetTopViewArticles)
		articleGroup.GET("relations/:id", articles.GetRelatedArticles)
	}

	commentGroup := r.Group("/comments")
	{
		commentGroup.GET("/article/:id", comments.GetCommentByArticleID)
		commentGroup.POST("", comments.CreateComments)
	}

	categoryGroup := r.Group("/categories")
	{
		categoryGroup.GET("", categories.GetAllCategories)
		categoryGroup.GET("/:id", categories.GetCategoryByID)
	}

	tagsGroup := r.Group("/tags")
	{
		tagsGroup.GET("", tags.GetAllTags)
		tagsGroup.GET("/:id", tags.GetTagByID)
	}

	usersGroup := r.Group("/users")
	{
		// Endpoint สำหรับดูความสำเร็จของผู้ใช้คนอื่นตาม User ID
		usersGroup.GET("/:id/achievements", userachievement.GetAchievementsByUserID)
	}

	// =======================
	// Authorized User Routes
	// =======================
	userAuth := r.Group("/user")
	userAuth.Use(middlewares.Authorizes())
	{
		userAuth.PATCH("/accept-policy", users.AcceptPolicy)
		userAuth.GET("/:id", users.Get)
		userAuth.GET("/curr", users.GetCurrentUser)
		userAuth.PUT("/profile/:id", users.UpdateUserSelf)
		userAuth.PUT("/change-password/:id", users.ChangePassword)
		userAuth.GET("/likes", likes.GetLikedArticles)
		userAuth.GET("/liked/:id", likes.HasUserLikedArticle)
		userAuth.GET("/favorites/:id", favoriteds.HasUserFavoritedArticle)
		userAuth.GET("/myfavorites", favoriteds.MyFavoritedArticle)
		userAuth.POST("/report", reports.CreateReport)
		userAuth.DELETE("/comment/:id", comments.ManageComment)
		userAuth.GET("/water-behavior", waterbehavior.GetUserClustersWithUser)

		chatHistoryGroup := userAuth.Group("/chat/history")
		{
			// ใช้ chatbotController ที่สร้างไว้แล้ว
			chatHistoryGroup.GET("", chatbotController.GetUserConversations)
			chatHistoryGroup.GET("/:sessionId", chatbotController.GetUserConversationMessages)
			chatHistoryGroup.DELETE("/:sessionId", chatbotController.DeleteUserConversation)
		}

		userAuth.GET("/my-achievements", userachievement.GetMyAchievements)
	}

	likesGroup := r.Group("/articles")
	likesGroup.Use(middlewares.Authorizes())
	{
		likesGroup.POST("/:id/like", likes.LikeArticle)
		likesGroup.POST("/:id/share", likes.ShareCountIncrement)
		likesGroup.DELETE("/:id/unlike", likes.UnlikeArticle)

	}

	favoritedsGroup := r.Group("/articles")
	favoritedsGroup.Use(middlewares.Authorizes())
	{
		likesGroup.POST("/:id/favorite", favoriteds.FavoriteArticle)
		likesGroup.DELETE("/:id/unfavorite", favoriteds.UnfavoriteArticle)

	}

	articleAuth := r.Group("/articles")
	articleAuth.Use(middlewares.Authorizes())
	{
		articleAuth.POST("", articles.CreateArticle)
		articleAuth.PUT("/:id", articles.UpdateArticle)
		articleAuth.DELETE("/:id", articles.ManageArticle)
		articleAuth.GET("/:id/status-logs", articles.GetArticleStatusLogs)
	}

	articleFileGroup := r.Group("/article-files")
	articleFileGroup.Use(middlewares.Authorizes())
	{
		articleFileGroup.POST("", articlefiles.CreateArticleFile)
		articleFileGroup.GET("", articlefiles.ListArticleFiles)
		articleFileGroup.GET("/:id", articlefiles.GetArticleFile)
		articleFileGroup.PUT("/:id", articlefiles.UpdateArticleFile)
		articleFileGroup.DELETE("/:id", articlefiles.DeleteArticleFile)
	}

	// =======================
	// Admin Routes
	// =======================
	admin := r.Group("/admin")
	admin.Use(middlewares.Authorizes())
	admin.Use(middlewares.AuthorizesAdmin())
	{
		admin.GET("/users", users.GetAll)
		admin.PUT("/user/:id", users.UpdateUserByAdmin)
		admin.PUT("/delete/:id", users.Delete)
		admin.GET("/report", reports.GetAllReport)
		admin.PUT("/report/:id", reports.UpdateStatusReport)

		// Tags & Categories (admin only)
		admin.POST("/tags", tags.CreateTag)
		admin.PUT("/tags/:id", tags.UpdateTag)
		admin.DELETE("/tags/:id", tags.DeleteTag)

		admin.POST("/categories", categories.CreateCategory)
		admin.PUT("/categories/:id", categories.UpdateCategory)
		admin.DELETE("/categories/:id", categories.DeleteCategory)

		admin.GET("/comments", comments.GetAllComment)
		admin.DELETE("/comments/:id", comments.ManageComment)

		admin.GET("/article/countUnApprove", count.GetArticleCountUnApprove)
		admin.GET("/article/countUnResolve", count.GetArticleCountUnResolve)
		admin.GET("/comment/countUnResolve", count.GetCommentCountUnResolve)

		admin.GET("/audit-logs", activitylog.GetActivityLog)
		admin.GET("/action-frequency", activitylog.GetActionFrequency)

		admin.GET("/target-type-breakdown", activitylog.GetTargetTypeBreakdown)
		admin.GET("/recent-logs?limit=50", activitylog.GetRecentLogs)

		achievementRoutes := admin.Group("/achievements")
		{
    		achievementRoutes.POST("/", achievement.CreateAchievement)
    		achievementRoutes.GET("/", achievement.GetAllAchievements)
    		achievementRoutes.GET("/:id", achievement.GetAchievementByID)
    		achievementRoutes.PUT("/:id", achievement.UpdateAchievement)
    		achievementRoutes.DELETE("/:id", achievement.DeleteAchievement)
		}

		admin.GET("/user-clusters", waterbehavior.GetClusterForAllUsers)

	}
	

	healthstatsGroup := r.Group("/healthstats")
	healthstatsGroup.Use(middlewares.Authorizes())
	{
		healthstatsGroup.GET("", middlewares.AuthorizesAdmin(), healthstats.GetAll)
		healthstatsGroup.GET("/:id", healthstats.Get)
		healthstatsGroup.PUT("/:id", healthstats.Update)
		healthstatsGroup.DELETE("/:id", healthstats.Delete)
		healthstatsGroup.GET("/user/:id", healthstats.GetByUserID)
		healthstatsGroup.GET("/user/:id/latest", healthstats.GetLatestByUserID)
		healthstatsGroup.POST("", healthstats.Create)

		healthstatsGroup.GET("tip", healthstats.GetAllHealthTips)

		healthstatsGroup.GET("/:id/chronic-diseases", healthstats.GetChronicDiseasesByHealthstatsID)
		healthstatsGroup.POST("/:id/chronic-diseases", healthstats.AddChronicDiseasesToHealthstats)
		healthstatsGroup.DELETE("/:id/chronic-diseases", healthstats.RemoveChronicDiseasesFromHealthstats)
		healthstatsGroup.PUT("/:id/chronic-diseases", healthstats.ReplaceChronicDiseasesOfHealthstats)
	}

	healthstatsLogGroup := r.Group("/healthstatslogs")
	healthstatsLogGroup.Use(middlewares.Authorizes())
	{
		healthstatsLogGroup.POST("", healthstatslog.CreateLog)                           
		healthstatsLogGroup.GET("", middlewares.AuthorizesAdmin(), healthstatslog.GetAllLogs)                         
		healthstatsLogGroup.GET("/:id", healthstatslog.GetLog)                          
		healthstatsLogGroup.GET("/user/:id", healthstatslog.GetLogsByUserID)             
		healthstatsLogGroup.GET("/user/:id/latest", healthstatslog.GetLatestLogByUserID)
		healthstatsLogGroup.GET("/monthly/user/:id", healthstatslog.GetMonthlyReportByUserID)
		healthstatsLogGroup.GET("/monthly/user/manus/:id", healthstatslog.GetMonthlyReportByUserIDManus)
	}

	pointGroup := r.Group("/point", middlewares.Authorizes())
	{
		pointGroup.GET("", point.GetAll)
		pointGroup.GET("/rank", point.GetRankedPoints)
		pointGroup.GET("/desc", point.GetAllByPoint)
		pointGroup.GET("/by-user/:id", point.GetByUserID) // ยังไม่เห็นไฟล์ ต้องตรวจเจ้าของ
		pointGroup.GET("/:id", point.Get)

		pointAdmin := pointGroup.Group("", middlewares.AuthorizesAdmin())
		pointAdmin.POST("", point.Create)
		pointAdmin.PUT("/:id", point.Update)
		pointAdmin.DELETE("/:id", point.Delete)
	}

	tipGroup := r.Group("/health-tips", middlewares.Authorizes())
	tipGroup.POST("/:id/complete", rewards.CompleteTip)

	dailylogGroup := r.Group("/dailylogs")
	dailylogGroup.Use(middlewares.Authorizes())
	{
		dailylogGroup.GET("/", middlewares.AuthorizesAdmin(), dailylogs.GetAll)
		dailylogGroup.GET("/:id", dailylogs.Get)
		dailylogGroup.GET("/:id/today", dailylogs.GetTodayDailylogID)
		dailylogGroup.POST("/", dailylogs.Create)
		dailylogGroup.PUT("/:id", middlewares.AuthorizesAdmin(), dailylogs.Update)
		dailylogGroup.DELETE("/:id", middlewares.AuthorizesAdmin(), dailylogs.Delete)
		dailylogGroup.POST("/ensure", dailylogs.EnsureDailyLog)
		dailylogGroup.POST("/checked", dailylogs.CheckAndCreate)
	}

	waterintakesGroup := r.Group("/waterintakes")
	waterintakesGroup.Use(middlewares.Authorizes())
	{
		waterintakesGroup.GET("/", waterintakes.GetAll)
		waterintakesGroup.GET("/summary", waterintakes.GetTodaySummary)
		waterintakesGroup.GET("/:id", waterintakes.Get)
		waterintakesGroup.GET("/:id/today", waterintakes.GetByDailyLogID)
		waterintakesGroup.POST("/", waterintakes.Create)
		waterintakesGroup.POST("/water", waterintakes.CreateWithLog)
		waterintakesGroup.PUT("/:id", waterintakes.Update)
		waterintakesGroup.DELETE("/:id", waterintakes.Delete)
		waterintakesGroup.GET("/streak/:user_id", waterintakes.GetWaterIntakeStreak)
	}

	cardioexercisesGroup := r.Group("/cardio")
	cardioexercisesGroup.Use(middlewares.Authorizes())
	{
		cardioexercisesGroup.GET("/", cardioexercises.GetAllCardio)
		cardioexercisesGroup.POST("/", cardioexercises.CreateCardio)
		cardioexercisesGroup.GET("/type", cardioexercises.GetAllCardioTypes)
		cardioexercisesGroup.GET("/dailylog/:id", cardioexercises.GetCardioByDailylogID)
	}

	strengthexercisesGroup := r.Group("/strength")
	strengthexercisesGroup.Use(middlewares.Authorizes())
	{
		strengthexercisesGroup.GET("/", strengthexercises.GetAllStrength)
		strengthexercisesGroup.POST("/", strengthexercises.CreateStrength)
		strengthexercisesGroup.GET("/type", strengthexercises.GetAllStrengthTypes)
		strengthexercisesGroup.GET("/dailylog/:id", strengthexercises.GetStrengthByDailylogID)
	}

	accessoryGroup := r.Group("/accessory")
	{
		accessoryGroup.GET("/", accessory.GetAllAccesorys)
		accessoryGroup.GET("/:id", accessory.GetAccesoryByID)

		accAdmin := accessoryGroup.Group("", middlewares.Authorizes(), middlewares.AuthorizesAdmin())
		accAdmin.POST("/", accessory.CreateAccesory)
		accAdmin.PUT("/:id", accessory.UpdateAccesory)
		accAdmin.DELETE("/:id", accessory.DeleteAccesory)
	}

	leaderboardGroup := r.Group("/leaderboard")
	{
		leaderboardGroup.GET("/", leaderboard.GetAll)
		leaderboardGroup.GET("/:id", leaderboard.Get)
		leaderboardGroup.GET("/rank", leaderboard.GetRankedPoints)
		leaderboardGroup.GET("/user/:id", leaderboard.GetByUserID)
		leaderboardGroup.GET("/point", leaderboard.GetAllByPoint)
		leaderboardGroup.POST("/me", middlewares.Authorizes(), leaderboard.EnsureMine)
		leaderboardGroup.PUT("/me/accessory", middlewares.Authorizes(), leaderboard.UpdateMyAccessory)

		lbAdmin := leaderboardGroup.Group("", middlewares.Authorizes(), middlewares.AuthorizesAdmin())
		lbAdmin.POST("/", leaderboard.Create)
		lbAdmin.PUT("/user/:id", leaderboard.UpdateLeaderboardByUserID)
		lbAdmin.PUT("/reset", leaderboard.ResetAllPoints)
		lbAdmin.PUT("/:id", leaderboard.Update)
		lbAdmin.DELETE("/:id", leaderboard.Delete)
	}

	questGroup := r.Group("/quest")
	questGroup.Use(middlewares.Authorizes())
	{
		questGroup.GET("/", quest.GetAll)
		questGroup.GET("/:id", quest.Get)
		questGroup.POST("/:id/complete", rewards.CompleteQuest)

		questAdmin := questGroup.Group("", middlewares.AuthorizesAdmin())
		questAdmin.POST("/", quest.Create)
		questAdmin.PUT("/:id", quest.Update)
		questAdmin.DELETE("/:id", quest.Delete)
	}

	quizGroup := r.Group("/quiz")
	quizGroup.Use(middlewares.Authorizes())
	{
		quizGroup.GET("/list", quizlists.GetAllQuizLists)
		quizGroup.GET("/list/:id", quizlists.GetQuizListByID)

		quizGroup.GET("/question", quizquestions.GetAll)
		quizGroup.GET("/question/:id", quizquestions.Get)

		quizGroup.GET("/choice", quizchoices.GetAll)
		quizGroup.GET("/choice/:id", quizchoices.Get)

		quizGroup.GET("/attempt/:id", quizattempts.Get)
		quizGroup.POST("/attempt", quizattempts.Create)

		quizGroup.GET("/session/:id", quizsessions.Get)
		quizGroup.POST("/session", quizsessions.Create)
		quizGroup.PUT("/session/:id", quizsessions.Update)
		quizGroup.GET("/session/today/:userId", quizsessions.HasPlayedToday)
		quizGroup.GET("/session/user/:id", quizsessions.GetSessionByUserId)
		quizGroup.GET("/session/check/:userId/:quizListId", quizsessions.HasUserAttemptedQuizList)
		quizGroup.GET("/session/all", quizsessions.GetAllForAdmin)
		quizGroup.GET("/session/by-list/:quizListId", quizsessions.GetSessionsByQuizListID)

	}

	quizAdmin := quizGroup.Group("", middlewares.AuthorizesAdmin()) // quizGroup มี Authorizes อยู่แล้ว
	{
		quizAdmin.POST("/list", quizlists.CreateQuizList)
		quizAdmin.DELETE("/list/:id", quizlists.DeleteQuizList)

		quizAdmin.POST("/question", quizquestions.Create)
		quizAdmin.PUT("/question/:id", quizquestions.Update)
		quizAdmin.DELETE("/question/:id", quizquestions.Delete)
		quizAdmin.POST("/question/plus", quizquestions.CreateWithEndpoint)

		quizAdmin.POST("/choice", quizchoices.Create)
		quizAdmin.PUT("/choice/:id", quizchoices.Update)
		quizAdmin.DELETE("/choice/:id", quizchoices.Delete)

		quizAdmin.GET("/attempt", quizattempts.GetAll)
		quizAdmin.PUT("/attempt/:id", quizattempts.Update)
		quizAdmin.DELETE("/attempt/:id", quizattempts.Delete)

		quizAdmin.GET("/session", quizsessions.GetAll)
		quizAdmin.DELETE("/session/:id", quizsessions.Delete)
	}

	trainingRequestGroup := r.Group("/training-requests")
	trainingRequestGroup.Use(middlewares.Authorizes())
	{
		// Training Requests routes
		trainingRequestGroup.GET("/:id", trainingrequest.Get)
		trainingRequestGroup.POST("", trainingrequest.Create)
		trainingRequestGroup.PUT("/:id", trainingrequest.Update)
		trainingRequestGroup.DELETE("/:id", trainingrequest.Delete)
		trainingRequestGroup.GET("/:id/user", trainingrequest.GetRequestByUserId)

		// Admin actions
		trainingRequestGroup.GET("", middlewares.AuthorizesAdmin(), trainingrequest.GetAll)
		trainingRequestGroup.PATCH("/:id/approve", middlewares.AuthorizesAdmin(), trainingrequest.Approve)
		trainingRequestGroup.PATCH("/:id/reject", middlewares.AuthorizesAdmin(), trainingrequest.Reject)
	}

	dailysubmissionGroup := r.Group("/dailysubmissions")
	dailysubmissionGroup.Use(middlewares.Authorizes())
	{
		dailysubmissionGroup.GET("/:id", dailysubmission.Get)
		dailysubmissionGroup.POST("", dailysubmission.Create)
		dailysubmissionGroup.PUT("/:id", dailysubmission.Update)
		dailysubmissionGroup.DELETE("/:id", dailysubmission.Delete)
		dailysubmissionGroup.GET("/user/:id", dailysubmission.GetByUserId)

		dailysubmissionGroup.GET("", middlewares.AuthorizesAdmin(), dailysubmission.GetAll)
		dailysubmissionGroup.PATCH("/:id/approve", middlewares.AuthorizesAdmin(), dailysubmission.Approve)
		dailysubmissionGroup.PATCH("/:id/reject", middlewares.AuthorizesAdmin(), dailysubmission.Reject)
	}

	chronicDiseaseGroup := r.Group("/chronic-diseases")
	{
		// อ่านรายชื่อโรค: เปิดสาธารณะ (ใช้ในหน้า signup/firstStat ก่อน login ถ้ามี)
		chronicDiseaseGroup.GET("/", chronicdisease.GetAll)
		chronicDiseaseGroup.GET("/:id", chronicdisease.Get)

		// ข้อมูลสุขภาพของผู้ใช้: ต้อง login (handler ตรวจเจ้าของอีกชั้น)
		chronicDiseaseGroup.GET("/adjusted-water-intake/:healthstats_id",
			middlewares.Authorizes(), chronicdisease.CalculateAdjustedWaterIntake)

		// เขียน: admin เท่านั้น
		cdAdmin := chronicDiseaseGroup.Group("", middlewares.Authorizes(), middlewares.AuthorizesAdmin())
		cdAdmin.POST("/", chronicdisease.Create)
		cdAdmin.PUT("/:id", chronicdisease.Update)
		cdAdmin.DELETE("/:id", chronicdisease.Delete)
	}

	// =======================
	// Example Protected API
	// =======================

	// /notifications
	notiGroup := r.Group("/notifications")
	notiGroup.Use(middlewares.OptionalAuthMiddleware())
	{
		notiGroup.GET("", notificationController.GetNotifications)
		notiGroup.PUT("/read/:id", notificationController.MarkAsRead)
		notiGroup.POST("", notificationController.CreateNotification)
		notiGroup.POST("/read-all", notificationController.MarkAllAsRead)

	}

	// WS
	r.GET("/ws", notificationController.WsHandler)

	r.GET("/api", func(c *gin.Context) {
		c.JSON(200, gin.H{"message": "Welcome to Dashboard!"})
	})

	r.GET("/ws/chat", chatbot.WsChatHandler)

	apiTest := r.Group("/api-test")
	apiTest.Use(middlewares.Authorizes())
	{
		chat := apiTest.Group("/chat")
		{
			chat.POST("/start", chatbotController.StartChatSession)
			chat.GET("/history/decrypted/:sessionId", chatbotController.GetDecryptedChatHistory)
			chat.GET("/history/:sessionId", chatbotController.GetChatHistory) // เพิ่มบรรทัดนี้
			chat.POST("/ask", chatbotController.HandleChat)
			chat.POST("/feedback", chatbotController.HandleFeedback)

			chat.POST("/admin/reply", chatbotController.AdminReply)
			chat.PUT("/admin/disable/:sessionId", chatbotController.DisableAdminMode)

			chat.POST("/admin-message", chatbotController.SendMessageToAdmin)

		}
	}

	apiInternal := r.Group("/api-internal")
	{
		chat := apiInternal.Group("/chat")
		{
			chat.GET("/ollama-status", chatbot.GetOllamastatus)
			chat.GET("/keywords", ChatbotKeywordController.GetAllKeywordsForChatbot)
		}
	}
	// ====================================================================
	// ⭐️ ประตูพิเศษสำหรับ CHATBOT SERVICE (Python) ⭐️
	// ====================================================================
	// สร้างกลุ่ม API สำหรับให้ Service อื่นเรียกใช้โดยเฉพาะ

	serviceAPI := r.Group("/api/v1/service")
	// ใช้ Middleware ที่เราสร้างขึ้นมาเฝ้าประตูนี้
	serviceAPI.Use(middlewares.ServiceAuthMiddleware()) // <--- นี่คือการ์ดเฝ้าประตู
	{
		// API สำหรับดึงข้อมูลสุขภาพ
		serviceAPI.GET("/users/:id/health-profile", internalServiceController.GetLatestHealthProfileByUserID)

		// API สำหรับดึงวิดีโอ (เรียกใช้ Controller ใหม่)
		serviceAPI.GET("/active-quests", internalServiceController.GetAllQuests)

		// API สำหรับแปลง SessionID เป็น UserID (เรียกใช้ Controller ใหม่)
		serviceAPI.GET("/chat-sessions/:sessionId/user", internalServiceController.GetUserIDBySessionID)

		// API สำหรับแปลง ดึงarticle status = 3
		serviceAPI.GET("/articles", internalServiceController.GetAllArticlesForService)

	}

	apiChatbotAdmin := r.Group("/api-chatbot")
	apiChatbotAdmin.GET("/list-models", chatbot.GetOllamaModels)
	apiChatbotAdmin.GET("/list-models-friendly", evaluationController.GetFriendlyModels)
	apiChatbotAdmin.Use(middlewares.Authorizes())
	apiChatbotAdmin.Use(middlewares.AuthorizesAdmin())
	{
		dashboard := apiChatbotAdmin.Group("/dashboard")
		{
			dashboard.GET("/cards", chatbot.GetDashboardCards)
			dashboard.GET("/history", chatbot.GetConversationHistory)
			dashboard.GET("/history/:sessionId", chatbot.GetConversationDetails)
			dashboard.PUT("/history/:sessionId/status", chatbot.UpdateConversationStatus)
			dashboard.POST("/history/:sessionId/reply", chatbot.AdminReplyToSession)
			dashboard.POST("/history/soft-delete", chatbot.BulkSoftDeleteWithCascade)
			dashboard.POST("/history/restore", chatbot.BulkRestoreSessions)
		}

		// Dashboard stats
		apiChatbotAdmin.GET("/stats", chatbot.GetDashboardStats)
		apiChatbotAdmin.GET("/chart-data", chatbot.GetChartData)
		apiChatbotAdmin.GET("/metrics", chatbot.GetMetrics)

		keywordAnalyticsGroup := apiChatbotAdmin.Group("/analytics/keywords")
		{
			keywordAnalyticsGroup.GET("", chatbotController.GetKeywordUsageAnalytics)
			keywordAnalyticsGroup.GET("/export", chatbotController.ExportKeywordData)
		}

		// เพิ่ม admin communication routes
		apiChatbotAdmin.GET("/sessions", chatbotController.GetAdminSessions)
		apiChatbotAdmin.GET("/sessions/:sessionId/messages", chatbotController.GetSessionMessages)

		analyticsGroup := apiChatbotAdmin.Group("/analytics")
		{
			analyticsGroup.GET("/performance", evaluationController.GetPerformanceAnalytics)
			analyticsGroup.GET("/feedback", evaluationController.GetFeedbackAnalytics)
		}

		evaluationGroup := apiChatbotAdmin.Group("/evaluation")
		{
			evaluationGroup.POST("/sets", evaluationController.CreateEvaluationSet)
			evaluationGroup.GET("/sets", evaluationController.GetEvaluationSets)
			evaluationGroup.GET("/sets/:id", evaluationController.GetEvaluationSetDetails)
			evaluationGroup.DELETE("/sets/:id", evaluationController.DeleteEvaluationSet)
			evaluationGroup.PUT("/sets/:id", evaluationController.UpdateEvaluationSet)

			evaluationGroup.POST("/sets/:id/questions", evaluationController.AddQuestionToSet)
			evaluationGroup.DELETE("/questions/:questionId", evaluationController.DeleteQuestionFromSet)

			// --- ✨ เพิ่ม 3 Routes ใหม่นี้เข้าไป ---
			evaluationGroup.POST("/run", evaluationController.RunEvaluation)                        // Endpoint สำหรับเริ่มการประเมิน
			evaluationGroup.GET("/results", evaluationController.ListEvaluationResults)             // Endpoint สำหรับดึงประวัติการประเมินทั้งหมด
			evaluationGroup.GET("/results/:id", evaluationController.GetEvaluationResultDetails)    // Endpoint สำหรับดึงรายละเอียดการประเมินครั้งเดียว
			evaluationGroup.DELETE("/results/:id", evaluationController.SoftDeleteEvaluationResult) //Endpoin สำหรับลบการประเมิน

			//responetimr
		}

		configGroup := apiChatbotAdmin.Group("/config")
		{
			configGroup.POST("", chatbotController.UpdateChatbotConfig)
			configGroup.GET("", chatbotController.GetChatbotConfig)
		}

		documentGroup := apiChatbotAdmin.Group("/documents")
		{
			documentGroup.POST("/upload", documentController.UploadDocument)
			documentGroup.GET("", documentController.ListDocuments)
			documentGroup.DELETE("", documentController.DeleteDocument)
		}

		keywordGroup := apiChatbotAdmin.Group("/keywords")
		{
			keywordGroup.GET("", ChatbotKeywordController.GetAllKeywordsForChatbot)
			keywordGroup.POST("", ChatbotKeywordController.CreateKeyword)
			keywordGroup.PUT("/:id", ChatbotKeywordController.UpdateKeyword)
			keywordGroup.DELETE("/:id", ChatbotKeywordController.DeleteKeyword)
		}

		categoryRoutes := apiChatbotAdmin.Group("/categories")
		{
			categoryRoutes.POST("", CategoryController.CreateCategory)
			categoryRoutes.GET("", CategoryController.GetAllCategories)
			categoryRoutes.GET("/:id", CategoryController.GetCategory)
			categoryRoutes.PUT("/:id", CategoryController.UpdateCategory)
			categoryRoutes.DELETE("/:id", CategoryController.DeleteCategory)
			categoryRoutes.GET("/names", CategoryController.GetAllCategoryNames)
		}
	}

	apiV1 := r.Group("/api/v1")
	apiV1.Use(middlewares.Authorizes()) // Middleware จะถูกใช้กับทุกอย่างในกลุ่มนี้
	{
		// Group สำหรับ LINE Admin
		lineAdminAPI := apiV1.Group("/line/admin")
		// สามารถเพิ่ม Middleware สำหรับ Admin โดยเฉพาะได้
		lineAdminAPI.Use(middlewares.AuthorizesAdmin())
		{
			// Endpoint นี้จะถูกป้องกันโดย Authorizes() และ AuthorizesAdmin()
			lineAdminAPI.GET("/logs", lineController.GetRecentLogs)
		}

	}
	
	port := os.Getenv("BACKEND_PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("Server started at ", os.Getenv("SERVER"))

	// Start server
	log.Println("Server started at ", os.Getenv("SERVER"))
	r.Run(":" + port)

}
var allowedOrigins map[string]bool

func addOrigin(raw string) {
	u := strings.TrimSpace(strings.TrimRight(raw, "/"))
	if u == "" {
		return
	}
	allowedOrigins[u] = true
	log.Printf("✅ Added CORS origin: %s", u)
}

func init() {
	// เผื่อกรณี init() รันก่อน ConnectionDB()
	_ = godotenv.Load()

	allowedOrigins = make(map[string]bool)
	log.Println("Initializing CORS origins...")

	// Origin สำหรับรัน local / LAN ของ Vite
	addOrigin("http://localhost:5173")
	addOrigin("http://127.0.0.1:5173")
	addOrigin("http://192.168.1.115:5173")

	// Origin จาก env (รองรับทั้ง DOMAIN และ FRONTEND_URL)
	addOrigin(os.Getenv("DOMAIN"))
	addOrigin(os.Getenv("FRONTEND_URL"))
}

func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.Request.Header.Get("Origin")
		c.Writer.Header().Set("Vary", "Origin")

		if allowedOrigins[origin] {
			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
			c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
			c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
			c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")
		}

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}

// func init() {

// 	frontendURL := os.Getenv("DOMAIN")


// 	allowedOrigins = make(map[string]bool)
// 	log.Println("Initializing CORS origins...")


// 	if frontendURL != "" {
// 		allowedOrigins[frontendURL] = true
// 		log.Printf("✅ Added Production CORS origin: %s", frontendURL)
// 	} else {
// 		log.Println("⚠️ 'DOMAIN' environment variable not set. Production frontend may not connect.")
// 	}

// }

// func CORSMiddleware() gin.HandlerFunc {
// 	return func(c *gin.Context) {
// 		origin := c.Request.Header.Get("Origin")
// 		if allowedOrigins[origin] {
// 			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
// 			c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
// 			c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
// 			c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")
// 		}

// 		if c.Request.Method == "OPTIONS" {
// 			c.AbortWithStatus(204)
// 			return
// 		}

// 		c.Next()
// 	}
// }
