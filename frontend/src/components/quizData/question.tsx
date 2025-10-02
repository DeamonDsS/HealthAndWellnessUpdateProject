import { Question } from "../../interface/quiz";

export const healthQuestions: Question[] = [
  {
    id: 1,
    question: "How many hours of sleep do adults typically need per night for optimal health?",
    options: ["5-6 hours", "7-9 hours", "10-12 hours", "4-5 hours"],
    correctAnswer: 1,
    difficulty: "Easy",
    explanation: "Most adults need 7-9 hours of sleep per night for optimal physical and mental health.",
    hint: "Think about the most commonly recommended sleep duration you've heard.",
    points: 10
  },
  {
    id: 2,
    question: "Which vitamin is primarily produced when skin is exposed to sunlight?",
    options: ["Vitamin A", "Vitamin C", "Vitamin D", "Vitamin E"],
    correctAnswer: 2,
    difficulty: "Easy",
    explanation: "Vitamin D is synthesized in the skin when exposed to UVB radiation from sunlight.",
    hint: "This vitamin is often called the 'sunshine vitamin'.",
    points: 10
  },
  {
    id: 3,
    question: "What is the recommended daily water intake for an average adult?",
    options: ["4-6 glasses", "8-10 glasses", "12-14 glasses", "2-4 glasses"],
    correctAnswer: 1,
    difficulty: "Easy",
    explanation: "The general recommendation is about 8 glasses (64 ounces) of water per day, though needs vary by individual.",
    hint: "Remember the common '8x8' rule.",
    points: 10
  },
  {
    id: 4,
    question: "Which of the following is NOT a macronutrient?",
    options: ["Carbohydrates", "Proteins", "Vitamins", "Fats"],
    correctAnswer: 2,
    difficulty: "Medium",
    explanation: "Vitamins are micronutrients. The three macronutrients are carbohydrates, proteins, and fats.",
    hint: "Macronutrients are needed in large amounts, while micronutrients are needed in smaller amounts.",
    points: 15
  },
  {
    id: 5,
    question: "What is the maximum recommended daily sodium intake for most adults?",
    options: ["1,500 mg", "2,300 mg", "3,500 mg", "4,000 mg"],
    correctAnswer: 1,
    difficulty: "Medium",
    explanation: "The American Heart Association recommends no more than 2,300mg of sodium per day, with an ideal limit of 1,500mg.",
    hint: "It's less than what most people consume daily.",
    points: 15
  },
  {
    id: 6,
    question: "Which type of exercise is most effective for improving cardiovascular health?",
    options: ["Weight lifting", "Stretching", "Aerobic exercise", "Balance training"],
    correctAnswer: 2,
    difficulty: "Medium",
    explanation: "Aerobic exercise strengthens the heart and improves circulation, making it most effective for cardiovascular health.",
    hint: "Think about activities that get your heart rate up consistently.",
    points: 15
  },
  {
    id: 7,
    question: "What is the glycemic index used to measure?",
    options: ["Protein quality", "Fat content", "Blood sugar response", "Vitamin density"],
    correctAnswer: 2,
    difficulty: "Hard",
    explanation: "The glycemic index measures how quickly foods containing carbohydrates raise blood glucose levels.",
    hint: "It's related to how foods affect blood sugar levels.",
    points: 20
  },
  {
    id: 8,
    question: "Which hormone is primarily responsible for regulating blood sugar levels?",
    options: ["Cortisol", "Insulin", "Adrenaline", "Thyroid hormone"],
    correctAnswer: 1,
    difficulty: "Hard",
    explanation: "Insulin, produced by the pancreas, is the primary hormone that regulates blood glucose levels.",
    hint: "This hormone is commonly associated with diabetes management.",
    points: 20
  },
  {
    id: 9,
    question: "What is the recommended frequency for moderate-intensity aerobic activity per week?",
    options: ["At least 75 minutes", "At least 150 minutes", "At least 300 minutes", "At least 450 minutes"],
    correctAnswer: 1,
    difficulty: "Medium",
    explanation: "The CDC recommends at least 150 minutes of moderate-intensity aerobic activity per week for adults.",
    hint: "Think about 2.5 hours spread throughout the week.",
    points: 15
  },
  {
    id: 10,
    question: "Which of these foods is highest in omega-3 fatty acids?",
    options: ["Chicken breast", "Salmon", "White rice", "Banana"],
    correctAnswer: 1,
    difficulty: "Easy",
    explanation: "Fatty fish like salmon are among the richest sources of omega-3 fatty acids.",
    hint: "Think about fish that swim in cold waters.",
    points: 10
  }
];