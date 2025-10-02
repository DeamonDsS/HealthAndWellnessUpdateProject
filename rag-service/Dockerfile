# FROM python:3.13.7-slim

# WORKDIR /app

# RUN apt-get update && apt-get install -y \
#     gcc \
#     g++ \
#     curl \
#     && rm -rf /var/lib/apt/lists/*

# COPY requirements.txt .
# RUN pip install --no-cache-dir -r requirements.txt


# COPY . .

# EXPOSE 8002

# CMD ["python", "main.py"]


# rag-service/Dockerfile
FROM python:3.13.7-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8002

# แก้ไข 'main:app' ให้ตรงกับชื่อไฟล์และ instance ของคุณ
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8002"]
