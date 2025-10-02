# ใช้ Go image เป็น base
FROM golang:1.24-alpine

# ตั้งค่า working directory ใน container
WORKDIR /app

# Copy ไฟล์ go.mod และ go.sum
COPY go.mod go.sum ./

# ดาวน์โหลดโมดูลทั้งหมดที่จำเป็น <--- ขั้นตอนนี้สำคัญมาก
RUN go mod download

# Copy source code ที่เหลือทั้งหมด
COPY . .

# สร้าง executable file ของ Go
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o main .

# เปิด port ที่แอปพลิเคชันใช้งาน
EXPOSE 8080

# คำสั่งสำหรับรันโปรแกรม
CMD ["./main"]