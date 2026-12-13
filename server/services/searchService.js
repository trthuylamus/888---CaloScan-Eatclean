/**
 * Module 3: Search Engine & Nutrition Lookup
 * Theo mục 1 báo cáo & quy trình Project 2:
 * - Tự động khởi tạo truy vấn tra cứu: "calo trong 1 suất [Tên món]" & "dinh dưỡng [Tên món]"
 * - Nếu bật ENABLE_GOOGLE_SEARCH=true và có Google Custom Search API key + CX: gọi Google Search API để lấy snippet & parse calo
 *   (Google đã ngừng cấp Custom Search JSON API cho dự án mới và đóng hẳn từ 1/1/2027; lỗi 403 được báo thành cảnh báo)
 * - Kết hợp CSDL dinh dưỡng món ăn Việt Nam + bộ ước lượng dinh dưỡng theo phương pháp chế biến để đảm bảo
 *   mọi món ăn đều trả về đủ Calo, Protein, Carb, Fat, điểm Eat Clean và link Google Search xác thực.
 */

import { getEatCleanLabel } from '../data/vietnameseFoods.js';
import { matchFoodDictionary, stripVietnameseTones } from './keywordAdjuster.js';

/**
 * Tạo các truy vấn tra cứu chuẩn theo báo cáo
 */
export function buildSearchQueries(dishName) {
  const cleanName = dishName.trim();
  const caloQuery = `calo trong 1 suất ${cleanName}`;
  const nutritionQuery = `dinh dưỡng ${cleanName}`;
  return {
    caloQuery,
    nutritionQuery,
    googleCaloUrl: `https://www.google.com/search?q=${encodeURIComponent(caloQuery)}`,
    googleNutritionUrl: `https://www.google.com/search?q=${encodeURIComponent(nutritionQuery)}`,
  };
}

/**
 * Gọi Google Custom Search API nếu người dùng cung cấp API key + CX
 */
async function queryGoogleCustomSearch(query, apiKey, cx) {
  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('cx', cx);
  url.searchParams.set('q', query);
  url.searchParams.set('num', '3');
  url.searchParams.set('hl', 'vi');

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    // Ghi log lỗi Google (không in API key) và phân loại nguyên nhân (403 / quota / key sai)
    let reason = '';
    let message = '';
    try {
      const e = (await res.json())?.error || {};
      reason = e.details?.[0]?.reason || e.errors?.[0]?.reason || e.status || '';
      message = e.message || '';
    } catch {
      message = '(no JSON body)';
    }
    console.warn(`[Google CSE] HTTP ${res.status} ${reason}: ${message}`);

    let errorCode = 'GOOGLE_ERROR';
    if (res.status === 403 && /does not have the access/i.test(message)) errorCode = 'GOOGLE_NO_ACCESS';
    else if (res.status === 403 && /quota|limit/i.test(`${message} ${reason}`)) errorCode = 'GOOGLE_QUOTA';
    else if (res.status === 403) errorCode = 'GOOGLE_FORBIDDEN';
    else if (res.status === 429) errorCode = 'GOOGLE_QUOTA';
    else if (res.status === 400 && /API_KEY_INVALID/.test(reason)) errorCode = 'GOOGLE_KEY_INVALID';

    return { items: [], parsedCalories: null, errorCode, httpStatus: res.status };
  }

  const data = await res.json();
  const items = (data.items || []).map((item) => ({
    title: item.title,
    link: item.link,
    snippet: item.snippet || '',
  }));

  // Thử trích xuất số calo từ snippet nếu có (vd: "350 kcal", "280 calo")
  let parsedCalories = null;
  for (const item of items) {
    const match = item.snippet.match(/(\d{2,4})\s*(kcal|calo|calories)/i);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val >= 20 && val <= 1500) {
        parsedCalories = val;
        break;
      }
    }
  }

  return { items, parsedCalories };
}

/**
 * Ước lượng dinh dưỡng thông minh cho món ăn chưa nằm trong từ điển (dựa trên nhóm món & phương pháp nấu)
 */
function estimateNutrition(dishName, category) {
  const norm = stripVietnameseTones(dishName);

  // Điều chỉnh theo phương pháp chế biến
  const isFried = /(chien|ran|quay|gion|xu)/.test(norm);
  const isSteamedOrBoiled = /(luoc|hap|nuong|ap chao|salad|goi)/.test(norm);
  const isBraised = /(kho|ram|sot|rim)/.test(norm);
  const isSeafoodOrChicken = /(ga|ca |tom|muc|uc ga)/.test(norm);
  const isBeef = /\bbo\b/.test(norm);

  if (category === 'mon_canh') {
    const calories = norm.includes('suon') || norm.includes('xuong') ? 165 : 105;
    return {
      calories,
      protein: 8,
      carbs: 9,
      fat: norm.includes('suon') ? 6 : 3,
      eatCleanScore: 9,
      serving: '1 chén lớn (ước lượng)',
      tip: 'Món canh ít dầu mỡ, nên ăn trước khi dùng cơm để nhanh no và kiểm soát lượng calo.',
    };
  }

  if (category === 'mon_xao') {
    if (isSteamedOrBoiled) {
      return {
        calories: 75,
        protein: 3,
        carbs: 11,
        fat: 1,
        eatCleanScore: 9,
        serving: '1 đĩa vừa (ước lượng)',
        tip: 'Rau củ luộc/hấp cực kỳ ít calo và giàu chất xơ, chuẩn thực đơn Eat Clean.',
      };
    }
    return {
      calories: 135,
      protein: 5,
      carbs: 10,
      fat: 8,
      eatCleanScore: 7,
      serving: '1 đĩa vừa (ước lượng)',
      tip: 'Giàu chất xơ; hạn chế phần nước dầu đọng ở đáy đĩa để giảm chất béo.',
    };
  }

  if (category === 'do_uong') {
    const isSweet = /(sua|duong|ngot|tac|chanh|sinh to|tra sua)/.test(norm);
    return {
      calories: isSweet ? 145 : 35,
      protein: 1,
      carbs: isSweet ? 32 : 7,
      fat: 1,
      eatCleanScore: isSweet ? 4 : 8,
      serving: '1 ly / phần (ước lượng)',
      tip: isSweet
        ? 'Thức uống có đường dễ làm vượt ngưỡng calo; nên chọn ít đường hoặc trà đá.'
        : 'Ít năng lượng, phù hợp dùng kèm bữa trưa Eat Clean.',
    };
  }

  // Mặc định: món mặn
  let calories = 280;
  let protein = 22;
  let carbs = 9;
  let fat = 17;
  let eatCleanScore = 6;
  let tip = 'Nguồn đạm chính cho bữa trưa; kết hợp thêm rau xanh và canh để cân bằng dinh dưỡng.';

  if (isFried) {
    calories = 375;
    fat = 25;
    carbs = 14;
    eatCleanScore = 4;
    tip = 'Món chiên/rán chứa nhiều dầu mỡ; ăn lượng vừa phải và kèm nhiều rau luộc.';
  } else if (isSteamedOrBoiled) {
    calories = isSeafoodOrChicken ? 195 : 230;
    protein = 26;
    carbs = 3;
    fat = 8;
    eatCleanScore = 9;
    tip = 'Chế biến hấp/luộc/áp chảo giữ được đạm sạch và ít béo — rất tốt cho Eat Clean.';
  } else if (isBraised) {
    calories = isSeafoodOrChicken ? 260 : 320;
    protein = 23;
    carbs = 10;
    fat = isSeafoodOrChicken ? 13 : 20;
    eatCleanScore = isSeafoodOrChicken ? 7 : 5;
    tip = 'Món kho/rim thường đậm vị; hạn chế chan nhiều nước kho để kiểm soát muối và đường.';
  } else if (isBeef) {
    calories = 270;
    protein = 25;
    carbs = 8;
    fat = 14;
    eatCleanScore = 8;
    tip = 'Thịt bò giàu đạm và sắt, hỗ trợ tốt cho người làm việc cường độ cao hoặc tập gym.';
  }

  return {
    calories,
    protein,
    carbs,
    fat,
    eatCleanScore,
    serving: '1 suất (ước lượng)',
    tip,
  };
}

/**
 * Tra cứu dinh dưỡng cho toàn bộ danh sách món đã trích xuất
 */
export async function lookupNutritionForDishes(dishes, options = {}) {
  const startTime = Date.now();
  const googleApiKey = (options.googleApiKey || process.env.GOOGLE_SEARCH_API_KEY || '').trim();
  const googleCx = (options.googleCx || process.env.GOOGLE_SEARCH_CX || '').trim();
  // Google Custom Search JSON API đã ngừng cấp cho dự án mới và đóng hẳn từ 1/1/2027,
  // nên chỉ gọi khi bật rõ ràng ENABLE_GOOGLE_SEARCH=true
  let useGoogleApi = isGoogleSearchEnabled() && Boolean(googleApiKey && googleCx);
  let googleWarning = null;
  const preflightResults = new Map();

  // Kiểm tra Google một lần với món đầu tiên trước khi chạy song song,
  // để thực đơn nhiều món không tạo ra hàng loạt lượt gọi lỗi 403
  if (useGoogleApi && dishes.length > 0) {
    const firstQuery = buildSearchQueries(dishes[0].name).caloQuery;
    let gRes;
    try {
      gRes = await queryGoogleCustomSearch(firstQuery, googleApiKey, googleCx);
    } catch (err) {
      gRes = { items: [], parsedCalories: null, errorCode: 'GOOGLE_ERROR', httpStatus: err.name || 'network' };
      console.warn(`[Google CSE] request failed: ${err.message}`);
    }
    if (gRes.errorCode) {
      useGoogleApi = false;
      googleWarning = GOOGLE_WARNINGS[gRes.errorCode] || `Google Search lỗi (${gRes.httpStatus}). Đang dùng CSDL nội bộ.`;
    } else {
      preflightResults.set(firstQuery, gRes);
    }
  }

  const enriched = await Promise.all(
    dishes.map(async (dish, index) => {
      const queries = buildSearchQueries(dish.name);
      const dictMatch = matchFoodDictionary(dish.name);

      let nutrition;
      let source = 'CSDL Dinh dưỡng Món Việt';

      if (dictMatch) {
        const f = dictMatch.food;
        nutrition = {
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          eatCleanScore: f.eatCleanScore,
          serving: f.serving,
          tip: f.tip,
        };
      } else {
        nutrition = estimateNutrition(dish.name, dish.category);
        source = 'Ước lượng dinh dưỡng thông minh';
      }

      let webSnippets = [];
      if (useGoogleApi) {
        try {
          const gRes =
            preflightResults.get(queries.caloQuery) ||
            (await queryGoogleCustomSearch(queries.caloQuery, googleApiKey, googleCx));
          if (gRes.errorCode && !googleWarning) {
            googleWarning = GOOGLE_WARNINGS[gRes.errorCode] || `Google Search lỗi (${gRes.httpStatus}). Đang dùng CSDL nội bộ.`;
          }
          if (gRes.items.length > 0) {
            webSnippets = gRes.items;
            source = dictMatch
              ? 'Google Search API + CSDL Dinh dưỡng'
              : 'Google Custom Search API';
            if (!dictMatch && gRes.parsedCalories) {
              nutrition.calories = gRes.parsedCalories;
            }
          }
        } catch {
          // Giữ nguyên dữ liệu từ CSDL nếu Google API gặp giới hạn quota
        }
      }

      const eatCleanBadge = getEatCleanLabel(nutrition.eatCleanScore);

      return {
        id: `dish-${index + 1}`,
        name: dish.name,
        rawText: dish.rawText,
        category: dish.category,
        confidence: dish.confidence,
        matchedFromDictionary: dish.matchedFromDictionary,
        ...nutrition,
        eatCleanLabel: eatCleanBadge.label,
        eatCleanTone: eatCleanBadge.tone,
        queries,
        webSnippets,
        source,
      };
    })
  );

  return {
    searchEngine:
      useGoogleApi && !googleWarning
        ? 'Google Custom Search API + CSDL Dinh dưỡng Món Việt'
        : 'CSDL Dinh dưỡng Món Việt',
    warning: googleWarning,
    elapsedMs: Date.now() - startTime,
    dishes: enriched,
  };
}

const GOOGLE_WARNINGS = {
  GOOGLE_NO_ACCESS:
    'Google Search không khả dụng (403: dự án không có quyền dùng Custom Search JSON API). Đang dùng CSDL nội bộ.',
  GOOGLE_QUOTA: 'Google Search đã hết hạn mức truy vấn. Đang dùng CSDL nội bộ.',
  GOOGLE_FORBIDDEN: 'Google Search từ chối truy cập (403). Đang dùng CSDL nội bộ.',
  GOOGLE_KEY_INVALID: 'Google API key không hợp lệ (400). Đang dùng CSDL nội bộ.',
};

export function isGoogleSearchEnabled() {
  return String(process.env.ENABLE_GOOGLE_SEARCH || '').toLowerCase() === 'true';
}
