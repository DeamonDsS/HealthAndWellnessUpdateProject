package chatbot

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/healthy/services"
)

func GetOllamastatus(c *gin.Context) {
	status := services.CheckOllamaStatus()
    c.JSON(http.StatusOK, gin.H{
        "status": status,
    })
}
