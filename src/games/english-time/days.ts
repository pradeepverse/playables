/**
 * The 4-week Spoken English plan, one entry per day. Every day has the same
 * five parts: hello song → warm-up → new words → main game → show time.
 *
 * All lines here are plain English (they are what she learns to say).
 * `node src/games/english-time/gen-phrases.mjs` copies them into
 * lessons.phrases.json so `npm run voices` records them.
 */

export const NAME = 'Nithu'

/** A picture choice: tap it, then say its sentence. */
export type Choice = { pic: string; say: string; right?: boolean }

export type Turn =
  /** Kili (the parrot buddy) says a line. `as` swaps Kili's face for a role, e.g. 👵 on the phone. */
  | { kili: string; pic?: string; mood?: 'sad' | 'surprised'; as?: string }
  /** She says this sentence (Kili models it first). */
  | { me: string; pic?: string }
  /** She picks an answer, then says it. */
  | { pick: Choice[] }

/** Where a hidden toy is, drawn around a box. */
export type Place = 'in' | 'on' | 'under' | 'near' | 'behind'

export type Round = {
  /** What Kili says to set the round up. */
  ask: string
  /** Big picture or clue shown with the question. */
  show?: string
  /** Show a toy in / on / under a box. */
  place?: Place
  choices: Choice[]
  /** What she says once she's found it. */
  answer: string
}

export type Step =
  | { kind: 'actions'; title: string; intro: string; items: { pic: string; call: string; me: string }[]; simon?: boolean; swap?: string }
  | { kind: 'choose'; title: string; intro: string; look?: 'bag' | 'spy' | 'freeze' | 'odd'; rounds: Round[] }
  | { kind: 'yesno'; title: string; intro: string; rounds: { pic: string; say: string; yes: boolean; answer: string }[] }
  | { kind: 'talk'; title: string; intro: string; look?: 'ball' | 'phone' | 'shop' | 'car' | 'mic' | 'story' | 'poster'; turns: Turn[] }
  | { kind: 'order'; title: string; intro: string; labels?: string[]; steps: { pic: string; say: string }[] }
  | { kind: 'roll'; title: string; intro: string; faces: { pic: string; say: string }[] }

export type Day = {
  n: number
  title: string
  icon: string
  words: { word: string; pic: string }[]
  /** The sentence pattern of the day, as model sentences. */
  sentence: string[]
  warm: Step
  main: Step[]
  /** Show time: she says these alone (picture cues). */
  show: { pic: string; say: string }[]
  /** Friday: a bigger show, recorded */
  big?: boolean
}

export type Week = { n: number; title: string; icon: string; goal: string }

export const WEEKS: Week[] = [
  { n: 1, title: 'Me and My Family', icon: '👨‍👩‍👧', goal: 'Introduce yourself and your family!' },
  { n: 2, title: 'Home, Food and Kitchen', icon: '🍳', goal: 'Tell a recipe: first, next, then, finally!' },
  { n: 3, title: 'Feelings, Actions and Play', icon: '🤸', goal: 'Tell what you did today, and how you feel!' },
  { n: 4, title: 'Out and About, Stories and Show Time', icon: '🎭', goal: 'Tell a story at the Big Show!' },
]

const yes = (pic: string, say: string): Choice => ({ pic, say, right: true })
const no = (pic: string, say: string): Choice => ({ pic, say })

export const DAYS: Day[] = [
  // ---------------- Week 1: Me and My Family ----------------
  {
    n: 1,
    title: 'My name is…',
    icon: '📛',
    words: [
      { word: 'name', pic: '📛' },
      { word: 'girl', pic: '👧' },
      { word: 'five', pic: '5️⃣' },
      { word: 'school', pic: '🏫' },
      { word: 'friend', pic: '🧑‍🤝‍🧑' },
    ],
    sentence: [`My name is ${NAME}.`, 'I am five years old.'],
    warm: {
      kind: 'actions',
      title: 'Simon Says',
      intro: 'Simon Says! Do it only when I say: Simon says!',
      simon: true,
      swap: 'Simon says jump!',
      items: [
        { pic: '👏', call: 'clap', me: 'I am clapping!' },
        { pic: '🦘', call: 'jump', me: 'I am jumping!' },
        { pic: '👃', call: 'touch your nose', me: 'I am touching my nose!' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Hot Potato Ball',
        intro: 'Hot Potato Ball! When the music stops, answer my question!',
        look: 'ball',
        turns: [
          { kili: 'Hello! My name is Kili. I am a parrot. Now your turn!' },
          { me: `Hello! My name is ${NAME}. I am five years old.`, pic: '👧' },
          { kili: 'Wow! Do you go to school?' },
          { me: 'Yes, I go to school.', pic: '🏫' },
          { kili: 'What do you like to play?' },
          { pick: [yes('♟️', 'I like to play chess.'), yes('🎹', 'I like to play piano.'), yes('⚽', 'I like to play ball.')] },
          { kili: 'Are you a boy or a girl?' },
          { me: 'I am a girl. I am a happy girl!', pic: '👧' },
          { kili: 'Who is your best friend?' },
          { me: 'My best friend is my school friend.', pic: '🧑‍🤝‍🧑' },
        ],
      },
    ],
    show: [
      { pic: '📛', say: `My name is ${NAME}.` },
      { pic: '5️⃣', say: 'I am five years old.' },
      { pic: '♟️', say: 'I like chess and piano.' },
    ],
  },
  {
    n: 2,
    title: 'This is my family',
    icon: '👨‍👩‍👧',
    words: [
      { word: 'mother', pic: '👩' },
      { word: 'father', pic: '👨' },
      { word: 'sister', pic: '👧' },
      { word: 'brother', pic: '👦' },
      { word: 'grandma', pic: '👵' },
      { word: 'grandpa', pic: '👴' },
    ],
    sentence: ['This is my father.', 'He is tall.'],
    warm: {
      kind: 'choose',
      title: 'Mirror Me',
      intro: 'Mirror Me! Copy my face!',
      rounds: [
        { ask: 'Look at my face! Find the same face.', show: '😀', choices: [yes('😀', 'I am happy.'), no('😢', ''), no('😴', '')], answer: 'I am happy.' },
        { ask: 'Now this face!', show: '😢', choices: [no('😀', ''), yes('😢', 'I am sad.'), no('😴', '')], answer: 'I am sad.' },
        { ask: 'And this face!', show: '😴', choices: [no('😢', ''), no('😀', ''), yes('😴', 'I am sleepy.')], answer: 'I am sleepy.' },
      ],
    },
    main: [
      {
        kind: 'choose',
        title: 'Family Picture Talk',
        intro: 'Let us look at the family photos!',
        rounds: [
          { ask: 'Who is this?', show: '👨', choices: [yes('👨', ''), no('👵', ''), no('👦', '')], answer: 'This is my father. He is tall.' },
          { ask: 'Who is this?', show: '👩', choices: [no('👴', ''), yes('👩', ''), no('👧', '')], answer: 'This is my mother. She is kind.' },
          { ask: 'Who is this?', show: '👵', choices: [no('👨', ''), no('👦', ''), yes('👵', '')], answer: 'This is my grandma. She is sweet.' },
          { ask: 'Who is this?', show: '👴', choices: [yes('👴', ''), no('👩', ''), no('👧', '')], answer: 'This is my grandpa. He is funny.' },
        ],
      },
    ],
    show: [
      { pic: '👩', say: 'This is my mother.' },
      { pic: '👨', say: 'This is my father.' },
      { pic: '👵', say: 'This is my grandma.' },
    ],
  },
  {
    n: 3,
    title: 'My body',
    icon: '🙆',
    words: [
      { word: 'head', pic: '🙆' },
      { word: 'hands', pic: '🙌' },
      { word: 'legs', pic: '🦵' },
      { word: 'eyes', pic: '👀' },
      { word: 'ears', pic: '👂' },
    ],
    sentence: ['I have two eyes.', 'I can see with my eyes.'],
    warm: {
      kind: 'actions',
      title: 'Head, Shoulders, Knees and Toes',
      intro: 'Head, shoulders, knees and toes! Tap them fast!',
      items: [
        { pic: '🙆', call: 'Head!', me: 'Head!' },
        { pic: '🤷', call: 'Shoulders!', me: 'Shoulders!' },
        { pic: '🦵', call: 'Knees!', me: 'Knees!' },
        { pic: '🦶', call: 'Toes!', me: 'Toes!' },
      ],
    },
    main: [
      {
        kind: 'actions',
        title: 'Simon Says',
        intro: 'Simon Says, with your body!',
        simon: true,
        swap: 'Simon says touch your head!',
        items: [
          { pic: '🙆', call: 'touch your head', me: 'I am touching my head.' },
          { pic: '👂', call: 'touch your ears', me: 'I am touching my ears.' },
          { pic: '🙌', call: 'hands up', me: 'My hands are up!' },
        ],
      },
      {
        kind: 'talk',
        title: 'What can you do?',
        intro: 'What can you do with your body?',
        turns: [
          { kili: 'What can you do with your eyes?' },
          { me: 'I can see with my eyes.', pic: '👀' },
          { kili: 'What can you do with your hands?' },
          { pick: [yes('🎹', 'I can play piano with my hands!'), yes('👏', 'I can clap with my hands!')] },
          { kili: 'What can you do with your legs?' },
          { pick: [yes('🏃', 'I can run with my legs!'), yes('🦘', 'I can jump with my legs!')] },
          { kili: 'What can you do with your ears?' },
          { me: 'I can hear with my ears.', pic: '👂' },
        ],
      },
    ],
    show: [
      { pic: '👀', say: 'I can see with my eyes.' },
      { pic: '👏', say: 'I can clap with my hands.' },
      { pic: '🏃', say: 'I can run with my legs.' },
    ],
  },
  {
    n: 4,
    title: "I like, I don't like",
    icon: '👍',
    words: [
      { word: 'like', pic: '👍' },
      { word: 'love', pic: '❤️' },
      { word: "don't like", pic: '👎' },
      { word: 'favourite', pic: '⭐' },
      { word: 'colour', pic: '🎨' },
    ],
    sentence: ['I like dosa.', "I don't like bitter gourd."],
    warm: {
      kind: 'yesno',
      title: 'Yes or No?',
      intro: 'Yes or no? Run to the Yes wall or the No wall!',
      rounds: [
        { pic: '🍦', say: 'Ice cream is cold.', yes: true, answer: 'Yes! Ice cream is cold.' },
        { pic: '🍋', say: 'A lemon is sweet.', yes: false, answer: 'No! A lemon is sour.' },
        { pic: '🐘', say: 'An elephant is small.', yes: false, answer: 'No! An elephant is big.' },
        { pic: '🍫', say: 'Chocolate is yummy.', yes: true, answer: 'Yes! Chocolate is yummy.' },
      ],
    },
    main: [
      {
        kind: 'choose',
        title: 'Odd One Out',
        intro: 'Odd One Out! Find the one that does not belong.',
        look: 'odd',
        rounds: [
          { ask: 'Which one is not a fruit?', choices: [no('🍌', ''), no('🍎', ''), yes('🚗', ''), no('🥭', '')], answer: 'Banana is a fruit. Car is not.' },
          { ask: 'Which one is not a toy?', choices: [no('🧸', ''), yes('🥕', ''), no('⚽', ''), no('🪀', '')], answer: 'Carrot is not a toy.' },
          { ask: 'Which one is not an animal?', choices: [no('🐶', ''), no('🐱', ''), no('🐮', ''), yes('🍕', '')], answer: 'Pizza is not an animal.' },
        ],
      },
      {
        kind: 'talk',
        title: 'Like or not?',
        intro: 'Tell me what you like!',
        turns: [
          { kili: 'Do you like dosa?', pic: '🫓' },
          { pick: [yes('👍', 'Yes, I like dosa.'), yes('👎', "No, I don't like dosa.")] },
          { kili: 'Do you like bitter gourd?', pic: '🥒' },
          { pick: [yes('👎', "No, I don't like bitter gourd!"), yes('👍', 'Yes, I like bitter gourd.')] },
          { kili: 'What is your favourite colour?', pic: '🎨' },
          {
            pick: [
              yes('🩷', 'My favourite colour is pink.'),
              yes('💙', 'My favourite colour is blue.'),
              yes('💜', 'My favourite colour is purple.'),
              yes('💛', 'My favourite colour is yellow.'),
            ],
          },
        ],
      },
    ],
    show: [
      { pic: '🫓', say: 'I like dosa.' },
      { pic: '♟️', say: 'I like chess.' },
      { pic: '🥒', say: "I don't like bitter gourd." },
    ],
  },
  {
    n: 5,
    title: 'All About Me show',
    icon: '🌟',
    big: true,
    words: [
      { word: 'photo', pic: '📷' },
      { word: 'toy', pic: '🧸' },
      { word: 'fruit', pic: '🍎' },
      { word: 'crayon', pic: '🖍️' },
      { word: 'poster', pic: '🖼️' },
    ],
    sentence: ['Hello everyone!', 'This is my family.'],
    warm: {
      kind: 'choose',
      title: 'Magic Bag',
      intro: 'Magic Bag! Feel it, and guess what it is!',
      look: 'bag',
      rounds: [
        { ask: 'What is in the bag?', show: '🧸', choices: [yes('🧸', ''), no('🍎', ''), no('📷', '')], answer: 'I think it is a teddy.' },
        { ask: 'What is in the bag now?', show: '🍌', choices: [no('🖍️', ''), yes('🍌', ''), no('🧸', '')], answer: 'I think it is a banana.' },
        { ask: 'And now?', show: '🖍️', choices: [no('📷', ''), no('🍌', ''), yes('🖍️', '')], answer: 'I think it is a crayon.' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'My "Me" poster',
        intro: 'Let us make a poster all about you!',
        look: 'poster',
        turns: [
          { kili: 'Who is on your poster?' },
          { me: 'This is me! This is my family.', pic: '👨‍👩‍👧' },
          { kili: 'What do you like?' },
          { pick: [yes('♟️', 'I like chess.'), yes('🎹', 'I like piano.'), yes('🎨', 'I like drawing.')] },
          { kili: 'What is your favourite colour?' },
          { pick: [yes('🩷', 'My favourite colour is pink.'), yes('💙', 'My favourite colour is blue.'), yes('💜', 'My favourite colour is purple.')] },
          { kili: 'What a beautiful poster!' },
        ],
      },
      {
        kind: 'talk',
        title: 'Telephone Talk',
        intro: 'Ring ring! Grandma is calling!',
        look: 'phone',
        turns: [
          { kili: 'Hello! Who is this?', as: '👵' },
          { me: `Hello Grandma! This is ${NAME}.`, pic: '📞' },
          { kili: 'How are you, my dear?', as: '👵' },
          { me: 'I am fine, thank you. How are you?', pic: '😊' },
          { kili: 'I am happy! I love you!', as: '👵' },
          { me: 'I love you too, Grandma! Bye-bye!', pic: '❤️' },
        ],
      },
    ],
    show: [
      { pic: '👋', say: `Hello everyone! My name is ${NAME}.` },
      { pic: '👨‍👩‍👧', say: 'I am five years old. This is my family.' },
      { pic: '♟️', say: 'I like chess and piano.' },
      { pic: '🩷', say: 'My favourite colour is pink. Thank you!' },
    ],
  },

  // ---------------- Week 2: Home, Food and Kitchen ----------------
  {
    n: 6,
    title: 'Rooms in my house',
    icon: '🏠',
    words: [
      { word: 'kitchen', pic: '🍳' },
      { word: 'bedroom', pic: '🛏️' },
      { word: 'hall', pic: '🛋️' },
      { word: 'bathroom', pic: '🛁' },
      { word: 'balcony', pic: '🌇' },
    ],
    sentence: ['This is the kitchen.', 'We cook in the kitchen.'],
    warm: {
      kind: 'choose',
      title: 'Freeze Dance',
      intro: 'Freeze Dance! Dance, dance, dance… and freeze!',
      look: 'freeze',
      rounds: [
        { ask: 'Freeze! Which room are you in?', show: '🛏️', choices: [yes('🛏️', ''), no('🍳', ''), no('🛁', '')], answer: 'I am in the bedroom!' },
        { ask: 'Freeze! Which room now?', show: '🍳', choices: [no('🛋️', ''), yes('🍳', ''), no('🛏️', '')], answer: 'I am in the kitchen!' },
        { ask: 'Freeze! And now?', show: '🛁', choices: [no('🍳', ''), no('🛋️', ''), yes('🛁', '')], answer: 'I am in the bathroom!' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'House Tour',
        intro: 'You are the tour guide! Show me your house.',
        look: 'mic',
        turns: [
          { kili: 'Excuse me, guide! What is this room?', pic: '🍳' },
          { me: 'This is the kitchen. We cook in the kitchen.', pic: '🍳' },
          { kili: 'And where do we sleep?', pic: '😴' },
          { me: 'We sleep in the bedroom. Come, I will show you!', pic: '🛏️' },
          { kili: 'Where do we take a bath?', pic: '🫧' },
          { me: 'We take a bath in the bathroom.', pic: '🛁' },
          { kili: 'Wow! Thank you, guide!' },
        ],
      },
    ],
    show: [
      { pic: '🍳', say: 'This is the kitchen. We cook here.' },
      { pic: '🛏️', say: 'This is the bedroom. We sleep here.' },
      { pic: '🛋️', say: 'This is the hall. We sit here.' },
    ],
  },
  {
    n: 7,
    title: 'Where is it?',
    icon: '📦',
    words: [
      { word: 'in', pic: '📥' },
      { word: 'on', pic: '⬆️' },
      { word: 'under', pic: '⬇️' },
      { word: 'near', pic: '↔️' },
      { word: 'behind', pic: '🫣' },
    ],
    sentence: ['The ball is under the table.'],
    warm: {
      kind: 'choose',
      title: 'In, on, under',
      intro: 'Where is the king? Look at the box!',
      rounds: [
        { ask: 'Where is the king?', place: 'in', choices: [yes('📥', 'in'), no('⬆️', 'on'), no('⬇️', 'under')], answer: 'The king is in the box.' },
        { ask: 'Where is the king now?', place: 'on', choices: [no('📥', 'in'), yes('⬆️', 'on'), no('⬇️', 'under')], answer: 'The king is on the box.' },
        { ask: 'And now?', place: 'under', choices: [no('📥', 'in'), no('⬆️', 'on'), yes('⬇️', 'under')], answer: 'The king is under the box.' },
        { ask: 'Where is he hiding?', place: 'behind', choices: [yes('🫣', 'behind'), no('↔️', 'near'), no('⬆️', 'on')], answer: 'The king is behind the box.' },
      ],
    },
    main: [
      {
        kind: 'choose',
        title: 'Treasure Hunt',
        intro: 'Treasure Hunt! I hid your chess king. Listen to my clue!',
        rounds: [
          { ask: 'It is not on the table. It is under something soft.', choices: [no('🪑', ''), yes('🛏️', ''), no('📦', '')], answer: 'Is it under the pillow?' },
          { ask: 'Now it is in something you wear on your feet!', choices: [yes('👟', ''), no('🧺', ''), no('🪴', '')], answer: 'Is it in the shoe?' },
          { ask: 'Now it is behind something green that grows!', choices: [no('👟', ''), yes('🪴', ''), no('🪑', '')], answer: 'Is it behind the plant?' },
        ],
      },
    ],
    show: [
      { pic: '🛏️', say: 'The king is under the pillow.' },
      { pic: '📦', say: 'The ball is in the box.' },
    ],
  },
  {
    n: 8,
    title: 'Fruits and vegetables',
    icon: '🥭',
    words: [
      { word: 'banana', pic: '🍌' },
      { word: 'mango', pic: '🥭' },
      { word: 'carrot', pic: '🥕' },
      { word: 'tomato', pic: '🍅' },
      { word: 'onion', pic: '🧅' },
    ],
    sentence: ['It is yellow.', 'It is sweet.'],
    warm: {
      kind: 'choose',
      title: 'Magic Bag',
      intro: 'Magic Bag with fruits and vegetables!',
      look: 'bag',
      rounds: [
        { ask: 'What is in the bag?', show: '🥕', choices: [yes('🥕', ''), no('🍌', ''), no('🧅', '')], answer: 'I think it is a carrot.' },
        { ask: 'What is in the bag now?', show: '🍅', choices: [no('🥭', ''), yes('🍅', ''), no('🥕', '')], answer: 'I think it is a tomato.' },
        { ask: 'And now?', show: '🥭', choices: [no('🧅', ''), no('🍅', ''), yes('🥭', '')], answer: 'I think it is a mango.' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Toy Shop',
        intro: 'You are the shopkeeper! I am coming to buy vegetables.',
        look: 'shop',
        turns: [
          { me: 'Good morning! What do you want?', pic: '🏪' },
          { kili: 'Good morning! Can I have two tomatoes, please?', pic: '🍅' },
          { me: 'Here you are. Ten rupees, please.', pic: '🪙' },
          { kili: 'Here you go. Thank you!' },
          { me: 'Thank you. Come again!', pic: '👋' },
          { kili: 'Can I have one mango, please?', pic: '🥭' },
          { me: 'Here you are. Five rupees, please.', pic: '🪙' },
        ],
      },
    ],
    show: [
      { pic: '🥭', say: 'This is a mango.' },
      { pic: '💛', say: 'It is yellow.' },
      { pic: '😋', say: 'It is sweet.' },
    ],
  },
  {
    n: 9,
    title: 'Kitchen actions',
    icon: '🥣',
    words: [
      { word: 'wash', pic: '🚰' },
      { word: 'cut', pic: '🔪' },
      { word: 'mix', pic: '🥣' },
      { word: 'pour', pic: '🫗' },
      { word: 'stir', pic: '🥄' },
    ],
    sentence: ['I am washing the apple.'],
    warm: {
      kind: 'actions',
      title: 'Mirror Me',
      intro: 'Mirror Me in the kitchen! Do what I do.',
      items: [
        { pic: '🚰', call: 'Wash, wash, wash!', me: 'I am washing!' },
        { pic: '🥣', call: 'Mix, mix, mix!', me: 'I am mixing!' },
        { pic: '🫗', call: 'Pour, pour, pour!', me: 'I am pouring!' },
        { pic: '🥄', call: 'Stir, stir, stir!', me: 'I am stirring!' },
      ],
    },
    main: [
      {
        kind: 'order',
        title: 'Fruit Salad',
        intro: 'Let us make a fruit salad! What do we do first?',
        steps: [
          { pic: '🚰', say: 'I am washing the apple.' },
          { pic: '🔪', say: 'Amma is cutting the apple.' },
          { pic: '🥣', say: 'I am mixing the fruits.' },
          { pic: '😋', say: 'I am eating the fruit salad. Yummy!' },
        ],
      },
    ],
    show: [
      { pic: '🚰', say: 'I am washing the apple.' },
      { pic: '🥣', say: 'I am mixing the fruits.' },
      { pic: '😋', say: 'I am eating. Yummy!' },
    ],
  },
  {
    n: 10,
    title: "Nithu's Cooking Show",
    icon: '👩‍🍳',
    big: true,
    words: [
      { word: 'first', pic: '1️⃣' },
      { word: 'next', pic: '2️⃣' },
      { word: 'then', pic: '3️⃣' },
      { word: 'finally', pic: '🏁' },
      { word: 'bowl', pic: '🥣' },
    ],
    sentence: ['First, I wash the fruits.', 'Finally, I eat it!'],
    warm: {
      kind: 'choose',
      title: 'I Spy',
      intro: 'I Spy in the kitchen!',
      look: 'spy',
      rounds: [
        { ask: 'I spy with my little eye, something yellow!', choices: [yes('🍌', ''), no('🍎', ''), no('🥛', ''), no('🥕', '')], answer: 'Is it the banana?' },
        { ask: 'I spy with my little eye, something red!', choices: [no('🍌', ''), yes('🍎', ''), no('🥛', ''), no('🥒', '')], answer: 'Is it the apple?' },
        { ask: 'I spy with my little eye, something white!', choices: [no('🥕', ''), no('🍎', ''), yes('🥛', ''), no('🍌', '')], answer: 'Is it the milk?' },
      ],
    },
    main: [
      {
        kind: 'order',
        title: 'First, next, then, finally',
        intro: 'Put the fruit salad steps in order!',
        labels: ['First', 'Next', 'Then', 'Finally'],
        steps: [
          { pic: '🚰', say: 'First, I wash the fruits.' },
          { pic: '🔪', say: 'Next, Amma cuts them.' },
          { pic: '🥣', say: 'Then, I mix them in a bowl.' },
          { pic: '😋', say: 'Finally, I eat it! Yummy!' },
        ],
      },
      {
        kind: 'talk',
        title: 'At the market',
        intro: 'We are at the market!',
        look: 'shop',
        turns: [
          { kili: 'Hello! What do you want?', as: '🧑‍🌾' },
          { me: 'How much is this?', pic: '🍎' },
          { kili: 'Twenty rupees.', as: '🧑‍🌾' },
          { me: 'Thank you!', pic: '🪙' },
        ],
      },
    ],
    show: [
      { pic: '👋', say: `Hello friends! Welcome to ${NAME}'s Kitchen.` },
      { pic: '🥗', say: 'Today I am making fruit salad.' },
      { pic: '🚰', say: 'First, I wash the fruits. Next, Amma cuts them.' },
      { pic: '😋', say: 'Then, I mix them. Finally, I eat it! Bye-bye!' },
    ],
  },

  // ---------------- Week 3: Feelings, Actions and Play ----------------
  {
    n: 11,
    title: 'How do you feel?',
    icon: '😀',
    words: [
      { word: 'happy', pic: '😀' },
      { word: 'sad', pic: '😢' },
      { word: 'angry', pic: '😠' },
      { word: 'tired', pic: '😫' },
      { word: 'excited', pic: '🤩' },
      { word: 'scared', pic: '😨' },
    ],
    sentence: ['I feel happy because I am playing.'],
    warm: {
      kind: 'choose',
      title: 'Mirror Me',
      intro: 'Mirror Me! Make each feeling face.',
      rounds: [
        { ask: 'Find this face!', show: '😠', choices: [yes('😠', ''), no('😀', ''), no('😨', '')], answer: 'I feel angry!' },
        { ask: 'Find this face!', show: '🤩', choices: [no('😢', ''), yes('🤩', ''), no('😫', '')], answer: 'I feel excited!' },
        { ask: 'Find this face!', show: '😨', choices: [no('😀', ''), no('😠', ''), yes('😨', '')], answer: 'I feel scared!' },
        { ask: 'Find this face!', show: '😫', choices: [yes('😫', ''), no('🤩', ''), no('😢', '')], answer: 'I feel tired.' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Puppet Chat',
        intro: 'Oh! Kili looks sad. Can you help?',
        turns: [
          { kili: 'Boo-hoo, I feel sad.', mood: 'sad' },
          { me: 'Why are you sad?', pic: '🤔' },
          { kili: 'I lost my ball.', mood: 'sad' },
          { me: 'Don’t worry! Here is my ball. Are you happy now?', pic: '⚽' },
          { kili: 'Yes! I feel happy because you are kind!' },
          { kili: 'Oh! Now I feel scared.', mood: 'surprised' },
          { me: 'Why are you scared?', pic: '🤔' },
          { kili: 'It is dark!', mood: 'surprised', pic: '🌑' },
          { me: 'Don’t worry! I will turn on the light.', pic: '💡' },
          { kili: 'Thank you! Now I feel happy.' },
        ],
      },
    ],
    show: [
      { pic: '😀', say: 'Today I feel happy because I am playing.' },
      { pic: '🤩', say: 'I feel excited because it is show time!' },
    ],
  },
  {
    n: 12,
    title: 'Action words',
    icon: '🏃',
    words: [
      { word: 'run', pic: '🏃' },
      { word: 'jump', pic: '🦘' },
      { word: 'swim', pic: '🏊' },
      { word: 'dance', pic: '💃' },
      { word: 'sing', pic: '🎤' },
      { word: 'climb', pic: '🧗' },
    ],
    sentence: ['I can jump.', "I can't fly yet!"],
    warm: {
      kind: 'actions',
      title: 'Freeze Dance',
      intro: 'Freeze Dance with action words!',
      items: [
        { pic: '🏃', call: 'Run!', me: 'I am running!' },
        { pic: '🦘', call: 'Jump!', me: 'I am jumping!' },
        { pic: '🏊', call: 'Swim!', me: 'I am swimming!' },
        { pic: '💃', call: 'Dance!', me: 'I am dancing!' },
      ],
    },
    main: [
      {
        kind: 'yesno',
        title: 'Yes/No Run',
        intro: 'Yes or no? Can it do it?',
        rounds: [
          { pic: '🐟', say: 'A fish can climb.', yes: false, answer: 'No! A fish can swim.' },
          { pic: '🐦', say: 'A bird can fly.', yes: true, answer: 'Yes, a bird can fly.' },
          { pic: '🐒', say: 'A monkey can climb.', yes: true, answer: 'Yes, a monkey can climb.' },
          { pic: '🐄', say: 'A cow can sing.', yes: false, answer: 'No! A cow says moo.' },
        ],
      },
      {
        kind: 'talk',
        title: 'Can you?',
        intro: 'Now tell me what you can do!',
        turns: [
          { kili: 'Can a bird fly?', pic: '🐦' },
          { me: 'Yes, a bird can fly.', pic: '🐦' },
          { kili: 'Can you fly?' },
          { me: "No, I can't fly! But I can jump high.", pic: '🦘' },
          { kili: 'Can you swim?', pic: '🏊' },
          { pick: [yes('🏊', 'Yes, I can swim!'), yes('🙅', "I can't swim yet!")] },
        ],
      },
    ],
    show: [
      { pic: '🦘', say: 'I can jump.' },
      { pic: '💃', say: 'I can dance.' },
      { pic: '🏊', say: "I can't swim yet!" },
    ],
  },
  {
    n: 13,
    title: 'Chess Talk',
    icon: '♟️',
    words: [
      { word: 'king', pic: '♚' },
      { word: 'queen', pic: '♛' },
      { word: 'knight', pic: '♞' },
      { word: 'move', pic: '➡️' },
      { word: 'win', pic: '🏆' },
    ],
    sentence: ['I am the king.', 'It is my turn.'],
    warm: {
      kind: 'actions',
      title: 'Simon Says, chess moves',
      intro: 'Simon Says, with chess moves!',
      simon: true,
      swap: 'Simon says jump like a knight!',
      items: [
        { pic: '♜', call: 'move like a rook, straight', me: 'I move straight like a rook!' },
        { pic: '♝', call: 'move like a bishop, sideways', me: 'I move sideways like a bishop!' },
        { pic: '♞', call: 'jump like a knight', me: 'I jump like a knight!' },
      ],
    },
    main: [
      {
        kind: 'choose',
        title: 'Who am I?',
        intro: 'Guess the chess piece!',
        rounds: [
          { ask: 'I wear a crown. I move one step. Who am I?', choices: [yes('♚', ''), no('♞', ''), no('♜', '')], answer: 'You are the king!' },
          { ask: 'I look like a horse. I jump. Who am I?', choices: [no('♚', ''), yes('♞', ''), no('♝', '')], answer: 'You are the knight!' },
          { ask: 'I am very strong. I move everywhere. Who am I?', choices: [no('♜', ''), no('♞', ''), yes('♛', '')], answer: 'You are the queen!' },
        ],
      },
      {
        kind: 'talk',
        title: 'Chess Talk',
        intro: 'Let us play chess and talk!',
        turns: [
          { me: 'It is my turn. I am moving my knight.', pic: '♞' },
          { kili: 'Oh no! My bishop is in danger!', mood: 'surprised', pic: '♝' },
          { me: 'Check! Your king must move.', pic: '♚' },
          { kili: 'Good game! Who won?' },
          { me: "I won! Let's play again!", pic: '🏆' },
        ],
      },
    ],
    show: [
      { pic: '♞', say: 'This is the knight.' },
      { pic: '🐴', say: 'The knight jumps like the letter L.' },
      { pic: '❤️', say: 'It is my favourite piece!' },
    ],
  },
  {
    n: 14,
    title: 'Yesterday',
    icon: '📅',
    words: [
      { word: 'played', pic: '⚽' },
      { word: 'went', pic: '🚶' },
      { word: 'ate', pic: '🍚' },
      { word: 'saw', pic: '👀' },
      { word: 'slept', pic: '😴' },
    ],
    sentence: ['Yesterday I played with my friends.'],
    warm: {
      kind: 'talk',
      title: 'Hot Potato Ball',
      intro: 'Hot Potato Ball! When the music stops, answer!',
      look: 'ball',
      turns: [
        { kili: 'What did you eat today?' },
        { pick: [yes('🍚', 'I ate lemon rice.'), yes('🫓', 'I ate dosa.'), yes('🍙', 'I ate idli.')] },
        { kili: 'What did you play today?' },
        { pick: [yes('♟️', 'I played chess.'), yes('⚽', 'I played ball.'), yes('🎹', 'I played the piano.')] },
      ],
    },
    main: [
      {
        kind: 'roll',
        title: 'Story Cubes',
        intro: 'Story Cubes! Roll the cube and say what you did.',
        faces: [
          { pic: '🏫', say: 'Yesterday I went to school.' },
          { pic: '⚽', say: 'I played with my friends.' },
          { pic: '🍚', say: 'I ate lemon rice.' },
          { pic: '🐒', say: 'I saw a monkey on the wall!' },
          { pic: '😴', say: 'I slept early.' },
          { pic: '🎹', say: 'I played the piano.' },
        ],
      },
    ],
    show: [
      { pic: '🏫', say: 'Yesterday I went to school.' },
      { pic: '⚽', say: 'I played with my friends.' },
      { pic: '🍚', say: 'I ate lemon rice.' },
    ],
  },
  {
    n: 15,
    title: 'My Day show',
    icon: '🌞',
    big: true,
    words: [
      { word: 'morning', pic: '🌅' },
      { word: 'school', pic: '🏫' },
      { word: 'evening', pic: '🌇' },
      { word: 'night', pic: '🌙' },
      { word: 'today', pic: '📅' },
    ],
    sentence: ['Today I went to school.', 'Now I feel happy.'],
    warm: {
      kind: 'choose',
      title: 'Picture Talk',
      intro: 'Picture Talk! Look and tell me.',
      rounds: [
        { ask: 'How does he feel?', show: '😢', choices: [no('😀', ''), yes('😢', ''), no('😠', '')], answer: 'He feels sad.' },
        { ask: 'What is she doing?', show: '🏊‍♀️', choices: [yes('🏊', ''), no('🏃', ''), no('💃', '')], answer: 'She is swimming.' },
        { ask: 'How does she feel?', show: '🤩', choices: [no('😫', ''), no('😨', ''), yes('🤩', '')], answer: 'She feels excited!' },
      ],
    },
    main: [
      {
        kind: 'order',
        title: 'My Day',
        intro: 'Put your day in order: morning, school, evening, night!',
        steps: [
          { pic: '🌅', say: 'In the morning, I woke up.' },
          { pic: '🏫', say: 'Then I went to school.' },
          { pic: '🎹', say: 'In the evening, I practised piano.' },
          { pic: '🌙', say: 'At night, I slept.' },
        ],
      },
    ],
    show: [
      { pic: '👋', say: 'Good evening everyone!' },
      { pic: '🏫', say: 'Today I went to school. I played with my friend.' },
      { pic: '🎹', say: 'In the evening, I practised piano.' },
      { pic: '😊', say: 'Now I feel happy and tired. Thank you!' },
    ],
  },

  // ---------------- Week 4: Out and About, Stories and Show Time ----------------
  {
    n: 16,
    title: 'Animals',
    icon: '🐘',
    words: [
      { word: 'lion', pic: '🦁' },
      { word: 'elephant', pic: '🐘' },
      { word: 'cow', pic: '🐄' },
      { word: 'parrot', pic: '🦜' },
      { word: 'monkey', pic: '🐒' },
    ],
    sentence: ['The elephant is big.', 'It lives in the forest.'],
    warm: {
      kind: 'actions',
      title: 'Animal Walk',
      intro: 'Animal Walk! Move like the animal I call.',
      items: [
        { pic: '🐘', call: 'Walk like an elephant!', me: 'I am an elephant!' },
        { pic: '🦁', call: 'Roar like a lion!', me: 'I am a lion! Roar!' },
        { pic: '🐒', call: 'Jump like a monkey!', me: 'I am a monkey!' },
        { pic: '🦜', call: 'Fly like a parrot!', me: 'I am a parrot!' },
      ],
    },
    main: [
      {
        kind: 'choose',
        title: 'Guess Who',
        intro: 'Guess Who! Listen to my three clues.',
        rounds: [
          { ask: 'It is big. It is grey. It has a long trunk.', choices: [no('🦁', ''), yes('🐘', ''), no('🐄', '')], answer: 'Is it an elephant?' },
          { ask: 'It is green. It can fly. It can talk!', choices: [yes('🦜', ''), no('🐒', ''), no('🦁', '')], answer: 'Is it a parrot?' },
          { ask: 'It is white. It gives milk. It says moo.', choices: [no('🐘', ''), no('🦜', ''), yes('🐄', '')], answer: 'Is it a cow?' },
          { ask: 'It has a long tail. It loves bananas. It climbs trees.', choices: [no('🐄', ''), yes('🐒', ''), no('🐘', '')], answer: 'Is it a monkey?' },
        ],
      },
    ],
    show: [
      { pic: '🐘', say: 'My favourite animal is the elephant.' },
      { pic: '🩶', say: 'It is big and grey.' },
      { pic: '🌳', say: 'It has a long trunk. It lives in the forest.' },
    ],
  },
  {
    n: 17,
    title: 'Places around us',
    icon: '🛝',
    words: [
      { word: 'park', pic: '🛝' },
      { word: 'shop', pic: '🏪' },
      { word: 'hospital', pic: '🏥' },
      { word: 'temple', pic: '🛕' },
      { word: 'bus stop', pic: '🚏' },
    ],
    sentence: ['I go to the park to play.'],
    warm: {
      kind: 'choose',
      title: 'I Spy on the street',
      intro: 'I Spy on our street!',
      look: 'spy',
      rounds: [
        { ask: 'I spy a place where we buy things.', choices: [no('🛝', ''), yes('🏪', ''), no('🏥', ''), no('🛕', '')], answer: 'Is it the shop?' },
        { ask: 'I spy a place where we go when we are sick.', choices: [no('🏪', ''), no('🚏', ''), yes('🏥', ''), no('🛝', '')], answer: 'Is it the hospital?' },
        { ask: 'I spy a place where we wait for the bus.', choices: [yes('🚏', ''), no('🛕', ''), no('🏪', ''), no('🏥', '')], answer: 'Is it the bus stop?' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Car Trip',
        intro: 'Get in the car! Beep beep!',
        look: 'car',
        turns: [
          { kili: 'Where are we going?' },
          {
            pick: [
              yes('🛝', 'We are going to the park. I go to the park to play on the swing.'),
              yes('🏪', 'We are going to the shop. I go to the shop to buy fruits.'),
              yes('🛕', 'We are going to the temple. I go to the temple to pray.'),
            ],
          },
          { kili: 'Where do we go when we are sick?', pic: '🤒' },
          { me: 'We go to the hospital.', pic: '🏥' },
          { kili: 'Where do we wait for the bus?', pic: '🚌' },
          { me: 'We wait at the bus stop.', pic: '🚏' },
        ],
      },
    ],
    show: [
      { pic: '🛝', say: 'I go to the park to play.' },
      { pic: '🏪', say: 'I go to the shop to buy fruits.' },
    ],
  },
  {
    n: 18,
    title: 'Asking questions',
    icon: '❓',
    words: [
      { word: 'what', pic: '❓' },
      { word: 'where', pic: '📍' },
      { word: 'who', pic: '🙋' },
      { word: 'why', pic: '🤔' },
      { word: 'how', pic: '🌈' },
    ],
    sentence: ['What is your name?', 'Where is the ball?'],
    warm: {
      kind: 'talk',
      title: 'Telephone Talk',
      intro: 'Ring ring! Call Kili and ask questions!',
      look: 'phone',
      turns: [
        { me: 'Hello! How are you?', pic: '📞' },
        { kili: 'I am fine, thank you!' },
        { me: 'What are you doing?', pic: '❓' },
        { kili: 'I am eating a mango.', pic: '🥭' },
        { me: 'Where are you?', pic: '📍' },
        { kili: 'I am in the tree!', pic: '🌳' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Interview Game',
        intro: 'You are the reporter! Interview Kili with your mic.',
        look: 'mic',
        turns: [
          { me: 'Hello, what is your name?', pic: '🎤' },
          { kili: 'My name is Kili.' },
          { me: 'What do you like to eat?', pic: '❓' },
          { kili: 'I like to eat mangoes.', pic: '🥭' },
          { me: 'Why do you like mangoes?', pic: '🤔' },
          { kili: 'Because they are sweet and yummy! Thank you, reporter!' },
        ],
      },
    ],
    show: [
      { pic: '❓', say: 'What is your name?' },
      { pic: '📍', say: 'Where do you live?' },
      { pic: '🙋', say: 'Who is your friend?' },
      { pic: '🤔', say: 'Why do you like mangoes?' },
    ],
  },
  {
    n: 19,
    title: 'Story time',
    icon: '🐦‍⬛',
    words: [
      { word: 'crow', pic: '🐦‍⬛' },
      { word: 'pot', pic: '🏺' },
      { word: 'stones', pic: '🪨' },
      { word: 'water', pic: '💧' },
      { word: 'thirsty', pic: '🥵' },
    ],
    sentence: ['First… then… finally…'],
    warm: {
      kind: 'choose',
      title: 'Magic Bag',
      intro: 'Magic Bag with story things!',
      look: 'bag',
      rounds: [
        { ask: 'What is in the bag?', show: '🪨', choices: [yes('🪨', ''), no('💧', ''), no('🏺', '')], answer: 'I think it is a stone.' },
        { ask: 'What is in the bag now?', show: '🏺', choices: [no('🪨', ''), yes('🏺', ''), no('🐦‍⬛', '')], answer: 'I think it is a pot.' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'The Thirsty Crow',
        intro: 'Story time! The Thirsty Crow.',
        look: 'story',
        turns: [
          { kili: 'Once upon a time, there was a crow. He was very thirsty. What did he see?', pic: '🐦‍⬛' },
          { me: 'He saw a pot.', pic: '🏺' },
          { kili: 'Was there a lot of water?', pic: '💧' },
          { me: 'No, only a little water.', pic: '💧' },
          { kili: 'What did the clever crow do?', pic: '🤔' },
          { me: 'Then he put stones in the pot.', pic: '🪨' },
          { kili: 'And then?', pic: '⬆️' },
          { me: 'Finally, he drank the water!', pic: '😋' },
          { kili: 'What is the moral?' },
          { me: 'Think and you can do it!', pic: '💡' },
        ],
      },
      {
        kind: 'order',
        title: 'Tell it in order',
        intro: 'Now put the story in order!',
        labels: ['First', 'Next', 'Then', 'Finally'],
        steps: [
          { pic: '🥵', say: 'First, the crow was thirsty.' },
          { pic: '🏺', say: 'Next, he saw a pot with a little water.' },
          { pic: '🪨', say: 'Then, he put stones in the pot.' },
          { pic: '😋', say: 'Finally, he drank the water!' },
        ],
      },
    ],
    show: [
      { pic: '🐦‍⬛', say: 'Once upon a time, there was a thirsty crow.' },
      { pic: '🏺', say: 'He saw a pot with a little water.' },
      { pic: '🪨', say: 'He put stones in the pot.' },
      { pic: '😋', say: 'Finally, he drank the water!' },
    ],
  },
  {
    n: 20,
    title: 'The Big Show',
    icon: '🎭',
    big: true,
    words: [
      { word: 'show', pic: '🎭' },
      { word: 'stage', pic: '🎪' },
      { word: 'story', pic: '📖' },
      { word: 'everyone', pic: '👨‍👩‍👧‍👦' },
      { word: 'welcome', pic: '🤗' },
    ],
    sentence: ['Welcome to my Big Show!'],
    warm: {
      kind: 'yesno',
      title: 'Yes or No?',
      intro: 'A quick Yes or No warm-up!',
      rounds: [
        { pic: '🐦‍⬛', say: 'The crow put stones in the pot.', yes: true, answer: 'Yes! The crow put stones in the pot.' },
        { pic: '🍌', say: 'A banana is blue.', yes: false, answer: 'No! A banana is yellow.' },
        { pic: '🦜', say: 'A parrot can fly.', yes: true, answer: 'Yes! A parrot can fly.' },
      ],
    },
    main: [
      {
        kind: 'talk',
        title: 'Getting ready',
        intro: 'Today is the Big Show! Let us get ready.',
        look: 'mic',
        turns: [
          { kili: 'Today is the Big Show! Are you ready?' },
          { me: 'Yes, I am ready!', pic: '🙋' },
          { kili: 'What will you do on the stage?' },
          { me: 'I will tell you a story!', pic: '📖' },
          { kili: 'Hooray! Let us ring the bell!' },
        ],
      },
    ],
    show: [
      { pic: '🎭', say: 'Hello everyone! Welcome to my Big Show.' },
      { pic: '👧', say: `My name is ${NAME}. I am five years old.` },
      { pic: '🥗', say: 'Today I am making fruit salad. First, I wash the fruits.' },
      { pic: '🥣', say: 'Then, I mix them. Finally, I eat it!' },
      { pic: '🐦‍⬛', say: 'Now a story. A thirsty crow saw a pot.' },
      { pic: '🪨', say: 'He put stones in the pot. Finally, he drank the water!' },
      { pic: '🙏', say: 'Thank you, everyone!' },
    ],
  },
]

// ---------------- the same every day ----------------

/** Hello Song (tune: Are You Sleeping, Brother John?). Kili sings verse 1 with actions; she sings verse 2. */
export const SONG_KILI: { line: string; act: string }[] = [
  { line: `Hello ${NAME}, hello ${NAME}!`, act: '👋' },
  { line: 'How are you? How are you?', act: '👉' },
  { line: 'Time for English talking, time for English talking!', act: '🗣️' },
  { line: 'Clap, clap, clap! Clap, clap, clap!', act: '👏' },
]
export const SONG_ME: { line: string; act: string }[] = [
  { line: 'Hello Kili, hello Kili!', act: '👋' },
  { line: 'I am fine! I am fine!', act: '👍' },
  { line: 'Ready for my lesson, ready for my lesson!', act: '📚' },
  { line: 'Yes, I am! Yes, I am!', act: '🦘' },
]

export const GREET = {
  morning: `Good morning, ${NAME}! How are you today?`,
  afternoon: `Good afternoon, ${NAME}! How are you today?`,
  evening: `Good evening, ${NAME}! How are you today?`,
}
export const GREET_TURNS = (hour: number): Turn[] => [
  { kili: hour < 12 ? GREET.morning : hour < 16 ? GREET.afternoon : GREET.evening },
  { me: 'I am fine, thank you. How are you?', pic: '😊' },
  { kili: 'I am happy! Are you ready for English time?' },
  { me: 'Yes, I am ready!', pic: '🙋' },
]

/** Praise effort, not perfection. */
export const PRAISE = [
  'You tried a big sentence. Super!',
  'Wow! Lovely English!',
  'Super speaking!',
  `Great talking, ${NAME}!`,
  'So clear! Well done!',
  'You are a super English speaker!',
  'Beautiful! I love it!',
  'Yes! Very good!',
]
/** Short praise for single words. */
export const PRAISE_SHORT = ['Good!', 'Yes!', 'Super!', 'Lovely!', 'Wow!']

export const KILI = {
  simonOops: "Oops! Simon didn't say! Ha ha!",
  simonGood: "Good! Simon didn't say!",
  simonSwap: 'Now you are Simon! Tap a move and say it!',
  simonDid: 'I did it! You are a great Simon!',
  thinkAgain: 'Hmm, think again!',
  yesOrNo: 'Yes or no?',
  whatFirst: 'What happens first?',
  whatNext: 'What happens next?',
  rollIt: 'Roll the cube!',
  freeze: 'Freeze!',
  newWords: 'New words today!',
  sentence: 'Now our sentence!',
  hello: 'Hello song time!',
  showTime: 'Show time! The stage is yours, star!',
  byYourself: 'Say it all by yourself!',
  clap: 'Everybody is clapping for you!',
  certificate: `${NAME}, you are a Super English Speaker! Hooray!`,
}

export const simonLine = (call: string) => `Simon says ${call}!`
export const plainLine = (call: string) => `${call[0].toUpperCase()}${call.slice(1)}!`
