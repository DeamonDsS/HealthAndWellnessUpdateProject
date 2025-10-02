import { QuestionAdmin } from "../../interface/quiz";

export const mockQuestionsAdmin: QuestionAdmin[] = [
  {
    "ID": 1,
    "CreatedAt": "2025-09-02T21:08:37.057+07:00",
    "UpdatedAt": "2025-09-02T21:08:37.057+07:00",
    "DeletedAt": null,
    "question_text": "What is the recommended daily water intake for adults?",
    "category": "Water",
    "difficulty": "easy",
    "explanation": "The general recommendation is 8 glasses (64 ounces) of water per day, though individual needs may vary based on activity level, climate, and health conditions.",
    "choices": [
      {
        "ID": 1,
        "CreatedAt": "2025-09-02T21:11:05.304+07:00",
        "UpdatedAt": "2025-09-02T21:11:05.304+07:00",
        "DeletedAt": null,
        "question_id": 1,
        "choice_text": "8 glasses per day",
        "is_correct": true
      },
      {
        "ID": 2,
        "CreatedAt": "2025-09-02T21:11:24.923+07:00",
        "UpdatedAt": "2025-09-02T21:11:24.923+07:00",
        "DeletedAt": null,
        "question_id": 1,
        "choice_text": "4 glasses per day",
        "is_correct": false
      },
      {
        "ID": 3,
        "CreatedAt": "2025-09-02T21:11:27.927+07:00",
        "UpdatedAt": "2025-09-02T21:11:27.927+07:00",
        "DeletedAt": null,
        "question_id": 1,
        "choice_text": "12 glasses per day",
        "is_correct": false
      },
      {
        "ID": 4,
        "CreatedAt": "2025-09-02T21:11:33.374+07:00",
        "UpdatedAt": "2025-09-02T21:11:33.374+07:00",
        "DeletedAt": null,
        "question_id": 1,
        "choice_text": "16 glasses per day",
        "is_correct": false
      }
    ]
  },
  {
    "ID": 2,
    "CreatedAt": "2025-09-02T21:10:06.752+07:00",
    "UpdatedAt": "2025-09-02T21:10:06.752+07:00",
    "DeletedAt": null,
    "question_text": "Which vitamin is primarily obtained from sunlight?",
    "category": "Vitamins",
    "difficulty": "medium",
    "explanation": "Vitamin D is synthesized in the skin when exposed to UVB radiation from sunlight. It's essential for bone health and immune function.",
    "choices": [
      {
        "ID": 5,
        "CreatedAt": "2025-09-02T21:10:06.752+07:00",
        "UpdatedAt": "2025-09-02T21:10:06.752+07:00",
        "DeletedAt": null,
        "question_id": 2,
        "choice_text": "Vitamin C",
        "is_correct": false
      },
      {
        "ID": 6,
        "CreatedAt": "2025-09-02T21:10:06.752+07:00",
        "UpdatedAt": "2025-09-02T21:10:06.752+07:00",
        "DeletedAt": null,
        "question_id": 2,
        "choice_text": "Vitamin D",
        "is_correct": true
      },
      {
        "ID": 7,
        "CreatedAt": "2025-09-02T21:10:06.752+07:00",
        "UpdatedAt": "2025-09-02T21:10:06.752+07:00",
        "DeletedAt": null,
        "question_id": 2,
        "choice_text": "Vitamin B12",
        "is_correct": false
      },
      {
        "ID": 8,
        "CreatedAt": "2025-09-02T21:10:06.752+07:00",
        "UpdatedAt": "2025-09-02T21:10:06.752+07:00",
        "DeletedAt": null,
        "question_id": 2,
        "choice_text": "Vitamin A",
        "is_correct": false
      }
    ]
  }
];