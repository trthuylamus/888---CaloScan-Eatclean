import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { extractTextWithOcrSpace } from './services/ocrService.js';
import { extractKeywordsWithDictionary } from './services/keywordAdjuster.js';
import { lookupNutritionForDishes, isGoogleSearchEnabled } from './services/searchService.js';
import { buildEatCleanRecommendation, DIET_GOALS } from './services/advisorService.js';
import { CATEGORY_META } from './data/vietnameseFoods.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Luôn đọc file .env ở thư mục gốc dự án, dù server được khởi động từ thư mục nào
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Cấu hình multer lưu ảnh tạm trên RAM (tối đa 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Vui lòng chỉ tải lên tệp hình ảnh (JPG, PNG, WEBP).'));
    }
    cb(null, true);
  },
});

/**
 * GET /api/health
 * Kiểm tra trạng thái server & cấu hình API key từ .env
 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    project: 'CaloScan EatClean — Hệ thống tìm kiếm Calo & gợi ý thực đơn Eat Clean',
    configuredKeys: {
      ocrSpace: Boolean(process.env.OCR_SPACE_API_KEY),
      googleSearch: Boolean(process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_CX),
    },
    // Google Custom Search chỉ chạy khi ENABLE_GOOGLE_SEARCH=true (API đóng từ 1/1/2027)
    googleSearchEnabled: isGoogleSearchEnabled(),
    categories: CATEGORY_META,
    dietGoals: DIET_GOALS,
  });
});

/**
 * POST /api/pipeline/scan
 * Chạy toàn bộ quy trình end-to-end:
 * Ảnh đầu vào → OCR (OCR.space Engine 2) → Keyword Adjuster → Search Engine & Dinh dưỡng → Eat Clean Advisor
 */
app.post('/api/pipeline/scan', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Chưa nhận được ảnh chụp thực đơn.' });
    }

    const {
      goal = 'eat_clean',
      targetCalories = null,
      ocrApiKey = '',
      googleApiKey = '',
      googleCx = '',
    } = req.body || {};

    // Bước 1: OCR bằng OCR.space (OCREngine 2)
    const ocrResult = await extractTextWithOcrSpace({
      fileBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      fileName: req.file.originalname,
      apiKey: ocrApiKey,
    });

    if (!ocrResult.rawText) {
      return res.status(422).json({
        error: 'OCR.space không phát hiện được văn bản trong ảnh. Hãy thử ảnh rõ nét hơn hoặc nhập/chỉnh sửa văn bản thủ công.',
        ocr: ocrResult,
      });
    }

    // Bước 2: Keyword Adjuster (Regex & Từ điển món ăn Việt Nam - Phương án 4)
    const keywordResult = extractKeywordsWithDictionary(ocrResult.rawText);

    // Kiểm tra ảnh có đúng domain thực đơn bữa trưa không
    if (keywordResult.domainCheck && !keywordResult.domainCheck.isValid) {
      return res.status(422).json({
        error: keywordResult.domainCheck.message,
        code: 'INVALID_DOMAIN',
        domainCheck: keywordResult.domainCheck,
        ocr: ocrResult,
      });
    }

    // Bước 3: Search Engine & Tra cứu dinh dưỡng
    const searchResult = await lookupNutritionForDishes(keywordResult.dishes, {
      googleApiKey,
      googleCx,
    });

    // Bước 4: Tư vấn Eat Clean & Gợi ý combo
    const recommendation = buildEatCleanRecommendation(searchResult.dishes, goal, targetCalories);

    res.json({
      ocr: ocrResult,
      domainCheck: keywordResult.domainCheck,
      keywordAdjuster: {
        method: keywordResult.method,
        elapsedMs: keywordResult.elapsedMs,
        stats: keywordResult.stats,
        filteredNoise: keywordResult.filteredNoise,
      },
      search: {
        engine: searchResult.searchEngine,
        elapsedMs: searchResult.elapsedMs,
        warning: searchResult.warning || null,
      },
      dishes: searchResult.dishes,
      recommendation,
    });
  } catch (err) {
    console.error('[Pipeline Scan Error]', err);
    res.status(500).json({ error: err.message || 'Đã xảy ra lỗi khi phân tích thực đơn.' });
  }
});

/**
 * POST /api/pipeline/analyze-text
 * Cho phép chạy lại từ Bước 2 (Keyword Adjuster → Search → Eat Clean Advisor)
 * khi người dùng chỉnh sửa văn bản OCR thô hoặc dán trực tiếp text thực đơn.
 */
app.post('/api/pipeline/analyze-text', async (req, res) => {
  try {
    const {
      rawText = '',
      goal = 'eat_clean',
      targetCalories = null,
      googleApiKey = '',
      googleCx = '',
    } = req.body || {};

    if (!rawText.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập hoặc trích xuất văn bản thực đơn trước.' });
    }

    const keywordResult = extractKeywordsWithDictionary(rawText);

    if (keywordResult.domainCheck && !keywordResult.domainCheck.isValid) {
      return res.status(422).json({
        error: keywordResult.domainCheck.message,
        code: 'INVALID_DOMAIN',
        domainCheck: keywordResult.domainCheck,
      });
    }

    const searchResult = await lookupNutritionForDishes(keywordResult.dishes, {
      googleApiKey,
      googleCx,
    });

    const recommendation = buildEatCleanRecommendation(searchResult.dishes, goal, targetCalories);

    res.json({
      domainCheck: keywordResult.domainCheck,
      keywordAdjuster: {
        method: keywordResult.method,
        elapsedMs: keywordResult.elapsedMs,
        stats: keywordResult.stats,
        filteredNoise: keywordResult.filteredNoise,
      },
      search: {
        engine: searchResult.searchEngine,
        elapsedMs: searchResult.elapsedMs,
        warning: searchResult.warning || null,
      },
      dishes: searchResult.dishes,
      recommendation,
    });
  } catch (err) {
    console.error('[Analyze Text Error]', err);
    res.status(500).json({ error: err.message || 'Lỗi khi xử lý văn bản thực đơn.' });
  }
});

/**
 * POST /api/advisor/recommend
 * Tính lại gợi ý combo khi người dùng đổi chế độ ăn (Eat Clean / Giảm cân / Gym / Keto)
 */
app.post('/api/advisor/recommend', (req, res) => {
  const { dishes = [], goal = 'eat_clean', targetCalories = null } = req.body || {};
  const recommendation = buildEatCleanRecommendation(dishes, goal, targetCalories);
  res.json({ recommendation });
});

// Phục vụ bản build production của frontend nếu đã chạy `npm run build`
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Xử lý lỗi multer
app.use((err, _req, res, _next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'Yêu cầu không hợp lệ.' });
  }
});

app.listen(PORT, () => {
  console.log(`CaloScan API Server đang chạy tại http://localhost:${PORT}`);
});
