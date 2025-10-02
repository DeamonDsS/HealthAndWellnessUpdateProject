import { QuizQuestion } from "../../interface/quiz";

export const mockQuestionsQuiz: QuizQuestion[] = [
  {
    id: 1,
    question_text: "How many hours of sleep should adults get per night for optimal health?",
    category: "sleep",
    difficulty: "easy",
    explanation: "Most adults need 7-9 hours of sleep per night for optimal physical and mental health. Quality sleep helps with memory consolidation, immune function, and overall well-being.",
    choices: [
      { id: 1, question_id: 1, choice_text: "5-6 hours", is_correct: false },
      { id: 2, question_id: 1, choice_text: "7-9 hours", is_correct: true },
      { id: 3, question_id: 1, choice_text: "10-12 hours", is_correct: false },
      { id: 4, question_id: 1, choice_text: "4-5 hours", is_correct: false }
    ]
  },
  {
    id: 2,
    question_text: "Which vitamin is primarily produced when skin is exposed to sunlight?",
    category: "nutrition",
    difficulty: "medium",
    explanation: "Vitamin D is synthesized in the skin when exposed to UVB radiation from sunlight. It's essential for bone health, immune function, and calcium absorption.",
    choices: [
      { id: 5, question_id: 2, choice_text: "Vitamin A", is_correct: false },
      { id: 6, question_id: 2, choice_text: "Vitamin C", is_correct: false },
      { id: 7, question_id: 2, choice_text: "Vitamin D", is_correct: true },
      { id: 8, question_id: 2, choice_text: "Vitamin E", is_correct: false }
    ]
  },
  {
    id: 3,
    question_text: "What is the recommended minimum amount of moderate-intensity exercise per week?",
    category: "exercise",
    difficulty: "easy",
    explanation: "The WHO and CDC recommend at least 150 minutes of moderate-intensity aerobic activity per week, which can be broken down into 30 minutes, 5 days a week.",
    choices: [
      { id: 9, question_id: 3, choice_text: "75 minutes", is_correct: false },
      { id: 10, question_id: 3, choice_text: "150 minutes", is_correct: true },
      { id: 11, question_id: 3, choice_text: "300 minutes", is_correct: false },
      { id: 12, question_id: 3, choice_text: "60 minutes", is_correct: false }
    ]
  },
  {
    id: 4,
    question_text: "Which of these foods is highest in omega-3 fatty acids?",
    category: "nutrition",
    difficulty: "medium",
    explanation: "Salmon is one of the richest sources of omega-3 fatty acids, particularly EPA and DHA, which are beneficial for heart health, brain function, and reducing inflammation.",
    choices: [
      { id: 13, question_id: 4, choice_text: "Chicken breast", is_correct: false },
      { id: 14, question_id: 4, choice_text: "Salmon", is_correct: true },
      { id: 15, question_id: 4, choice_text: "White rice", is_correct: false },
      { id: 16, question_id: 4, choice_text: "Banana", is_correct: false }
    ]
  },
  {
    id: 5,
    question_text: "What is the normal resting heart rate range for healthy adults?",
    category: "cardiovascular",
    difficulty: "hard",
    explanation: "A normal resting heart rate for adults ranges from 60 to 100 beats per minute. Athletes and very fit individuals may have lower resting heart rates, sometimes below 60 bpm.",
    choices: [
      { id: 17, question_id: 5, choice_text: "40-60 bpm", is_correct: false },
      { id: 18, question_id: 5, choice_text: "60-100 bpm", is_correct: true },
      { id: 19, question_id: 5, choice_text: "100-120 bpm", is_correct: false },
      { id: 20, question_id: 5, choice_text: "120-140 bpm", is_correct: false }
    ]
  },
  {
    id: 6,
    question_text: "Which mineral is essential for strong bones and teeth?",
    category: "nutrition",
    difficulty: "easy",
    explanation: "Calcium is crucial for building and maintaining strong bones and teeth. It also plays important roles in muscle function, nerve signaling, and blood clotting.",
    choices: [
      { id: 21, question_id: 6, choice_text: "Iron", is_correct: false },
      { id: 22, question_id: 6, choice_text: "Calcium", is_correct: true },
      { id: 23, question_id: 6, choice_text: "Potassium", is_correct: false },
      { id: 24, question_id: 6, choice_text: "Magnesium", is_correct: false }
    ]
  },
  {
    id: 7,
    question_text: "What percentage of the human body is made up of water?",
    category: "general",
    difficulty: "medium",
    explanation: "The human body is approximately 60% water in adults. This percentage can vary based on age, gender, and body composition. Water is essential for virtually all bodily functions.",
    choices: [
      { id: 25, question_id: 7, choice_text: "45%", is_correct: false },
      { id: 26, question_id: 7, choice_text: "60%", is_correct: true },
      { id: 27, question_id: 7, choice_text: "75%", is_correct: false },
      { id: 28, question_id: 7, choice_text: "85%", is_correct: false }
    ]
  },
  {
    id: 8,
    question_text: "Which practice is most effective for reducing stress and anxiety?",
    category: "mental_health",
    difficulty: "hard",
    explanation: "Regular meditation practice has been extensively studied and shown to be highly effective for reducing stress, anxiety, and improving overall mental well-being through neuroplasticity changes in the brain.",
    choices: [
      { id: 29, question_id: 8, choice_text: "Watching TV", is_correct: false },
      { id: 30, question_id: 8, choice_text: "Regular meditation", is_correct: true },
      { id: 31, question_id: 8, choice_text: "Eating comfort food", is_correct: false },
      { id: 32, question_id: 8, choice_text: "Social media scrolling", is_correct: false }
    ]
  }
];