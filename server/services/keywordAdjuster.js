/**
 * Module 2: Keyword Adjuster (NLP / Trích xuất & Phân loại Thực đơn)
 * Theo mục 3 & 4.7 báo cáo:
 * Sử dụng phương án 4: Regex & Dictionary Matching (Từ điển món ăn Việt Nam chuyên gia + chuẩn hóa lỗi dấu OCR).
 */

import { VIETNAMESE_FOODS } from '../data/vietnameseFoods.js';

// Các từ khóa tiêu đề / nhiễu thường xuất hiện trên bảng menu cơm văn phòng
const NOISE_LINE_PATTERNS = [
  /^(thực\s*đơn|menu|cơm\s*trưa|cơm\s*văn\s*phòng|cơm\s*bình\s*dân|hôm\s*nay|ngày\s*\d+|thứ\s*[2-7]|chủ\s*nhật)/i,
  /^(hotline|điện\s*thoại|sđt|zalo|địa\s*chỉ|ship|giao\s*hàng|miễn\s*phí|free\s*ship|wifi|pass)/i,
  /^(giá|đồng\s*giá|combo|suất|phần|kính\s*mời|chúc\s*quý\s*khách|ngon\s*miệng|xin\s*cảm\s*ơn)/i,
  /^(món\s*mặn|món\s*xào|món\s*rau|món\s*canh|canh\s*rau|đồ\s*uống|thức\s*uống|tráng\s*miệng|món\s*chính|món\s*phụ)\s*:?$/i,
  /^[\d\s.,kđvnđ\-/:+()]+$/i,
];

// Từ khóa nhận diện nhóm món khi món chưa có sẵn trong từ điển
const CATEGORY_KEYWORDS = {
  mon_canh: ['canh', 'súp', 'sup', 'lẩu', 'lau'],
  mon_xao: [
    'rau',
    'xào',
    'xao',
    'luộc',
    'luoc',
    'cải',
    'cai',
    'bông cải',
    'đậu que',
    'đậu bắp',
    'salad',
    'gỏi',
    'goi',
    'dưa',
    'dua',
    'khổ qua xào',
    'bầu xào',
    'mướp',
    'giá hẹ',
    'nấm',
    'cà tím',
    'su su',
  ],
  do_uong: [
    'trà',
    'tra',
    'nước',
    'nuoc',
    'cà phê',
    'ca phe',
    'cafe',
    'coca',
    'pepsi',
    'sting',
    'sữa',
    'sua',
    'cam ép',
    'sinh tố',
    'trái cây',
    'cơm trắng',
    'cơm gạo lứt',
    'cơm thêm',
    'cơm chiên',
    'bạc xỉu',
  ],
  mon_man: [
    'thịt',
    'thit',
    'gà',
    'ga',
    'cá',
    'ca',
    'sườn',
    'suon',
    'bò',
    'bo',
    'tôm',
    'tom',
    'mực',
    'muc',
    'trứng',
    'trung',
    'đậu hũ',
    'đậu phụ',
    'chả',
    'cha',
    'vịt',
    'vit',
    'heo',
    'kho',
    'chiên',
    'rán',
    'nướng',
    'ram',
    'hấp',
    'lạp xưởng',
    'mắm chưng',
    'bì',
    'ức gà',
  ],
};

/**
 * Chuẩn hóa chuỗi tiếng Việt để so khớp không dấu (xử lý lỗi mất dấu / nhầm dấu của OCR)
 */
export function stripVietnameseTones(str = '') {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Làm sạch một dòng text thô từ OCR: bỏ số thứ tự, giá tiền, ký tự trang trí
 */
function cleanRawSegment(segment) {
  let cleaned = segment
    .normalize('NFC')
    // Bỏ giá tiền kiểu: 35k, 35.000đ, 35,000 VND, 35000d, 40K
    .replace(/\b\d{1,3}([.,]\d{3})+\s*(đ|d|vnd|vnđ)?\b/gi, ' ')
    .replace(/\b\d{2,3}\s*k\b/gi, ' ')
    .replace(/\b\d{4,6}\s*(đ|d|vnd|vnđ)?\b/gi, ' ')
    // Bỏ số thứ tự đầu dòng: "1.", "01)", "- ", "• ", "* "
    .replace(/^\s*(\d{1,2}\s*[.):\-]+|[•\-–—*+►▪➤]+)\s*/g, '')
    // Bỏ dấu chấm nối tới giá tiền: "Thịt kho tàu ........"
    .replace(/[.·_…]{2,}/g, ' ')
    // Bỏ dấu ngoặc ghi chú giá hoặc đơn vị thừa ở cuối
    .replace(/\([^)]*\d+[^)]*\)/g, ' ')
    // Bỏ ký tự đặc biệt thừa ở đầu/cuối
    .replace(/^[^a-zA-ZÀ-ỹ]+|[^a-zA-ZÀ-ỹ]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned;
}

/**
 * Tính độ tương đồng giữa 2 cụm từ (Dice coefficient trên bigrams + tỷ lệ khớp từ)
 */
function tokenSimilarity(aNorm, bNorm) {
  if (!aNorm || !bNorm) return 0;
  if (aNorm === bNorm) return 1;
  if (aNorm.includes(bNorm) || bNorm.includes(aNorm)) {
    const shorter = Math.min(aNorm.length, bNorm.length);
    const longer = Math.max(aNorm.length, bNorm.length);
    return shorter / longer >= 0.65 ? 0.88 : 0.72;
  }

  const aWords = new Set(aNorm.split(' ').filter((w) => w.length > 1));
  const bWords = new Set(bNorm.split(' ').filter((w) => w.length > 1));
  if (!aWords.size || !bWords.size) return 0;

  let overlap = 0;
  for (const w of aWords) {
    if (bWords.has(w)) overlap++;
  }
  return (2 * overlap) / (aWords.size + bWords.size);
}

// Xây dựng chỉ mục từ điển món ăn đã chuẩn hóa
const FOOD_INDEX = VIETNAMESE_FOODS.map((food) => {
  const candidates = [food.name, ...(food.aliases || [])].map((term) => ({
    raw: term,
    norm: stripVietnameseTones(term),
  }));
  return { food, candidates };
});

/**
 * Đối chiếu một cụm ứng viên với Từ điển món ăn Việt Nam
 */
export function matchFoodDictionary(candidateText) {
  const norm = stripVietnameseTones(candidateText);
  if (!norm || norm.length < 3) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const entry of FOOD_INDEX) {
    for (const term of entry.candidates) {
      const score = tokenSimilarity(norm, term.norm);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry.food;
      }
    }
  }

  if (bestScore >= 0.7) {
    return { food: bestMatch, confidence: Math.round(bestScore * 100) };
  }
  return null;
}

function hasWholePhrase(normText, phrase) {
  const normPhrase = stripVietnameseTones(phrase);
  if (!normPhrase) return false;
  return ` ${normText} `.includes(` ${normPhrase} `);
}

/**
 * Đoán phân loại món ăn dựa trên từ khóa nếu món chưa nằm trong từ điển
 */
export function inferCategory(dishName) {
  const norm = stripVietnameseTones(dishName);

  // Bỏ qua ngay các món đặc trưng quán cà phê / trà sữa không thuộc thực đơn cơm trưa
  if (CAFE_DRINK_SIGNALS.some((kw) => hasWholePhrase(norm, kw))) {
    return 'do_uong';
  }

  for (const kw of CATEGORY_KEYWORDS.mon_canh) {
    if (norm.startsWith(`${stripVietnameseTones(kw)} `) || norm === stripVietnameseTones(kw)) {
      return 'mon_canh';
    }
  }
  for (const kw of CATEGORY_KEYWORDS.do_uong) {
    if (hasWholePhrase(norm, kw)) {
      return 'do_uong';
    }
  }
  // Kiểm tra món mặn trước món xào đối với "gà xào sả ớt", "bò xào hành tây", "mực xào"...
  const hasMeatOrSeafood = [
    'thit',
    'ga',
    'ca',
    'suon',
    'bo',
    'tom',
    'muc',
    'trung',
    'cha',
    'vit',
    'heo',
    'lap xuong',
    'mam chung',
    'dau hu nhoi',
  ].some((k) => hasWholePhrase(norm, k));

  if (
    hasMeatOrSeafood &&
    !hasWholePhrase(norm, 'rau') &&
    !hasWholePhrase(norm, 'kho qua xao') &&
    !hasWholePhrase(norm, 'bau xao')
  ) {
    return 'mon_man';
  }

  for (const kw of CATEGORY_KEYWORDS.mon_xao) {
    if (hasWholePhrase(norm, kw)) {
      return 'mon_xao';
    }
  }
  for (const kw of CATEGORY_KEYWORDS.mon_man) {
    if (hasWholePhrase(norm, kw)) {
      return 'mon_man';
    }
  }
  return null;
}

function capitalizeDish(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Keyword Adjuster chính: Regex + Từ điển món ăn Việt Nam chuyên gia
 */
export function extractKeywordsWithDictionary(rawText = '') {
  const startTime = Date.now();
  const lines = rawText.normalize('NFC').split(/\r?\n/);

  // Tách thêm trường hợp 1 dòng có nhiều món ngăn cách bởi "|", "/", "•", ";" hoặc khoảng trắng dài (bảng 2 cột)
  const rawSegments = [];
  for (const line of lines) {
    const parts = line
      .split(/\t+|\s{3,}|[|;/•]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    rawSegments.push(...parts);
  }

  const seenNorm = new Set();
  const extractedDishes = [];
  const filteredNoise = [];

  // Bước 1: Quét từng dòng/đoạn đã làm sạch
  for (const rawSeg of rawSegments) {
    const cleaned = cleanRawSegment(rawSeg);
    if (!cleaned || cleaned.length < 3 || cleaned.length > 65) {
      if (rawSeg.trim()) filteredNoise.push(rawSeg.trim());
      continue;
    }

    const isNoise = NOISE_LINE_PATTERNS.some((pattern) => pattern.test(cleaned));
    if (isNoise) {
      filteredNoise.push(rawSeg.trim());
      continue;
    }

    const dictMatch = matchFoodDictionary(cleaned);
    if (dictMatch) {
      const key = stripVietnameseTones(dictMatch.food.name);
      if (!seenNorm.has(key)) {
        seenNorm.add(key);
        extractedDishes.push({
          rawText: rawSeg.trim(),
          name: dictMatch.food.name,
          category: dictMatch.food.category,
          matchedFromDictionary: true,
          confidence: dictMatch.confidence,
        });
      }
      continue;
    }

    // Nếu không khớp nguyên dòng, thử xem dòng đó có chứa tên món ăn hợp lệ (theo từ khóa ẩm thực) không
    const guessedCategory = inferCategory(cleaned);
    if (guessedCategory) {
      const key = stripVietnameseTones(cleaned);
      if (!seenNorm.has(key)) {
        seenNorm.add(key);
        extractedDishes.push({
          rawText: rawSeg.trim(),
          name: capitalizeDish(cleaned),
          category: guessedCategory,
          matchedFromDictionary: false,
          confidence: 74,
        });
      }
    } else {
      filteredNoise.push(rawSeg.trim());
    }
  }

  // Bước 2: Quét bổ sung toàn văn bản (phòng trường hợp OCR dính liền nhiều món trên cùng 1 dòng)
  if (extractedDishes.length < 3 && rawText.trim().length > 10) {
    const fullNorm = ` ${stripVietnameseTones(rawText)} `;
    for (const entry of FOOD_INDEX) {
      const key = stripVietnameseTones(entry.food.name);
      if (seenNorm.has(key)) continue;
      for (const term of entry.candidates) {
        if (term.norm.length >= 6 && fullNorm.includes(` ${term.norm} `)) {
          seenNorm.add(key);
          extractedDishes.push({
            rawText: term.raw,
            name: entry.food.name,
            category: entry.food.category,
            matchedFromDictionary: true,
            confidence: 90,
          });
          break;
        }
      }
    }
  }

  return {
    method: 'Regex & Từ điển món ăn Việt Nam',
    elapsedMs: Date.now() - startTime,
    dishes: extractedDishes,
    filteredNoise: filteredNoise.slice(0, 20),
    stats: {
      totalSegments: rawSegments.length,
      extractedCount: extractedDishes.length,
      noiseRemovedCount: filteredNoise.length,
    },
    domainCheck: validateLunchMenuDomain(rawText, extractedDishes, rawSegments.length),
  };
}

const CAFE_DRINK_SIGNALS = [
  'tra sua',
  'tran chau',
  'macchiato',
  'latte',
  'cappuccino',
  'espresso',
  'americano',
  'matcha',
  'milk tea',
  'topping',
  'da xay',
  'freeze',
  'smoothie',
  'frappuccino',
  'cold brew',
];

const BAR_ALCOHOL_SIGNALS = [
  'cocktail',
  'mocktail',
  'whisky',
  'whiskey',
  'vodka',
  'tequila',
  'mojito',
  'margarita',
  'negroni',
  'martini',
  'gin',
  'rum',
  'hennessy',
  'chivas',
  'johnnie walker',
  'jagermeister',
  'heineken',
  'tiger',
  'strongbow',
  'soju',
  'shisha',
  'happy hour',
  'bia tuoi',
  'bia chai',
  'bia lon',
  'bia',
  'beer',
  'ruou vang',
  'ruou manh',
  'ruou',
  'wine',
  'champagne',
  'prosecco',
  'cider',
  'spirits',
  'liquor',
  'shot',
  'bar',
  'pub',
  'lounge',
  'nightclub',
];

const NON_FOOD_DOC_SIGNALS = [
  'cong hoa xa hoi',
  'doc lap tu do',
  'can cuoc cong dan',
  'chung minh nhan dan',
  'giay phep lai xe',
  'hoa don gia tri gia tang',
  'ma so thue',
  'bai tap',
  'chuong 1',
  'muc luc',
];

/**
 * Kiểm tra văn bản / ảnh đầu vào có thuộc đúng domain "Thực đơn cơm trưa / cơm văn phòng" không
 */
export function validateLunchMenuDomain(rawText = '', dishes = [], totalSegments = 0) {
  const normFull = stripVietnameseTones(rawText);

  const mainCount = dishes.filter((d) => d.category === 'mon_man').length;
  const veggieCount = dishes.filter((d) => d.category === 'mon_xao').length;
  const soupCount = dishes.filter((d) => d.category === 'mon_canh').length;
  const drinkCount = dishes.filter((d) => d.category === 'do_uong').length;
  const lunchFoodCount = mainCount + veggieCount + soupCount;

  const cafeHits = CAFE_DRINK_SIGNALS.filter((kw) => hasWholePhrase(normFull, kw)).length;
  const barHits = BAR_ALCOHOL_SIGNALS.filter((kw) => hasWholePhrase(normFull, kw)).length;
  const nonFoodDocHits = NON_FOOD_DOC_SIGNALS.filter((kw) => hasWholePhrase(normFull, kw)).length;

  // Trường hợp 1: Văn bản hành chính / tài liệu học tập không phải thực đơn
  if (nonFoodDocHits >= 2 && lunchFoodCount < 2) {
    return {
      isValid: false,
      level: 'invalid',
      detectedType: 'document',
      message:
        'Ảnh tải lên giống tài liệu hoặc giấy tờ hơn là bảng thực đơn cơm trưa. Vui lòng chọn ảnh chụp bảng menu món ăn.',
    };
  }

  // Trường hợp 2: Thực đơn quán bar / pub / rượu bia (kể cả khi có kèm 1-2 món nhậu/ăn vặt)
  if (barHits >= 2 && (lunchFoodCount <= 2 || barHits >= lunchFoodCount)) {
    return {
      isValid: false,
      level: 'invalid',
      detectedType: 'bar_menu',
      message:
        'Đây là thực đơn quán bar / đồ uống có cồn, không thuộc phạm vi thực đơn cơm trưa văn phòng (món mặn, món xào, món canh).',
    };
  }

  // Trường hợp 3: Thực đơn quán cà phê / trà sữa / đồ uống
  if (
    (lunchFoodCount === 0 && (drinkCount > 0 || cafeHits >= 2)) ||
    (cafeHits >= 2 && cafeHits >= lunchFoodCount)
  ) {
    return {
      isValid: false,
      level: 'invalid',
      detectedType: 'beverage_menu',
      message:
        'Đây là thực đơn đồ uống / quán cà phê, không thuộc phạm vi thực đơn cơm trưa văn phòng (món mặn, món xào, món canh).',
    };
  }

  // Trường hợp 4: Không trích xuất được món ăn nào
  if (dishes.length === 0) {
    return {
      isValid: false,
      level: 'invalid',
      detectedType: 'unknown',
      message:
        'Không tìm thấy món ăn cơm trưa nào trong ảnh. Hãy đảm bảo ảnh đúng là thực đơn món ăn và chữ đủ rõ nét.',
    };
  }

  // Trường hợp 5: Quá ít món cơm trưa so với tổng nội dung (cảnh báo nhẹ)
  if (lunchFoodCount === 0 || (dishes.length === 1 && totalSegments >= 6)) {
    return {
      isValid: true,
      level: 'warning',
      detectedType: 'uncertain',
      message:
        'Hệ thống chỉ nhận diện được rất ít món cơm trưa trong ảnh này. Hãy kiểm tra lại ảnh gốc hoặc bổ sung thêm tên món nếu thiếu.',
    };
  }

  return {
    isValid: true,
    level: 'valid',
    detectedType: 'lunch_menu',
    message: 'Thực đơn cơm trưa hợp lệ',
  };
}
