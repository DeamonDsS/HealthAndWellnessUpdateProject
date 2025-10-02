# Health and Wellness Web Application

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

แพลตฟอร์มสุขภาพครบวงจรที่ให้บริการแชทบอท AI อัจฉริยะ, การจัดการข้อมูลสุขภาพ, และระบบวิเคราะห์พฤติกรรมผู้ใช้ พัฒนาด้วยสถาปัตยกรรม Microservices ที่ทันสมัยและยืดหยุ่น

![Architecture Diagram](https://raw.githubusercontent.com/Nuttagun/Health-And-Wellness/main/CPE-681008_Presentation_Health%20And%20Wellness%20Web%20Application.png)

## ✨ คุณสมบัติหลัก (Features)

*   **AI Chatbot (RAG Service):** แชทบอทที่ขับเคลื่อนด้วย LLMs (`gemma3:4b`) และเทคนิค RAG เพื่อตอบคำถามสุขภาพจากคลังความรู้ที่อัปโหลดได้
*   **Backend Service (Go):** API หลักสำหรับจัดการข้อมูลผู้ใช้, การยืนยันตัวตน (JWT, Google OAuth), และ Logic ของแอปพลิเคชัน
*   **Frontend Service (React):** ส่วนติดต่อผู้ใช้ที่สวยงามและใช้งานง่าย พัฒนาด้วย Vite
*   **Analytics Engine (Python):** บริการวิเคราะห์ข้อมูลพฤติกรรมการดื่มน้ำของผู้ใช้
*   **Document Management:** ระบบอัปโหลดและจัดการเอกสารความรู้สำหรับให้ AI ใช้งาน
*   **Secure & Scalable:** ออกแบบมาเพื่อความปลอดภัย (HTTPS, API Keys) และรองรับการขยายตัวในอนาคต

## 🛠️ สถาปัตยกรรมและเทคโนโลยี (Tech Stack)

| ประเภท             | เทคโนโลยี                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| **Containerization** | Docker & Docker Compose                                                                                |
| **Backend**        | Go (Golang)                                                                                            |
| **Frontend**       | React (Vite)                                                                                           |
| **Database**       | MySQL 8.0                                                                                              |
| **AI / LLM**       | **Orchestration:** LangChain<br>**LLM Service:** Ollama<br>**Models:** `gemma3:4b`, `nomic-embed-text`<br>**Vector Store:** ChromaDB |
| **Reverse Proxy**  | Nginx                                                                                                  |
| **CI/CD**          | (ถ้ามี เช่น GitHub Actions)                                                                            |

## 👥 ผู้พัฒนา (Contributors)

*   **นายณัฐกุล สมานใจ (B6504359)** - หัวหน้าโครงงาน (Project Lead) ผู้พัฒนาระบบแชทบอทเพื่อสุขภาพ (Health Chatbot System Developer)
*   **นายณัฐกิตติ์ อ่อนอินทร์ (B6508203)** - ผู้พัฒนาระบบสร้างเสริมสุขภาพ (Health Promotion System Developer)
*   **นายจีรพล เดชโสม (B6504748)** - ผู้พัฒนาระบบให้ความรู้สุขภาพ (Health Knowledge System Developer)

---

## 🚀 การติดตั้งและเริ่มต้นใช้งาน (Getting Started)

คู่มือนี้จะแนะนำขั้นตอนการติดตั้งและตั้งค่า Server สำหรับโปรเจกต์

### 1. ข้อกำหนดเบื้องต้น (Prerequisites)

*   **Git:** สำหรับการดึงโค้ดโปรเจกต์
*   **Docker & Docker Compose:** สำหรับการรันแอปพลิเคชันในรูปแบบ Container
*   **Domain Name:** ชื่อโดเมนที่ชี้มายัง IP Address ของ Server
*   **(แนะนำ) Certbot:** สำหรับการสร้าง SSL Certificate จาก Let's Encrypt

### 2. การดึงโค้ดโปรเจกต์ (Clone the Project)

```bash
git clone https://github.com/Nuttagun/Health-And-Wellness-Web-Application.git
cd Health-And-Wellness-Web-Application
```

### 3. การตั้งค่า Environment Variables (`.env`)

โปรเจกต์นี้ใช้ไฟล์ `.env` เพื่อจัดการค่า Configuration ที่สำคัญสำหรับแต่ละบริการ คุณจะต้องสร้างและแก้ไขไฟล์เหล่านี้ตามตัวอย่าง

#### 3.1. ไฟล์ `.env` หลัก (Root Directory)

สร้างไฟล์ `.env` ที่ Root ของโปรเจกต์ (ระดับเดียวกับ `docker-compose.yml`) สำหรับกำหนด Port ของบริการต่างๆ

**`./.env`**
```env
# Port mapping for services
FRONTEND_PORT=5173
BACKEND_PORT=8080
ANALYTICS_PORT=8000
RAG_PORT=8002
```

#### 3.2. บริการ Backend (`./backend/.env`)

**`./backend/.env`**
```env
# Database Connection
DB_HOST=db
DB_PORT=3306
DB_USER=bestAdmin
DB_PASSWORD=1234567890
DB_NAME=healthy_db

# Service URLs
DOMAIN=https://your-domain.com
SERVER=https://your-domain.com/api
RAG_API_URL=http://rag_service:8002
OLLAMA_API_URL=http://ollama:11434
PYTHON_AI_SERVICE_URL=http://analytics_engine:8000/water-behavior
PYTHON_AI_SERVICE_URL_ADMIN=http://analytics_engine:8000/water-behavior

# --- Security & API Keys ---
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
SENDER_EMAIL=your_sender_email@gmail.com
PASSWORD_SENDER_EMAIL=your_google_app_password
JWT_SECRET_KEY=generate_a_strong_jwt_secret
JWT_SECRET=generate_another_strong_jwt_secret
ENCRYPTION_KEY=generate_a_32_byte_encryption_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_IDS=your_telegram_chat_id
INTERNAL_SERVICE_API_KEY=generate_a_strong_internal_api_key
LINE_CHANNEL_SECRET=your_line_channel_secret
LINE_CHANNEL_ACCESS_TOKEN=your_line_channel_access_token
```
> **⚠️ สำคัญ:** `JWT_SECRET_KEY`, `JWT_SECRET`, `ENCRYPTION_KEY`, และ `INTERNAL_SERVICE_API_KEY` ควรเป็นค่าที่สุ่มขึ้นมาและมีความปลอดภัยสูง

#### 3.3. บริการ Frontend (`./frontend/.env`)

**`./frontend/.env`**
```env
VITE_API_URL=https://your-domain.com/api
VITE_WS_URL=wss://your-domain.com/ws
VITE_FRONTEND_URL=https://your-domain.com
```

#### 3.4. บริการ RAG (`./rag-service/.env`)

**`./rag-service/.env`**
```env
# AI Model Configuration
EMBEDDING_MODEL_NAME=nomic-embed-text
LLM_MODEL_NAME=gemma3:4b

# Service URLs
GO_BACKEND_URL=http://backend:8080
OLLAMA_PUBLIC_URL=http://ollama:11434

# Security - Must match the key in backend/.env
INTERNAL_SERVICE_API_KEY=the_same_strong_internal_api_key_as_backend
```

### 4. การตั้งค่า Nginx และ SSL

Nginx ทำหน้าที่เป็น Reverse Proxy และจัดการการเชื่อมต่อแบบ HTTPS

#### 4.1. แก้ไข `nginx.conf`

เปิดไฟล์ `nginx/nginx.conf` และแก้ไข `server_name` ให้เป็นชื่อโดเมนของคุณ

```nginx
# nginx/nginx.conf

...
server {
    listen 80;
    server_name your-domain.com www.your-domain.com; # <-- แก้ไขตรงนี้
    # ... (ส่วนของการ redirect ไปยัง https)
}

server {
    listen 443 ssl;
    server_name your-domain.com www.your-domain.com; # <-- และตรงนี้

    ssl_certificate /etc/nginx/ssl/nginx.crt;
    ssl_certificate_key /etc/nginx/ssl/nginx.key;
    ...
}
...
```

#### 4.2. การเตรียม SSL Certificate

คุณต้องมีไฟล์ Certificate (`.crt`) และ Key (`.key`) ในโฟลเดอร์ `nginx/ssl/`

*   **สำหรับ Production (แนะนำ):** ใช้ [Certbot](https://certbot.eff.org/) เพื่อขอ Certificate ฟรีจาก Let's Encrypt
    1.  ติดตั้ง Certbot บน Server ของคุณ
    2.  รันคำสั่ง `sudo certbot certonly --standalone -d your-domain.com`
    3.  คัดลอกไฟล์ Certificate ที่ได้ไปยังโปรเจกต์:
        ```bash
        sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ./nginx/ssl/nginx.crt
        sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ./nginx/ssl/nginx.key
        ```

*   **สำหรับ Development:** สร้าง Self-Signed Certificate
    ```bash
    mkdir -p ./nginx/ssl
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout ./nginx/ssl/nginx.key -out ./nginx/ssl/nginx.crt
    ```
    > (เบราว์เซอร์จะแสดงคำเตือนความปลอดภัยเมื่อใช้ Certificate ประเภทนี้)

### 5. การรันโปรเจกต์ (Run the Project)

หลังจากตั้งค่าทั้งหมดเรียบร้อยแล้ว ให้รัน Docker Compose เพื่อเริ่มบริการทั้งหมด:

```bash
docker compose up -d --build
```

*   `--build`: บังคับให้ Docker สร้าง Image ใหม่ทั้งหมดในการรันครั้งแรก
*   `-d`: รัน Container ทั้งหมดในเบื้องหลัง (Detached mode)

**การดึงโมเดล AI:** โปรเจกต์นี้ถูกตั้งค่าให้ดึงโมเดล `gemma3:4b` และ `nomic-embed-text` ภายใน docker โดยเข้าไปที่image ollama จากนั้นหา EXEC แล้วโหลดโมเดล ด้วยคำสั่ง 
*   `ollama pull gemma3:4b`
*   `ollama pull nomic-embed-text`
*   `ollama list`: สำหรับเช็คโมเดล

### 6. การตรวจสอบสถานะ (Check Status)

ตรวจสอบว่า Container ทั้งหมดทำงานปกติหรือไม่:

```bash
docker compose ps
```

คุณควรจะเห็นสถานะ `running` หรือ `Up` สำหรับทุกบริการ หากต้องการดู Log ของบริการใดบริการหนึ่ง:

```bash
docker compose logs -f backend
```

เมื่อทุกอย่างทำงานเรียบร้อย คุณจะสามารถเข้าถึงแอปพลิเคชันได้ที่ `https://your-domain.com`

---

## ⚖️ License

โปรเจกต์นี้เผยแพร่ภายใต้ **MIT License** - ดูรายละเอียดเพิ่มเติมได้ที่ไฟล์ [LICENSE](LICENSE).

### โมเดล AI ที่ใช้งาน (AI Models Used)

โปรเจกต์นี้มีการใช้งานโมเดลปัญญาประดิษฐ์จากภายนอก ซึ่งอยู่ภายใต้ License ของตนเอง:

*   **Gemma:** พัฒนาโดย Google และเผยแพร่ภายใต้ [Gemma Terms of Use](https://ai.google.dev/gemma/terms) ซึ่งอนุญาตให้ใช้งานในเชิงพาณิชย์ได้
*   **Nomic Embed Text:** พัฒนาโดย Nomic และเผยแพร่ภายใต้ [Apache 2.0 License](https://www.apache.org/licenses/LICENSE-2.0) ซึ่งอนุญาตให้ใช้งานในเชิงพาณิชย์ได้

เราขอขอบคุณผู้พัฒนาโมเดลเหล่านี้สำหรับการสนับสนุนวงการ Open Source AI

## 🤝 การมีส่วนร่วม (Contributing)

เรายินดีต้อนรับการมีส่วนร่วมจากทุกคน! หากคุณสนใจที่จะช่วยพัฒนาโปรเจกต์ สามารถทำตามขั้นตอนต่อไปนี้:
1.  Fork โปรเจกต์นี้
2.  สร้าง Branch ใหม่สำหรับ Feature ของคุณ (`git checkout -b feature/AmazingFeature`)
3.  Commit การเปลี่ยนแปลงของคุณ (`git commit -m 'Add some AmazingFeature'`)
4.  Push ไปยัง Branch ของคุณ (`git push origin feature/AmazingFeature`)
5.  เปิด Pull Request

