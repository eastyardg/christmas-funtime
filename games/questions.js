// The order of answers on the TV is A/B on top and C/D below.
// correct is zero-based (0 = A). Add arena: true for a movement question.
export const questions = [
  {
    prompt: 'In “The Twelve Days of Christmas”, which gift comes in fives?',
    choices: ['French hens', 'Gold rings', 'Calling birds', 'Turtle doves'],
    correct: 1,
  },
  {
    prompt: 'What does the Finnish word “lumi” mean?',
    choices: ['Fire', 'Frost', 'Snow', 'Moon'],
    correct: 2,
  },
  {
    arena: true,
    prompt: 'A sleigh heads east, turns left twice, then right. Which way is it facing?',
    choices: ['South', 'West', 'East', 'North'],
    correct: 3,
  },
  {
    prompt: 'Which gingerbread spice comes from tree bark?',
    choices: ['Cinnamon', 'Clove', 'Ginger', 'Cardamom'],
    correct: 0,
  },
  {
    arena: true,
    prompt: 'Which of these capitals is furthest north?',
    choices: ['Oslo', 'Reykjavík', 'Stockholm', 'Helsinki'],
    correct: 1,
  },
  {
    prompt: 'Where is the family flying to in the first Home Alone film?',
    choices: ['New York', 'London', 'Rome', 'Paris'],
    correct: 3,
  },
  {
    prompt: 'Which word reads the same backwards?',
    choices: ['Kayak', 'Sleigh', 'Glacier', 'Skiing'],
    correct: 0,
  },
  {
    arena: true,
    prompt: 'Ice cover doubles daily. The lake is fully frozen on day 8. When was it half frozen?',
    choices: ['Day 2', 'Day 4', 'Day 7', 'Day 6'],
    correct: 2,
  },
  {
    prompt: 'Which planet in our solar system is closest to the Sun?',
    choices: ['Venus', 'Mercury', 'Mars', 'Earth'],
    correct: 1,
  },
  {
    arena: true,
    prompt: 'If Christmas Eve is a Sunday, what day is New Year’s Day?',
    choices: ['Monday', 'Tuesday', 'Saturday', 'Sunday'],
    correct: 0,
  },
]
