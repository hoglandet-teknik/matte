import { Exercise, ExerciseType, Difficulty } from '../types';

// Utility for randomness
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const roundTo = (num: number, decimals: number) => Number(Math.round(Number(num + 'e' + decimals)) + 'e-' + decimals);
const formatNum = (num: number) => num.toString().replace('.', ',');

// Helper to determine Word Problem probability
const getWPProbability = (level: Difficulty): number => {
  if (level <= 3) return 0.2; // 20%
  if (level <= 7) return 0.3; // 30%
  return 0.4; // 40%
};

// --- WORD PROBLEM GENERATOR ---
const generateWordProblem = (level: Difficulty, chapterId: string): Exercise => {
  const names = ['Erik', 'Maja', 'Ali', 'Elsa', 'Oscar', 'Fatima', 'Lucas', 'Astrid'];
  const name = randomItem(names);
  
  // Difficulty mapping
  // Level 1-3: Simple 1-step
  // Level 4-7: 2-step or larger numbers
  // Level 8-10: Multi-step logic
  
  const complexity = level <= 3 ? 1 : level <= 7 ? 2 : 3;
  
  let qText = '';
  let ans = 0;
  let steps: string[] = [];
  let keyParams = '';
  
  // Scenario types
  const types = ['SHOPPING', 'SHARING', 'COLLECTING'];
  const type = randomItem(types);

  if (complexity === 1) {
    if (type === 'SHOPPING') {
      const price = randomInt(5, 20);
      const money = randomInt(price + 1, 50);
      ans = money - price;
      qText = `${name} har ${money} kr. ${name} köper en tidning för ${price} kr. Hur mycket pengar har ${name} kvar?`;
      keyParams = `SHOPPING-1-${name}-${money}-${price}`;
      steps = [
        `1. ${name} startar med ${money} kr.`,
        `2. Tidningen kostar ${price} kr, så vi ska subtrahera (minus).`,
        `3. ${money} - ${price} = ${ans}`,
        `4. Svar: ${ans} kr`
      ];
    } else if (type === 'SHARING') {
      const items = randomInt(10, 30);
      const friends = randomInt(2, 5);
      // Ensure divisibility
      const total = items * friends; 
      ans = items;
      qText = `${name} har ${total} kolor. Hen vill dela dem lika med ${friends} kompisar (inklusive sig själv, ${friends} högar). Hur många kolor blir det i varje hög?`;
      keyParams = `SHARING-1-${name}-${total}-${friends}`;
      steps = [
        `1. Totalt antal kolor: ${total}.`,
        `2. Antal högar: ${friends}.`,
        `3. Vi ska dividera (dela): ${total} / ${friends} = ${ans}`,
        `4. Svar: ${ans} kolor`
      ];
    } else {
      const a = randomInt(5, 20);
      const b = randomInt(5, 20);
      ans = a + b;
      qText = `${name} har ${a} glaskulor. ${name} vinner ${b} kulor till. Hur många kulor har hen nu?`;
      keyParams = `COLLECTING-1-${name}-${a}-${b}`;
      steps = [
        `1. Startantal: ${a}.`,
        `2. Vinst: ${b} (addition).`,
        `3. ${a} + ${b} = ${ans}`,
        `4. Svar: ${ans} kulor`
      ];
    }
  } else if (complexity === 2) {
    if (type === 'SHOPPING') {
      // 2 items
      const p1 = randomInt(10, 50);
      const p2 = randomInt(10, 50);
      const money = randomInt(p1 + p2 + 10, 200);
      ans = money - (p1 + p2);
      qText = `${name} har ${money} kr. Hen köper en bok för ${p1} kr och en penna för ${p2} kr. Hur mycket har ${name} kvar?`;
      keyParams = `SHOPPING-2-${name}-${money}-${p1}-${p2}`;
      steps = [
        `1. Räkna först ut vad sakerna kostar totalt: ${p1} + ${p2} = ${p1 + p2} kr.`,
        `2. Dra sedan bort kostnaden från pengarna ${name} har.`,
        `3. ${money} - ${p1 + p2} = ${ans}`,
        `4. Svar: ${ans} kr`
      ];
    } else if (type === 'SHARING') {
      // Logic: Total legs or items
      const cats = randomInt(2, 6);
      const ducks = randomInt(2, 10);
      ans = (cats * 4) + (ducks * 2);
      qText = `På en bondgård finns ${cats} katter och ${ducks} ankor. Hur många ben har djuren tillsammans?`;
      keyParams = `SHARING-2-legs-${cats}-${ducks}`;
      steps = [
        `1. En katt har 4 ben. ${cats} katter har ${cats} · 4 = ${cats*4} ben.`,
        `2. En anka har 2 ben. ${ducks} ankor har ${ducks} · 2 = ${ducks*2} ben.`,
        `3. Addera benen: ${cats*4} + ${ducks*2} = ${ans}.`,
        `4. Svar: ${ans} ben`
      ];
    } else {
      // Collecting with multiplication
      const packs = randomInt(3, 8);
      const perPack = randomInt(5, 12);
      const extra = randomInt(2, 10);
      ans = (packs * perPack) + extra;
      qText = `${name} köper ${packs} paket med samlarkort. Varje paket har ${perPack} kort. ${name} får också ${extra} lösa kort av en vän. Hur många kort har hen totalt?`;
      keyParams = `COLLECTING-2-${name}-${packs}-${perPack}-${extra}`;
      steps = [
        `1. Räkna ut korten i paketen: ${packs} · ${perPack} = ${packs * perPack}.`,
        `2. Lägg till de lösa korten: ${packs * perPack} + ${extra}.`,
        `3. Totalt: ${ans}.`
      ];
    }
  } else {
    // Complexity 3 (Multi-step)
    const price = randomInt(15, 25);
    const count = randomInt(3, 8);
    const pay = Math.ceil((price * count) / 100) * 100; // Next hundred
    ans = pay - (price * count);
    qText = `${name} köper ${count} stycken tidningar som kostar ${price} kr styck. Hen betalar med en ${pay}-lapp. Hur mycket får hen tillbaka?`;
    keyParams = `SHOPPING-3-${name}-${count}-${price}-${pay}`;
    steps = [
      `1. Räkna ut totala priset: ${count} · ${price} = ${count * price} kr.`,
      `2. ${name} betalar ${pay} kr.`,
      `3. Räkna ut växeln: ${pay} - ${count * price} = ${ans} kr.`,
      `4. Svar: ${ans} kr`
    ];
  }

  return {
    id: `wp-${Date.now()}`,
    key: `wp-${chapterId}-${level}-${keyParams}`,
    chapterId, level,
    question: qText,
    type: ExerciseType.FILL_IN,
    answer: ans.toString(),
    hints: [
      "Läs texten noga och stryk under siffrorna.",
      complexity > 1 ? "Du behöver nog räkna i flera steg." : "Det är ett räknesätt som ska användas."
    ],
    explanation: `Svaret är ${ans}.`,
    detailedSolution: steps,
    visualType: 'NONE'
  };
};

// --- Chapter 1: Bråk & Decimaler ---
export const generateChapter1 = (level: Difficulty): Exercise => {
  // Guaranteed chance for word problem
  if (Math.random() < getWPProbability(level)) return generateWordProblem(level, '1');

  const type = Math.random() > 0.5 ? 'fraction_to_decimal' : 'rounding';
  let exerciseKey = '';
  
  if (type === 'fraction_to_decimal') {
    // 1/2, 1/4, 1/5, 1/10, 1/100
    const pairs = [
      { num: 1, den: 2, dec: 0.5 },
      { num: 1, den: 4, dec: 0.25 },
      { num: 1, den: 5, dec: 0.2 },
      { num: 1, den: 10, dec: 0.1 },
      { num: 1, den: 100, dec: 0.01 },
      { num: 3, den: 4, dec: 0.75 }, // slightly harder
      { num: 2, den: 5, dec: 0.4 },
    ];
    
    // Filter based on level
    const available = level < 4 ? pairs.slice(0, 3) : pairs;
    const selected = randomItem(available);
    exerciseKey = `c1-frac-${selected.num}-${selected.den}`;
    
    return {
      id: `c1-ex-${Date.now()}`,
      key: exerciseKey,
      chapterId: '1', level,
      question: `Vad är ${selected.num}/${selected.den} i decimalform?`,
      type: ExerciseType.MULTIPLE_CHOICE,
      options: [
        formatNum(selected.dec),
        formatNum(selected.dec + 0.1),
        formatNum(selected.dec * 0.5),
        formatNum(selected.dec + 0.05)
      ].sort(() => Math.random() - 0.5),
      answer: formatNum(selected.dec),
      hints: [
        "Tänk på delen av en hel.",
        level < 5 ? `Kom ihåg: 1/${selected.den} är samma som ${formatNum(selected.dec)}` : "Försök dividera täljaren med nämnaren.",
        `Svaret börjar med 0,`
      ],
      explanation: `${selected.num}/${selected.den} är exakt ${formatNum(selected.dec)}.`,
      detailedSolution: [
        `1. Bråket är ${selected.num} delat med ${selected.den}.`,
        `2. Vi kan tänka: Hur många gånger får ${selected.den} plats i ${selected.num}?`,
        `3. Eller minnas att 1/${selected.den} = ${formatNum(selected.dec / selected.num)}.`,
        `4. Då blir ${selected.num}/${selected.den} = ${formatNum(selected.dec)}.`
      ],
      visualType: 'FRACTION_PIE',
      visualData: { num: selected.num, den: selected.den }
    };
  } else {
    // Avrundning
    const base = randomInt(10, 99) + Math.random();
    const val = roundTo(base, 2);
    const target = Math.random() > 0.5 ? 'heltal' : 'tiondel';
    
    const correct = target === 'heltal' ? Math.round(val) : roundTo(val, 1);
    exerciseKey = `c1-rnd-${val}-${target}`;
    
    return {
      id: `c1-rnd-${Date.now()}`,
      key: exerciseKey,
      chapterId: '1', level,
      question: `Avrunda talet ${formatNum(val)} till närmaste ${target}.`,
      type: ExerciseType.FILL_IN,
      answer: formatNum(correct),
      hints: [
        "Titta på siffran till höger om den du ska avrunda.",
        "0-4: avrunda nedåt. 5-9: avrunda uppåt.",
      ],
      explanation: `När vi avrundar ${formatNum(val)} tittar vi på decimalerna.`,
      detailedSolution: [
        `1. Talet är ${formatNum(val)}. Vi ska avrunda till närmaste ${target}.`,
        target === 'heltal' 
          ? `2. Titta på första decimalen (tiondelen).` 
          : `2. Titta på andra decimalen (hundradelen).`,
        `3. Om siffran är 5 eller högre, avrundar vi uppåt. Annars nedåt.`,
        `4. Svar: ${formatNum(correct)}`
      ],
      visualType: 'NONE'
    };
  }
};

// --- Chapter 2: De fyra räknesätten ---
export const generateChapter2 = (level: Difficulty): Exercise => {
  // Guaranteed chance for word problem
  if (Math.random() < getWPProbability(level)) return generateWordProblem(level, '2');

  const op = randomItem(['add', 'sub', 'mul', 'div']);
  let a = 0, b = 0, ans = 0;
  
  if (op === 'add') {
    a = randomInt(10 * level, 50 * level);
    b = randomInt(10 * level, 50 * level);
    ans = a + b;
  } else if (op === 'sub') {
    a = randomInt(20 * level, 80 * level);
    b = randomInt(5 * level, a - 5);
    ans = a - b;
  } else if (op === 'mul') {
    a = randomInt(2, 9 + level); // Tables up to 10-ish
    b = randomInt(2, 12);
    ans = a * b;
  } else {
    b = randomInt(2, 9);
    ans = randomInt(2, 10 + level);
    a = b * ans; // Ensure integer result
  }

  const exerciseKey = `c2-${op}-${a}-${b}`;

  let steps: string[] = [];
  if (op === 'add') {
    steps = [
      `1. Ställ upp talen ovanför varandra.`,
      `2. Addera entalen först: ${(a%10)} + ${(b%10)} = ${(a%10)+(b%10)}.`,
      `3. Addera tiotalen: ${(Math.floor(a/10)*10)} + ${(Math.floor(b/10)*10)} = ${(Math.floor(a/10)*10)+(Math.floor(b/10)*10)}.`,
      `4. Summan blir ${ans}.`
    ];
  } else if (op === 'sub') {
    steps = [
      `1. Ställ upp: ${a} - ${b}.`,
      `2. Börja med entalen. Om det övre är mindre, måste du låna från tiotalet.`,
      `3. ${a} minus ${b} är lika med ${ans}.`
    ];
  } else if (op === 'mul') {
    steps = [
      `1. Multiplikation: ${a} gånger ${b}.`,
      `2. Det betyder ${a} stycken ${b}:or.`,
      `3. ${a} · ${b} = ${ans}`
    ];
  } else {
    steps = [
      `1. Division: ${a} delat med ${b}.`,
      `2. Hur många gånger får ${b} plats i ${a}?`,
      `3. Svar: ${ans} gånger.`
    ];
  }

  return {
    id: `c2-${Date.now()}`,
    key: exerciseKey,
    chapterId: '2', level,
    question: `Räkna ut: ${a} ${op === 'mul' ? '·' : op === 'div' ? '/' : op === 'add' ? '+' : '-'} ${b}`,
    type: ExerciseType.FILL_IN,
    answer: ans.toString(),
    hints: [
      op === 'mul' ? "Detta är multiplikation." : "Ställ upp talen om det är svårt.",
      "Dubbelkolla din uträkning."
    ],
    explanation: `Svaret är ${ans}.`,
    detailedSolution: steps
  };
};

// --- Chapter 3: Tid & Koordinater ---
export const generateChapter3 = (level: Difficulty): Exercise => {
  const isCoord = Math.random() > 0.5;

  if (isCoord) {
    const x = randomInt(0, 10);
    const y = randomInt(0, 10);
    const exerciseKey = `c3-coord-${x}-${y}`;
    
    return {
      id: `c3-coord-${Date.now()}`,
      key: exerciseKey,
      chapterId: '3', level,
      question: `Markera punkten (${x}, ${y}) i koordinatsystemet.`,
      type: ExerciseType.COORDINATE_PICKER,
      answer: `${x},${y}`,
      hints: ["Första siffran är X (vänster-höger).", "Andra siffran är Y (upp-ner)."],
      explanation: `Du går ${x} steg åt höger och ${y} steg upp.`,
      detailedSolution: [
        `1. Ett koordinatpar skrivs (x, y).`,
        `2. Första siffran (${x}) visar hur långt åt höger du ska gå på X-axeln.`,
        `3. Andra siffran (${y}) visar hur långt upp du ska gå på Y-axeln.`,
        `4. Punkten möts där.`
      ],
      visualType: 'COORDINATE_PLANE',
      visualData: { targetX: x, targetY: y }
    };
  } else {
    // Time units
    const units = [
      { val: 60, small: 'sekunder', big: 'minut' },
      { val: 60, small: 'minuter', big: 'timme' },
      { val: 24, small: 'timmar', big: 'dygn' }
    ];
    const u = randomItem(units);
    const factor = randomInt(1, 5);
    const total = u.val * factor;
    const exerciseKey = `c3-time-${u.big}-${factor}`;
    
    return {
      id: `c3-time-${Date.now()}`,
      key: exerciseKey,
      chapterId: '3', level,
      question: `Hur många ${u.small} går det på ${factor} ${u.big}${factor > 1 ? 'ar' : ''}?`,
      type: ExerciseType.FILL_IN,
      answer: total.toString(),
      hints: [`En ${u.big} är ${u.val} ${u.small}.`, `Multiplicera ${factor} med ${u.val}.`],
      explanation: `${factor} * ${u.val} = ${total}.`,
      detailedSolution: [
        `1. Vi vet att 1 ${u.big} = ${u.val} ${u.small}.`,
        `2. Vi har ${factor} ${u.big}${factor > 1 ? 'ar' : ''}.`,
        `3. Multiplicera: ${factor} · ${u.val}.`,
        `4. Svar: ${total} ${u.small}.`
      ]
    };
  }
};

// --- Chapter 4: Uppställning & 10-potenser ---
export const generateChapter4 = (level: Difficulty): Exercise => {
  // Guaranteed chance for word problem
  if (Math.random() < getWPProbability(level)) return generateWordProblem(level, '4');

  const isPowerOf10 = Math.random() > 0.5;
  let exerciseKey = '';
  
  if (isPowerOf10) {
    const base = roundTo(randomInt(1, 100) + Math.random(), 2);
    const mult = randomItem([10, 100, 1000]);
    const isMult = Math.random() > 0.5;
    const ans = isMult ? roundTo(base * mult, 3) : roundTo(base / mult, 5);
    exerciseKey = `c4-pow-${isMult ? 'mul' : 'div'}-${base}-${mult}`;
    
    return {
      id: `c4-pow-${Date.now()}`,
      key: exerciseKey,
      chapterId: '4', level,
      question: `Vad blir ${formatNum(base)} ${isMult ? '·' : '/'} ${mult}?`,
      type: ExerciseType.FILL_IN,
      answer: formatNum(ans),
      hints: [
        isMult ? "Flytta decimaltecknet åt höger." : "Flytta decimaltecknet åt vänster.",
        `Antal nollor i ${mult} visar hur många steg.`
      ],
      explanation: `När vi ${isMult ? 'multiplicerar' : 'dividerar'} med ${mult} flyttar vi kommat.`,
      detailedSolution: [
        `1. Räkna antalet nollor i ${mult}. Det är ${Math.log10(mult)} nolla/nollor.`,
        `2. Vid ${isMult ? 'multiplikation' : 'division'} flyttar vi decimaltecknet ${Math.log10(mult)} steg åt ${isMult ? 'höger (talet blir större)' : 'vänster (talet blir mindre)'}.`,
        `3. ${formatNum(base)} blir då ${formatNum(ans)}.`
      ]
    };
  }
  
  // Basic Algorithm drill
  const a = randomInt(100, 999);
  const b = randomInt(10, 99);
  const ans = a * b;
  exerciseKey = `c4-alg-${a}-${b}`;
  
  return {
    id: `c4-alg-${Date.now()}`,
    key: exerciseKey,
    chapterId: '4', level,
    question: `Ställ upp och räkna ut: ${a} · ${b}`,
    type: ExerciseType.FILL_IN,
    answer: ans.toString(),
    hints: ["Börja med entalen.", "Glöm inte minnessiffrorna."],
    explanation: `${a} · ${b} = ${ans}`,
    detailedSolution: [
      `1. Ställ upp talen med ${a} överst och ${b} underst.`,
      `2. Multiplicera först entalet i ${b} (${b%10}) med ${a}.`,
      `3. Multiplicera sedan tiotalet i ${b} (${Math.floor(b/10)}) med ${a}. Glöm inte att flytta in svaret ett steg (eller lägg till en nolla).`,
      `4. Addera de två resultaten.`,
      `5. Svar: ${ans}.`
    ]
  };
};

// --- Chapter 5: Geometri ---
export const generateChapter5 = (level: Difficulty): Exercise => {
  const shape = Math.random() > 0.5 ? 'rectangle' : 'triangle';
  const w = randomInt(2, 10 + level);
  const h = randomInt(2, 10 + level);
  let exerciseKey = '';
  
  if (shape === 'rectangle') {
    const isArea = Math.random() > 0.5;
    const ans = isArea ? w * h : 2 * (w + h);
    exerciseKey = `c5-rect-${isArea ? 'area' : 'perim'}-${w}-${h}`;
    
    return {
      id: `c5-rect-${Date.now()}`,
      key: exerciseKey,
      chapterId: '5', level,
      question: `Beräkna ${isArea ? 'arean' : 'omkretsen'} på rektangeln.`,
      type: ExerciseType.FILL_IN,
      answer: ans.toString(),
      hints: [
        isArea ? "Area = basen · höjden" : "Omkrets = summan av alla sidor",
        `Sidorna är ${w} cm och ${h} cm.`
      ],
      explanation: isArea ? `${w} · ${h} = ${ans} cm²` : `${w}+${w}+${h}+${h} = ${ans} cm`,
      visualType: 'GEOMETRY_RECT',
      visualData: { w, h, label: isArea ? 'Area?' : 'Omkrets?' },
      detailedSolution: isArea ? [
        `1. Formeln för en rektangels area är: Area = Basen · Höjden.`,
        `2. Basen = ${w} cm. Höjden = ${h} cm.`,
        `3. Beräkning: ${w} · ${h} = ${ans}.`,
        `4. Svar: ${ans} cm² (kvadratcentimeter).`
      ] : [
        `1. Omkretsen är sträckan runt hela figuren.`,
        `2. En rektangel har två sidor som är ${w} cm och två som är ${h} cm.`,
        `3. Addera sidorna: ${w} + ${w} + ${h} + ${h}.`,
        `4. Svar: ${ans} cm.`
      ]
    };
  } else {
    // Triangle Area
    const ans = (w * h) / 2;
    exerciseKey = `c5-tri-area-${w}-${h}`;
    
    return {
      id: `c5-tri-${Date.now()}`,
      key: exerciseKey,
      chapterId: '5', level,
      question: `Beräkna arean på triangeln med basen ${w} cm och höjden ${h} cm.`,
      type: ExerciseType.FILL_IN,
      answer: formatNum(ans),
      hints: ["Area = (basen · höjden) / 2"],
      explanation: `${w} · ${h} / 2 = ${formatNum(ans)} cm²`,
      visualType: 'GEOMETRY_TRIANGLE',
      visualData: { b: w, h },
      detailedSolution: [
        `1. Formeln för en triangels area är: (Basen · Höjden) / 2.`,
        `2. Basen = ${w} cm. Höjden = ${h} cm.`,
        `3. Multiplicera bas och höjd: ${w} · ${h} = ${w*h}.`,
        `4. Dividera med 2: ${w*h} / 2 = ${ans}.`,
        `5. Svar: ${formatNum(ans)} cm².`
      ]
    };
  }
};

// --- Chapter 6: Volym & Vikt ---
export const generateChapter6 = (level: Difficulty): Exercise => {
  // Guaranteed chance for word problem
  if (Math.random() < getWPProbability(level)) return generateWordProblem(level, '6');

  const unitType = Math.random() > 0.5 ? 'volume' : 'weight';
  let exerciseKey = '';
  
  if (unitType === 'volume') {
    // l, dl, cl, ml
    // 1 l = 10 dl = 100 cl = 1000 ml
    const val = randomInt(1, 10);
    const q = Math.random();
    
    if (q < 0.33) {
      // l to dl
      exerciseKey = `c6-vol-l-dl-${val}`;
      return {
        id: `c6-vol-${Date.now()}`,
        key: exerciseKey,
        chapterId: '6', level,
        question: `Hur många dl är ${val} liter?`,
        type: ExerciseType.FILL_IN,
        answer: (val * 10).toString(),
        hints: ["1 liter = 10 deciliter"],
        explanation: `${val} · 10 = ${val * 10} dl`,
        detailedSolution: [
          `1. 'deci' betyder tiondel. Det går 10 dl på 1 liter.`,
          `2. Vi ska omvandla ${val} liter till dl.`,
          `3. Multiplicera med 10: ${val} · 10.`,
          `4. Svar: ${val * 10} dl.`
        ]
      };
    } else if (q < 0.66) {
       // dl to cl
       exerciseKey = `c6-vol-dl-cl-${val}`;
       return {
        id: `c6-vol2-${Date.now()}`,
        key: exerciseKey,
        chapterId: '6', level,
        question: `Omvandla ${val} dl till cl.`,
        type: ExerciseType.FILL_IN,
        answer: (val * 10).toString(),
        hints: ["1 dl = 10 cl"],
        explanation: `${val} · 10 = ${val * 10} cl`,
        detailedSolution: [
          `1. Det går 10 centiliter (cl) på 1 deciliter (dl).`,
          `2. Vi har ${val} dl.`,
          `3. ${val} · 10 = ${val * 10}.`,
          `4. Svar: ${val * 10} cl.`
        ]
       };
    } else {
      // l to ml
       exerciseKey = `c6-vol-l-ml-${val}`;
       return {
        id: `c6-vol3-${Date.now()}`,
        key: exerciseKey,
        chapterId: '6', level,
        question: `Hur många ml ryms i ${val} liter?`,
        type: ExerciseType.FILL_IN,
        answer: (val * 1000).toString(),
        hints: ["Milli betyder tusendel.", "1 liter = 1000 ml"],
        explanation: `${val} liter är 1000 gånger större än en ml.`,
        detailedSolution: [
          `1. 'milli' betyder tusendel. Det går 1000 ml på 1 liter.`,
          `2. Multiplicera antalet liter med 1000.`,
          `3. ${val} · 1000 = ${val * 1000}.`,
          `4. Svar: ${val * 1000} ml.`
        ]
       };
    }
  } else {
    // kg, hg, g
    const val = randomInt(1, 50) / 10; // e.g. 1.5 kg
    exerciseKey = `c6-w-kg-g-${val}`;
    return {
      id: `c6-w-${Date.now()}`,
      key: exerciseKey,
      chapterId: '6', level,
      question: `Skriv ${formatNum(val)} kg som gram.`,
      type: ExerciseType.FILL_IN,
      answer: (val * 1000).toString(),
      hints: ["Kilo betyder tusen.", "1 kg = 1000 g"],
      explanation: `${val} · 1000 = ${val * 1000} g`,
      detailedSolution: [
        `1. 'Kilo' betyder tusen. 1 kg = 1000 gram.`,
        `2. Vi har ${formatNum(val)} kg.`,
        `3. Multiplicera med 1000: ${val} · 1000.`,
        `4. Svar: ${val * 1000} g.`
      ]
    };
  }
};

const generateExerciseInternal = (chapterId: string, level: Difficulty): Exercise => {
  switch (chapterId) {
    case '1': return generateChapter1(level);
    case '2': return generateChapter2(level);
    case '3': return generateChapter3(level);
    case '4': return generateChapter4(level);
    case '5': return generateChapter5(level);
    case '6': return generateChapter6(level);
    default: return generateChapter1(level);
  }
};

export const generateExercise = generateExerciseInternal;

// Wrapper to retry generation if key is seen
export const generateUniqueExercise = (chapterId: string, level: Difficulty, seenKeys: string[]): Exercise => {
  let ex: Exercise;
  let attempts = 0;
  const MAX_ATTEMPTS = 25;
  
  do {
    ex = generateExerciseInternal(chapterId, level);
    attempts++;
    // If we have a key and it's in seenKeys, try again.
    // If we've tried too many times, just accept it (avoid infinite loop).
  } while (ex.key && seenKeys.includes(ex.key) && attempts < MAX_ATTEMPTS);
  
  return ex;
};

export const generateDiagnosticTest = (): Exercise[] => {
  // Generate 3 questions from each chapter with varying difficulty
  const questions: Exercise[] = [];
  ['1', '2', '3', '4', '5', '6'].forEach(chapId => {
    questions.push(generateExercise(chapId, 1));
    questions.push(generateExercise(chapId, 5));
    questions.push(generateExercise(chapId, 8));
  });
  return questions.sort(() => Math.random() - 0.5);
};