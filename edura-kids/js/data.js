/* ========= Edura Kids — content data ========= */

const AVATARS = ["🦄", "🐯", "🚀", "🐼", "🦊", "🐸", "🤖", "🐱", "🦖", "🧚"];

const SUBJECTS = [
  { key: "english", name: "English", emoji: "📖", color: "#2a78d6" },
  { key: "maths", name: "Maths", emoji: "➕", color: "#eb6834" },
  { key: "science", name: "Science", emoji: "🔬", color: "#1baf7a" },
  { key: "gk", name: "GK", emoji: "🌍", color: "#eda100" },
];

const QUIZZES = {
  english: [
    // easy
    { q: "Which word is the opposite of 'big'? 🐘", opts: ["Small", "Tall", "Huge", "Wide"], a: 0, d: "easy" },
    { q: "Which one is a fruit? 🍎", opts: ["Carrot", "Apple", "Potato", "Onion"], a: 1, d: "easy" },
    { q: "Complete: The cat ___ on the mat. 🐱", opts: ["sit", "sits", "sitting", "siting"], a: 1, d: "easy" },
    { q: "Which letter comes after 'M'? 🔤", opts: ["L", "O", "N", "P"], a: 2, d: "easy" },
    { q: "Which word rhymes with 'sun'? ☀️", opts: ["Moon", "Fun", "Star", "Sky"], a: 1, d: "easy" },
    // medium
    { q: "Which word is a noun (naming word)? 🏫", opts: ["Run", "Happy", "School", "Quickly"], a: 2, d: "medium" },
    { q: "What is the plural of 'child'? 👧👦", opts: ["Childs", "Children", "Childes", "Childrens"], a: 1, d: "medium" },
    { q: "Which word means the same as 'glad'? 😊", opts: ["Sad", "Angry", "Happy", "Sleepy"], a: 2, d: "medium" },
    { q: "Pick the correctly spelled word: 🦋", opts: ["Buterfly", "Butterfly", "Butterfli", "Buterflie"], a: 1, d: "medium" },
    // hard
    { q: "Which sentence uses a question mark correctly? ❓", opts: ["Where are you going.", "Where are you going?", "Where are you going!", "Where, are you going"], a: 1, d: "hard" },
    { q: "What is the past tense of 'fly'? 🕊️", opts: ["Flied", "Flew", "Flyed", "Flown"], a: 1, d: "hard" },
    { q: "Which word is an adjective (describing word)? 🌟", opts: ["Sparkly", "Jump", "Table", "Sing"], a: 0, d: "hard" },
  ],
  maths: [
    // easy
    { q: "What is 7 + 5? 🧮", opts: ["11", "12", "13", "10"], a: 1, d: "easy" },
    { q: "What is 9 − 4? ✂️", opts: ["5", "6", "4", "3"], a: 0, d: "easy" },
    { q: "Which number is the biggest? 📏", opts: ["19", "91", "89", "78"], a: 1, d: "easy" },
    { q: "How many sides does a triangle have? 🔺", opts: ["2", "3", "4", "5"], a: 1, d: "easy" },
    { q: "What is 10 + 6? 🔟", opts: ["14", "15", "16", "17"], a: 2, d: "easy" },
    // medium
    { q: "What is 3 × 4? ✖️", opts: ["7", "12", "9", "14"], a: 1, d: "medium" },
    { q: "What is 25 + 17? ➕", opts: ["32", "42", "43", "39"], a: 1, d: "medium" },
    { q: "What is half of 18? 🍕", opts: ["7", "8", "9", "10"], a: 2, d: "medium" },
    { q: "What is 30 − 14? ➖", opts: ["14", "16", "18", "24"], a: 1, d: "medium" },
    // hard
    { q: "What is 48 ÷ 6? ➗", opts: ["6", "7", "8", "9"], a: 2, d: "hard" },
    { q: "What is 7 × 8? 🔥", opts: ["54", "56", "58", "64"], a: 1, d: "hard" },
    { q: "If 1 box has 9 crayons, how many in 4 boxes? 🖍️", opts: ["27", "32", "36", "40"], a: 2, d: "hard" },
  ],
  science: [
    // easy
    { q: "Which planet do we live on? 🌍", opts: ["Mars", "Earth", "Moon", "Sun"], a: 1, d: "easy" },
    { q: "What do plants need to make food? 🌱", opts: ["Sunlight", "Candy", "Toys", "Music"], a: 0, d: "easy" },
    { q: "How many legs does a spider have? 🕷️", opts: ["6", "8", "4", "10"], a: 1, d: "easy" },
    { q: "Water turns into ice when it gets... ❄️", opts: ["Hot", "Cold", "Loud", "Fast"], a: 1, d: "easy" },
    { q: "Which animal can fly? 🦋", opts: ["Dog", "Fish", "Butterfly", "Cat"], a: 2, d: "easy" },
    // medium
    { q: "Which part of a plant grows underground? 🥕", opts: ["Leaf", "Flower", "Roots", "Stem"], a: 2, d: "medium" },
    { q: "Which sense organ helps us hear? 👂", opts: ["Nose", "Ears", "Eyes", "Tongue"], a: 1, d: "medium" },
    { q: "Steam rising from boiling water is called... 💨", opts: ["Ice", "Water vapour", "Frost", "Snow"], a: 1, d: "medium" },
    { q: "Animals that eat only plants are called... 🐄", opts: ["Carnivores", "Herbivores", "Reptiles", "Amphibians"], a: 1, d: "medium" },
    // hard
    { q: "Which force pulls objects down toward Earth? 🍎", opts: ["Magnetism", "Friction", "Gravity", "Electricity"], a: 2, d: "hard" },
    { q: "How long does Earth take to orbit the Sun once? ☀️", opts: ["1 day", "1 week", "1 month", "1 year"], a: 3, d: "hard" },
    { q: "Which blood cells help fight germs in our body? 🩺", opts: ["Red cells", "White cells", "Blue cells", "Green cells"], a: 1, d: "hard" },
  ],
  gk: [
    // easy
    { q: "How many colors are in a rainbow? 🌈", opts: ["5", "6", "7", "8"], a: 2, d: "easy" },
    { q: "Which is the fastest land animal? 🐆", opts: ["Lion", "Cheetah", "Horse", "Tiger"], a: 1, d: "easy" },
    { q: "What do bees make? 🐝", opts: ["Milk", "Honey", "Juice", "Butter"], a: 1, d: "easy" },
    { q: "How many days are in a week? 📅", opts: ["5", "6", "7", "8"], a: 2, d: "easy" },
    { q: "Which shape is a football? ⚽", opts: ["Square", "Round", "Triangle", "Star"], a: 1, d: "easy" },
    // medium
    { q: "Which is the largest continent on Earth? 🗺️", opts: ["Africa", "Europe", "Asia", "Australia"], a: 2, d: "medium" },
    { q: "Which instrument tells us North, South, East, West? 🧭", opts: ["Thermometer", "Compass", "Telescope", "Clock"], a: 1, d: "medium" },
    { q: "How many months in a year have 31 days? 📆", opts: ["5", "6", "7", "8"], a: 2, d: "medium" },
    { q: "What is the baby of a kangaroo called? 🦘", opts: ["Cub", "Calf", "Joey", "Fawn"], a: 2, d: "medium" },
    // hard
    { q: "Which country is known as the Land of the Rising Sun? 🗾", opts: ["India", "Japan", "Egypt", "Brazil"], a: 1, d: "hard" },
    { q: "What is the hardest natural substance on Earth? 💎", opts: ["Gold", "Iron", "Diamond", "Silver"], a: 2, d: "hard" },
    { q: "Who was the first person to walk on the Moon? 👨‍🚀", opts: ["Neil Armstrong", "Kalpana Chawla", "Galileo", "Newton"], a: 0, d: "hard" },
  ],
};

const WORDS = [
  { word: "CAT", hint: "🐱" },
  { word: "SUN", hint: "☀️" },
  { word: "FROG", hint: "🐸" },
  { word: "STAR", hint: "⭐" },
  { word: "APPLE", hint: "🍎" },
  { word: "ROBOT", hint: "🤖" },
];

const MEMORY_EMOJIS = ["🐶", "🦁", "🐙", "🦋", "🍓", "🚗"];
const MEMORY_POOL = ["🐶", "🦁", "🐙", "🦋", "🍓", "🚗", "🌈", "🎈", "🐢", "🍕"];

/* ===== GK question bank (easy / medium / hard) — used by GK Quiz game, contests & battles ===== */
const GK_EXTRA = [
  // easy
  { q: "Which animal is called the King of the Jungle? 🦁", opts: ["Tiger", "Lion", "Elephant", "Bear"], a: 1, d: "easy" },
  { q: "What colour do you get by mixing blue and yellow? 🎨", opts: ["Purple", "Orange", "Green", "Pink"], a: 2, d: "easy" },
  { q: "How many legs does a dog have? 🐶", opts: ["2", "4", "6", "8"], a: 1, d: "easy" },
  { q: "Which season is the coldest? ☃️", opts: ["Summer", "Winter", "Spring", "Autumn"], a: 1, d: "easy" },
  { q: "What do cows give us to drink? 🐮", opts: ["Juice", "Milk", "Honey", "Tea"], a: 1, d: "easy" },
  { q: "The sun rises in the...? 🌅", opts: ["West", "North", "East", "South"], a: 2, d: "easy" },
  { q: "How many fingers are on two hands? ✋✋", opts: ["8", "5", "10", "12"], a: 2, d: "easy" },
  { q: "Which one flies in the sky? ✈️", opts: ["Car", "Boat", "Airplane", "Train"], a: 2, d: "easy" },
  // medium
  { q: "Which is the largest planet? 🪐", opts: ["Earth", "Mars", "Jupiter", "Venus"], a: 2, d: "medium" },
  { q: "How many continents are there? 🗺️", opts: ["5", "6", "7", "8"], a: 2, d: "medium" },
  { q: "Which is the national bird of India? 🦚", opts: ["Parrot", "Peacock", "Crow", "Eagle"], a: 1, d: "medium" },
  { q: "Which organ pumps blood in our body? ❤️", opts: ["Brain", "Lungs", "Heart", "Stomach"], a: 2, d: "medium" },
  { q: "How many minutes are in one hour? ⏰", opts: ["30", "60", "90", "100"], a: 1, d: "medium" },
  { q: "Which is the largest ocean? 🌊", opts: ["Indian", "Atlantic", "Pacific", "Arctic"], a: 2, d: "medium" },
  { q: "Which is the tallest animal in the world? 🦒", opts: ["Elephant", "Giraffe", "Camel", "Horse"], a: 1, d: "medium" },
  { q: "What is a baby frog called? 🐸", opts: ["Puppy", "Tadpole", "Kitten", "Chick"], a: 1, d: "medium" },
  // hard
  { q: "How many bones does an adult human have? 🦴", opts: ["106", "206", "306", "150"], a: 1, d: "hard" },
  { q: "Which is the smallest planet in our solar system? 🔭", opts: ["Mars", "Pluto", "Mercury", "Venus"], a: 2, d: "hard" },
  { q: "Which gas do plants give out in sunlight? 🌿", opts: ["Carbon dioxide", "Oxygen", "Nitrogen", "Helium"], a: 1, d: "hard" },
  { q: "Which is the largest hot desert? 🏜️", opts: ["Gobi", "Sahara", "Thar", "Kalahari"], a: 1, d: "hard" },
  { q: "Who invented the light bulb? 💡", opts: ["Newton", "Einstein", "Thomas Edison", "Graham Bell"], a: 2, d: "hard" },
  { q: "How many sides does an octagon have? 🛑", opts: ["6", "7", "8", "9"], a: 2, d: "hard" },
  { q: "Which metal is liquid at room temperature? 🌡️", opts: ["Iron", "Gold", "Mercury", "Silver"], a: 2, d: "hard" },
  { q: "Which planet is called the Red Planet? 🔴", opts: ["Jupiter", "Mars", "Saturn", "Venus"], a: 1, d: "hard" },
];

const LESSONS = [
  {
    id: "counting", title: "Counting Fun", emoji: "🔢", color: "c1",
    slides: [
      "<span class='big-emoji'>🔢</span>Hi friend! Today we learn to <b>count</b>! Counting tells us <b>how many</b> things we have.",
      "<span class='big-emoji'>🍎🍎🍎</span>Look at the apples! Count them: 1... 2... 3! There are <b>3 apples</b>! 🎉",
      "<span class='big-emoji'>🐥🐥🐥🐥🐥</span>Now the chicks! 1, 2, 3, 4, 5 — that's <b>5 chicks</b>! You're doing great!",
      "<span class='big-emoji'>🏆</span>Awesome! Now you can count anything — toys, stars, even your fingers! ✋",
    ],
    quiz: [
      { q: "How many apples were in the lesson? 🍎🍎🍎", opts: ["2", "3", "4", "5"], a: 1 },
      { q: "How many chicks did we count? 🐥🐥🐥🐥🐥", opts: ["3", "4", "5", "6"], a: 2 },
      { q: "What does counting tell us?", opts: ["How loud something is", "How many things we have", "What color it is", "How fast it runs"], a: 1 },
    ],
  },
  {
    id: "animals", title: "Animal Friends", emoji: "🐾", color: "c2",
    slides: [
      "<span class='big-emoji'>🐾</span>Animals live all around us! Some live at <b>home</b>, some in the <b>jungle</b>, and some in the <b>sea</b>!",
      "<span class='big-emoji'>🐶🐱🐰</span>Dogs, cats and rabbits are <b>pets</b>. They live with us and love cuddles!",
      "<span class='big-emoji'>🦁🐘🐒</span>Lions, elephants and monkeys are <b>wild animals</b>. They live in jungles and forests!",
      "<span class='big-emoji'>🐬🐙🐠</span>Dolphins, octopuses and fish live in the <b>sea</b>! They are amazing swimmers! 🌊",
    ],
    quiz: [
      { q: "Which of these is a friendly pet? 🐾", opts: ["Lion", "Rabbit", "Octopus", "Shark"], a: 1 },
      { q: "Where do dolphins and octopuses live? 🌊", opts: ["In the jungle", "In the sea", "In trees", "In the desert"], a: 1 },
      { q: "Which animal is a wild jungle animal?", opts: ["Elephant", "Goldfish", "Pet Cat", "Hamster"], a: 0 },
    ],
  },
  {
    id: "space", title: "Space Adventure", emoji: "🚀", color: "c3",
    slides: [
      "<span class='big-emoji'>🚀</span>3... 2... 1... Blast off! Let's explore <b>space</b> together!",
      "<span class='big-emoji'>☀️</span>The <b>Sun</b> is a giant hot star! It gives us light and keeps us warm.",
      "<span class='big-emoji'>🌍🌙</span>We live on planet <b>Earth</b>. The <b>Moon</b> goes around the Earth and glows at night!",
      "<span class='big-emoji'>⭐</span>Stars twinkle far, far away. There are more stars than you can ever count! 🤩",
    ],
    quiz: [
      { q: "What is the Sun? ☀️", opts: ["A planet", "A giant hot star", "A moon", "A cloud"], a: 1 },
      { q: "Which object goes around the Earth? 🌙", opts: ["The Sun", "The Moon", "Mars", "Comet"], a: 1 },
      { q: "Which planet do we live on? 🌍", opts: ["Jupiter", "Venus", "Earth", "Saturn"], a: 2 },
    ],
  },
  {
    id: "water", title: "The Water Cycle", emoji: "💧", color: "c4",
    slides: [
      "<span class='big-emoji'>💧</span>Water goes on an amazing journey called the <b>water cycle</b>! Let's follow a water drop!",
      "<span class='big-emoji'>☀️🌊</span>The sun heats the sea, and water flies up into the sky as invisible <b>vapour</b>!",
      "<span class='big-emoji'>☁️</span>Up high, the vapour turns into fluffy <b>clouds</b>!",
      "<span class='big-emoji'>🌧️🌈</span>When clouds get heavy — <b>rain</b> falls down! Then the journey starts again. Sometimes we even get a rainbow!",
    ],
    quiz: [
      { q: "What heats the sea to start the water cycle? ☀️", opts: ["The Moon", "The Sun", "Snow", "Wind"], a: 1 },
      { q: "What does water vapour turn into up in the sky? ☁️", opts: ["Rocks", "Clouds", "Trees", "Sand"], a: 1 },
      { q: "What falls when clouds get heavy? 🌧️", opts: ["Rain", "Leaves", "Stars", "Butterflies"], a: 0 },
    ],
  },
];

const KIDO_REPLIES = [
  { keys: ["hello", "hi", "hey", "namaste"], replies: ["Hello superstar! 🌟 How can I help you today?", "Hi hi! 🤖 Ready to learn something fun?"] },
  { keys: ["fun fact", "fact"], replies: [
      "🐙 Fun fact: An octopus has THREE hearts!",
      "🍯 Fun fact: Honey never ever goes bad — even after 1000 years!",
      "⚡ Fun fact: Lightning is 5 times hotter than the sun's surface!",
      "🦒 Fun fact: Giraffes sleep only about 2 hours a day!",
  ]},
  { keys: ["joke", "funny", "laugh"], replies: [
      "😂 Why did the math book look sad? Because it had too many problems!",
      "🍌 Why did the banana go to the doctor? Because it wasn't peeling well!",
      "🦖 What do you call a sleeping dinosaur? A dino-SNORE!",
  ]},
  { keys: ["bored", "boring"], replies: ["Bored? Never! 🎮 Try Math Pop in the Game Zone, or take a Science quiz to earn coins! 🪙"] },
  { keys: ["score", "marks", "progress", "doing"], replies: ["__SCORES__"] },
  { keys: ["coin", "reward", "money"], replies: ["🪙 You earn 10 coins for every correct quiz answer, and bonus coins for games and lessons! Spend them on pride — you're rich in knowledge! 😄"] },
  { keys: ["streak", "fire"], replies: ["🔥 Your streak grows every day you learn! Come back tomorrow to keep the fire burning!"] },
  { keys: ["math", "maths"], replies: ["➕ Maths is like a puzzle game! Try the Maths quiz or Math Pop — I bet you can beat your best score! 💪"] },
  { keys: ["science"], replies: ["🔬 Science is everywhere! Did you take the Science quiz yet? Also check the Water Cycle lesson — it's splashy! 💧"] },
  { keys: ["english", "read", "word"], replies: ["📖 Words are magic spells! Try Word Builder in the Game Zone to become a word wizard! 🧙"] },
  { keys: ["name"], replies: ["I'm Kido! 🤖 Your friendly learning robot. Beep boop! 🎵"] },
  { keys: ["bye", "goodbye"], replies: ["Bye bye! 👋 Come back soon — I'll miss you! 🥺"] },
  { keys: ["thank"], replies: ["You're welcome! 🤗 Helping you makes my circuits happy! ⚡"] },
];

const KIDO_FALLBACKS = [
  "Hmm, interesting! 🤔 Try asking me for a <b>fun fact</b>, a <b>joke</b>, or about your <b>scores</b>!",
  "Beep boop! 🤖 I'm still learning that one. Want a fun fact instead? ✨",
  "Great question! 🌟 I know lots about <b>maths</b>, <b>science</b>, <b>jokes</b> and <b>your progress</b>!",
];

/* ===== Pattern Detective puzzles ===== */
const PATTERNS = [
  { seq: ["🍎", "🍌", "🍎", "🍌", "🍎"], opts: ["🍌", "🍎", "🍇", "🍓"], a: 0, hint: "Apples and bananas take turns!" },
  { seq: ["🐶", "🐶", "🐱", "🐶", "🐶"], opts: ["🐶", "🐱", "🐰", "🐸"], a: 1, hint: "Two puppies, then one kitty!" },
  { seq: ["⭐", "🌙", "☁️", "⭐", "🌙"], opts: ["⭐", "🌙", "☁️", "☀️"], a: 2, hint: "Star, moon, cloud repeats!" },
  { seq: ["🔴", "🔵", "🔵", "🔴", "🔵"], opts: ["🔴", "🔵", "🟢", "🟡"], a: 1, hint: "One red, two blue!" },
  { seq: ["🐸", "🐢", "🐸", "🐢", "🐸"], opts: ["🐸", "🐢", "🐟", "🦋"], a: 1, hint: "Frog and turtle alternate!" },
  { seq: ["🚗", "🚌", "🚲", "🚗", "🚌"], opts: ["🚗", "🚌", "🚲", "🚀"], a: 2, hint: "Car, bus, bike repeats!" },
  { seq: ["🌸", "🌼", "🌻", "🌸", "🌼"], opts: ["🌸", "🌼", "🌻", "🌷"], a: 2, hint: "Three flowers in a cycle!" },
  { seq: ["🔺", "🔺", "🟦", "🔺", "🔺"], opts: ["🔺", "🟦", "🟢", "⭐"], a: 1, hint: "Two triangles, then one square!" },
  { seq: ["2", "4", "6", "8"], opts: ["9", "10", "11", "12"], a: 1, hint: "Count up by 2s!" },
  { seq: ["5", "10", "15", "20"], opts: ["22", "24", "25", "30"], a: 2, hint: "Count up by 5s!" },
  { seq: ["10", "20", "30", "40"], opts: ["45", "50", "55", "60"], a: 1, hint: "Count up by 10s!" },
  { seq: ["1", "3", "5", "7"], opts: ["8", "9", "10", "11"], a: 1, hint: "Odd numbers go +2 each step!" },
  { seq: ["10", "8", "6", "4"], opts: ["1", "2", "3", "5"], a: 1, hint: "Count down by 2s!" },
  { seq: ["A", "B", "C", "D"], opts: ["E", "F", "G", "H"], a: 0, hint: "Follow the ABCs!" },
];

/* ===== Odd One Out puzzles ===== */
const ODD_ONE_OUT = [
  { items: [{ e: "🐶", label: "Dog" }, { e: "🐱", label: "Cat" }, { e: "🐰", label: "Rabbit" }, { e: "🚗", label: "Car" }], odd: 3, reason: "Car is a vehicle — the others are animals!" },
  { items: [{ e: "🍎", label: "Apple" }, { e: "🍌", label: "Banana" }, { e: "🍇", label: "Grapes" }, { e: "🥦", label: "Broccoli" }], odd: 3, reason: "Broccoli is a vegetable — the others are fruits!" },
  { items: [{ e: "✈️", label: "Airplane" }, { e: "🚁", label: "Helicopter" }, { e: "🚀", label: "Rocket" }, { e: "🚢", label: "Ship" }], odd: 3, reason: "Ship sails on water — the others fly in the sky!" },
  { items: [{ e: "🐠", label: "Fish" }, { e: "🐙", label: "Octopus" }, { e: "🐬", label: "Dolphin" }, { e: "🦁", label: "Lion" }], odd: 3, reason: "Lion lives on land — the others live in the sea!" },
  { items: [{ e: "☀️", label: "Sun" }, { e: "🌙", label: "Moon" }, { e: "⭐", label: "Star" }, { e: "👟", label: "Shoe" }], odd: 3, reason: "Shoe is something you wear — the others are in the sky!" },
  { items: [{ e: "🎸", label: "Guitar" }, { e: "🥁", label: "Drum" }, { e: "🎹", label: "Piano" }, { e: "⚽", label: "Football" }], odd: 3, reason: "Football is for sports — the others are musical instruments!" },
  { items: [{ e: "🔺", label: "Triangle" }, { e: "🟦", label: "Square" }, { e: "🟢", label: "Circle" }, { e: "🍕", label: "Pizza" }], odd: 3, reason: "Pizza is food — the others are shapes!" },
  { items: [{ e: "🧥", label: "Coat" }, { e: "🎩", label: "Hat" }, { e: "🧦", label: "Socks" }, { e: "📚", label: "Books" }], odd: 3, reason: "Books are for reading — the others are clothes!" },
  { items: [{ e: "🌧️", label: "Rain" }, { e: "❄️", label: "Snow" }, { e: "⚡", label: "Lightning" }, { e: "🍩", label: "Donut" }], odd: 3, reason: "Donut is a snack — the others are weather!" },
  { items: [{ e: "2️⃣", label: "Two" }, { e: "4️⃣", label: "Four" }, { e: "6️⃣", label: "Six" }, { e: "7️⃣", label: "Seven" }], odd: 3, reason: "Seven is an odd number — 2, 4, and 6 are even!" },
  { items: [{ e: "🦅", label: "Eagle" }, { e: "🦉", label: "Owl" }, { e: "🐧", label: "Penguin" }, { e: "🐘", label: "Elephant" }], odd: 3, reason: "Elephant is a mammal — the others are birds!" },
  { items: [{ e: "✏️", label: "Pencil" }, { e: "📏", label: "Ruler" }, { e: "✂️", label: "Scissors" }, { e: "🍦", label: "Ice Cream" }], odd: 3, reason: "Ice Cream is a treat — the others are school supplies!" },
];

/* ===== Coin Shop Catalog & Virtual Pets ===== */
const SHOP_PETS = [
  { id: "chick", name: "Sunny Chick", stages: ["🥚", "🐣", "🐥", "🦅"], desc: "Cheerful bird buddy who loves quizzes!" },
  { id: "puppy", name: "Bouncy Pup", stages: ["🐶", "🐕", "🦮", "🐺"], desc: "Loyal puppy who cheers you on!" },
  { id: "dragon", name: "Sparky Dragon", stages: ["🥚", "🦎", "🐲", "🐉"], desc: "Magical dragon powered by learning!" },
];

const SHOP_AVATARS = [
  { id: "av_dragon", emoji: "🐉", name: "Dragon", price: 40 },
  { id: "av_wizard", emoji: "🧙", name: "Wizard", price: 50 },
  { id: "av_hero", emoji: "🦸", name: "Super Hero", price: 60 },
  { id: "av_mermaid", emoji: "🧜", name: "Mermaid", price: 60 },
  { id: "av_crown", emoji: "👑", name: "Royal", price: 80 },
  { id: "av_alien", emoji: "🛸", name: "Space Alien", price: 100 },
];

const SHOP_THEMES = [
  { id: "default", name: "Candy Pastel", emoji: "🍭", price: 0 },
  { id: "ocean", name: "Ocean Breeze", emoji: "🌊", price: 50 },
  { id: "forest", name: "Jungle Mint", emoji: "🌿", price: 50 },
  { id: "galaxy", name: "Starry Galaxy", emoji: "🌌", price: 75 },
];

const SHOP_STICKERS = ["⭐", "❤️", "🌈", "🦋", "🚀", "🌸", "👑", "🐾"];

/* ===== Learning Lab: Flashcards & Spelling Bee ===== */
const FLASHCARDS = [
  { cat: "Animals", front: "🐘", word: "Elephant", fact: "The largest land animal! It uses its trunk to drink and grab food." },
  { cat: "Animals", front: "🐙", word: "Octopus", fact: "An octopus has 3 hearts, 8 arms, and blue blood!" },
  { cat: "Animals", front: "🦒", word: "Giraffe", fact: "The tallest animal on Earth — its neck can be 6 feet long!" },
  { cat: "Space", front: "🪐", word: "Saturn", fact: "Famous for its shiny rings made of ice and rock!" },
  { cat: "Space", front: "☀️", word: "Sun", fact: "A giant star at the center of our solar system!" },
  { cat: "Space", front: "🌍", word: "Earth", fact: "Our home planet — the only known world with liquid oceans!" },
  { cat: "Nature", front: "🌈", word: "Rainbow", fact: "Sunlight bends through raindrops to show 7 bright colors!" },
  { cat: "Nature", front: "🌋", word: "Volcano", fact: "An opening in Earth where hot melted rock (lava) can come out." },
  { cat: "Nature", front: "🌱", word: "Photosynthesis", fact: "How green plants use sunlight, water, and air to make food!" },
  { cat: "Food", front: "🍯", word: "Honey", fact: "Bees make sweet honey from flower nectar — it never spoils!" },
  { cat: "Food", front: "🍎", word: "Apple", fact: "Apples float in water because 25% of an apple is air!" },
  { cat: "Science", front: "🧲", word: "Magnet", fact: "Magnets pull iron and steel using an invisible force field!" },
];

const SPELL_WORDS = [
  { word: "CAT", emoji: "🐱", clue: "A furry pet that says meow" },
  { word: "SUN", emoji: "☀️", clue: "Bright star in the daytime sky" },
  { word: "TREE", emoji: "🌳", clue: "Tall plant with leaves and a trunk" },
  { word: "BOOK", emoji: "📖", clue: "You read stories inside it" },
  { word: "STAR", emoji: "⭐", clue: "Twinkles in the night sky" },
  { word: "FISH", emoji: "🐟", clue: "Swims underwater with fins" },
  { word: "CLOUD", emoji: "☁️", clue: "Fluffy white puff in the sky" },
  { word: "APPLE", emoji: "🍎", clue: "Crunchy red or green fruit" },
  { word: "TRAIN", emoji: "🚂", clue: "Rides along metal tracks" },
  { word: "PLANET", emoji: "🪐", clue: "A big world orbiting a star" },
  { word: "FLOWER", emoji: "🌸", clue: "Colorful plant that bees visit" },
  { word: "ROCKET", emoji: "🚀", clue: "Flies astronauts into space" },
];

/* ===== Phonics & Letter/Number Tracing Bank ===== */
const TRACE_CHARS = [
  { ch: "A", emoji: "🍎", label: "Apple", sound: "A says ah, like Apple!" },
  { ch: "B", emoji: "⚽", label: "Ball", sound: "B says buh, like Ball!" },
  { ch: "C", emoji: "🐱", label: "Cat", sound: "C says kuh, like Cat!" },
  { ch: "D", emoji: "🐶", label: "Dog", sound: "D says duh, like Dog!" },
  { ch: "E", emoji: "🐘", label: "Elephant", sound: "E says eh, like Elephant!" },
  { ch: "F", emoji: "🐸", label: "Frog", sound: "F says fff, like Frog!" },
  { ch: "M", emoji: "🌙", label: "Moon", sound: "M says mmm, like Moon!" },
  { ch: "S", emoji: "☀️", label: "Sun", sound: "S says sss, like Sun!" },
  { ch: "1", emoji: "☝️", label: "One", sound: "Number 1 — one sun in the sky!" },
  { ch: "2", emoji: "✌️", label: "Two", sound: "Number 2 — two eyes to see!" },
  { ch: "3", emoji: "☘️", label: "Three", sound: "Number 3 — three leaves on a clover!" },
  { ch: "5", emoji: "🖐️", label: "Five", sound: "Number 5 — five fingers on your hand!" },
  { ch: "8", emoji: "🕷️", label: "Eight", sound: "Number 8 — eight legs on a spider!" },
];
