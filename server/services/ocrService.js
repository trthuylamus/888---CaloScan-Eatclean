/**
 * Module 1: OCR Service (Optical Character Recognition)
 * Theo kết luận mục 4.6 & 4.7 báo cáo:
 * Sử dụng OCR.space Cloud REST API với OCREngine=2 (tối ưu cho tiếng Việt & ảnh menu nhiều cột).
 */

const OCR_SPACE_ENDPOINT = 'https://api.ocr.space/parse/image';

export async function extractTextWithOcrSpace({ fileBuffer, mimeType, fileName, apiKey }) {
  const startTime = Date.now();
  const effectiveKey = (apiKey && apiKey.trim()) || process.env.OCR_SPACE_API_KEY || 'helloworld';
  const isDemoKey = effectiveKey === 'helloworld';

  const base64Data = `data:${mimeType || 'image/jpeg'};base64,${fileBuffer.toString('base64')}`;

  const formData = new FormData();
  formData.append('base64Image', base64Data);
  formData.append('OCREngine', '2'); // Engine 2: tự động nhận diện tốt tiếng Việt có dấu (Báo cáo mục 4.2 & 4.7)
  formData.append('isTable', 'true'); // Giữ cấu trúc dòng/cột của bảng menu
  formData.append('scale', 'true'); // Phóng to ảnh mờ / chữ nhỏ để tăng độ chính xác
  formData.append('detectOrientation', 'true');
  if (fileName) {
    formData.append('filetype', getFileType(mimeType, fileName));
  }

  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(OCR_SPACE_ENDPOINT, {
        method: 'POST',
        headers: {
          apikey: effectiveKey,
        },
        body: formData,
        signal: AbortSignal.timeout(30000),
      });
    } catch (err) {
      throw new Error(
        `Không thể kết nối tới OCR.space API (${err.message}). Vui lòng kiểm tra kết nối mạng hoặc thử lại.`
      );
    }

    if (response.status === 429 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    break;
  }

  if (response.status === 429) {
    throw new Error(
      isDemoKey
        ? 'OCR.space báo quá tải lượt dùng chung (HTTP 429). Hãy đăng ký API Key miễn phí cá nhân tại ocr.space/ocrapi/freekey rồi dán vào nút Cài đặt (góc trên bên phải).'
        : 'API Key OCR.space của bạn đang vượt giới hạn tốc độ gọi (HTTP 429). Vui lòng đợi vài giây rồi thử lại.'
    );
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    console.warn(`[OCR.space] HTTP ${response.status} (demoKey=${isDemoKey}): ${bodyText.slice(0, 300)}`);

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        isDemoKey
          ? 'Key demo OCR.space bị từ chối (HTTP 403). Hãy đăng ký key miễn phí tại ocr.space/ocrapi/freekey và nhập vào Cài đặt.'
          : 'API Key OCR.space không hợp lệ hoặc hết hạn mức (HTTP 403). Kiểm tra lại key trong Cài đặt hoặc file .env.'
      );
    }
    throw new Error(`OCR.space trả về lỗi HTTP ${response.status}.`);
  }

  const data = await response.json();
  const elapsedMs = Date.now() - startTime;

  if (data.IsErroredOnProcessing) {
    const errMsg = Array.isArray(data.ErrorMessage)
      ? data.ErrorMessage.join('; ')
      : data.ErrorMessage || 'Lỗi xử lý ảnh từ OCR.space';
    throw new Error(
      isDemoKey
        ? `OCR.space (key demo) báo lỗi: ${errMsg}. Bạn có thể nhập API Key miễn phí cá nhân trong mục Cài đặt.`
        : `OCR.space báo lỗi: ${errMsg}`
    );
  }

  const parsedResults = data.ParsedResults || [];
  const rawText = parsedResults
    .map((r) => (r.ParsedText || '').trim())
    .filter(Boolean)
    .join('\n')
    .normalize('NFC');

  return {
    rawText,
    engine: 'OCR.space (OCREngine 2)',
    isDemoKey,
    elapsedMs,
    characterCount: rawText.replace(/\s+/g, '').length,
    lineCount: rawText ? rawText.split(/\r?\n/).filter((l) => l.trim()).length : 0,
  };
}

function getFileType(mimeType = '', fileName = '') {
  const lower = `${mimeType} ${fileName}`.toLowerCase();
  if (lower.includes('png')) return 'PNG';
  if (lower.includes('webp')) return 'WEBP';
  if (lower.includes('gif')) return 'GIF';
  return 'JPG';
}
