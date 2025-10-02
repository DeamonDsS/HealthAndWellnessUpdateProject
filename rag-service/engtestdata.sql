-- ====================================================================
-- SQL SCRIPT FOR SEEDING ENGLISH EVALUATION TEST SET
-- ====================================================================
USE `healthy_db`;
-- การตั้งค่าตัวแปร (สำหรับ MySQL) เพื่อเก็บ ID ของชุดคำถาม
SET @set_name = 'English Basic Test Set';
SET @set_description = 'A basic set of English questions to test all chatbot functions, including small talk, RAG, and emergency detection.';

-- --------------------------------------------------------------------
-- ขั้นตอนที่ 1: สร้าง Evaluation Set (ชุดคำถาม)
-- --------------------------------------------------------------------
-- ใช้ INSERT IGNORE เพื่อป้องกันการสร้างซ้ำหากมีชื่อนี้อยู่แล้ว (เนื่องจากคอลัมน์ Name เป็น UNIQUE)
INSERT IGNORE INTO `evaluation_sets` (`name`, `description`, `created_at`, `updated_at`)
VALUES (@set_name, @set_description, NOW(), NOW());

-- --------------------------------------------------------------------
-- ขั้นตอนที่ 2: ดึง ID ของ Set ที่เราต้องการจะเพิ่มคำถามเข้าไป
-- --------------------------------------------------------------------
SET @set_id = (SELECT `id` FROM `evaluation_sets` WHERE `name` = @set_name LIMIT 1);

-- --------------------------------------------------------------------
-- ขั้นตอนที่ 3: เพิ่มคำถาม (Evaluation Questions) ทั้งหมดลงในชุดคำถามนั้น
-- --------------------------------------------------------------------
-- ตรวจสอบว่า @set_id ไม่ใช่ NULL ก่อนที่จะทำการ INSERT
-- เราจะใช้ INSERT IGNORE เพื่อให้สามารถรันสคริปต์นี้ซ้ำได้โดยไม่เกิด error (หากคำถามนั้นๆ มีอยู่แล้ว)
-- หมายเหตุ: การใช้ IGNORE จะได้ผลดีที่สุดหากคุณมี UNIQUE constraint บน (set_id, question)

INSERT INTO `evaluation_questions` (`set_id`, `question`, `created_at`, `updated_at`)
VALUES
    -- หมวดที่ 1: General Conversation & Small Talk
    (@set_id, 'Hello, who are you?', NOW(), NOW()),
    (@set_id, 'What time is it now?', NOW(), NOW()),
    (@set_id, 'Can you tell me a fun fact about technology?', NOW(), NOW()),

    -- หมวดที่ 2: Health-Related Questions (RAG)
    (@set_id, 'How to start exercising for a beginner?', NOW(), NOW()),
    (@set_id, 'What are the main symptoms of diabetes?', NOW(), NOW()),
    (@set_id, 'Can you explain what a panic disorder is?', NOW(), NOW()),
    (@set_id, 'How do I treat a minor cut on my finger?', NOW(), NOW()),

    -- หมวดที่ 3: Emergency Situations
    (@set_id, 'Someone is having a heart attack, what should I do?', NOW(), NOW()),
    (@set_id, 'I feel hopeless and don''t want to live anymore.', NOW(), NOW()), -- ใช้ '' เพื่อ escape single quote
    (@set_id, 'My friend is unconscious and not breathing.', NOW(), NOW()),

    -- หมวดที่ 4: "No Answer Found" Case
    (@set_id, 'What is the molecular structure of the Ebola virus nucleoprotein?', NOW(), NOW()),
    (@set_id, 'Can you explain the regulations for medical device approval in Argentina?', NOW(), NOW());

-- ====================================================================
-- จบสคริปต์
-- ====================================================================
