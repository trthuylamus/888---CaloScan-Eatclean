/**
 * Các bảng thực đơn mẫu cơm văn phòng / bình dân Việt Nam
 * Tạo trực tiếp ảnh PNG bằng HTML5 Canvas để người dùng test ngay toàn bộ luồng OCR.space Engine 2 → Keyword Adjuster → Tra cứu Calo.
 */

export const SAMPLE_MENUS = [
  {
    id: 'van-phong-q1',
    title: 'Cơm Văn Phòng Hôm Nay',
    subtitle: 'Menu bảng mica phổ biến (10 món)',
    headerText: 'THỰC ĐƠN CƠM TRƯA VĂN PHÒNG',
    dateText: 'Thứ 4 - Đồng giá 35.000đ / suất',
    theme: { bg: '#FFFDF7', border: '#166534', headerBg: '#166534', headerText: '#FFFFFF', text: '#1E293B' },
    sections: [
      {
        title: 'MÓN MẶN',
        items: [
          '1. Thịt kho tàu ............. 35k',
          '2. Gà xào sả ớt ............. 35k',
          '3. Cá thu sốt cà chua ....... 38k',
          '4. Trứng chiên thịt bằm ..... 30k',
          '5. Đậu hũ nhồi thịt ......... 32k',
        ],
      },
      {
        title: 'MÓN XÀO & CANH',
        items: [
          '6. Rau muống xào tỏi ........ 15k',
          '7. Rau củ luộc .............. 15k',
          '8. Canh chua cá lóc ......... 20k',
          '9. Canh bí đao nấu tôm ...... 15k',
          '10. Trà đá .................. 5k',
        ],
      },
    ],
  },
  {
    id: 'binh-dan-sv',
    title: 'Quán Cơm Bình Dân',
    subtitle: 'Nhiều món chiên / kho cần lọc Eat Clean',
    headerText: 'QUÁN CƠM BÌNH DÂN CÔ BA',
    dateText: 'Ship tận nơi - Hotline: 0909 123 456',
    theme: { bg: '#FFFFFF', border: '#B45309', headerBg: '#B45309', headerText: '#FFFFFF', text: '#1F2937' },
    sections: [
      {
        title: 'MÓN CHÍNH',
        items: [
          '- Sườn nướng ................ 40.000đ',
          '- Gà chiên nước mắm ......... 38.000đ',
          '- Thịt luộc ................. 35.000đ',
          '- Cá kho tộ ................. 38.000đ',
          '- Lạp xưởng chiên ........... 30.000đ',
        ],
      },
      {
        title: 'RAU - CANH - NƯỚC',
        items: [
          '- Khổ qua xào trứng ......... 18.000đ',
          '- Cải thìa xào dầu hào ...... 15.000đ',
          '- Canh cải ngọt thịt bằm .... 15.000đ',
          '- Canh khổ qua nhồi thịt .... 20.000đ',
          '- Trà tắc ................... 12.000đ',
        ],
      },
    ],
  },
  {
    id: 'eat-clean-gym',
    title: 'Bếp Eat Clean & Gym',
    subtitle: 'Thực đơn giàu đạm, ít dầu mỡ',
    headerText: 'MENU EAT CLEAN - HEALTHY LUNCH',
    dateText: 'Cơm gạo lứt + 100% không bột ngọt',
    theme: { bg: '#F7FBF8', border: '#0F766E', headerBg: '#0F766E', headerText: '#FFFFFF', text: '#0F172A' },
    sections: [
      {
        title: 'ĐẠM SẠCH (PROTEIN)',
        items: [
          '1. Ức gà áp chảo ............ 45k',
          '2. Cá hấp gừng .............. 48k',
          '3. Tôm hấp .................. 50k',
          '4. Thịt bò xào hành tây ..... 48k',
          '5. Trứng luộc ............... 15k',
        ],
      },
      {
        title: 'RAU XANH & CANH',
        items: [
          '6. Bông cải xanh xào ........ 20k',
          '7. Salad trộn dầu giấm ...... 25k',
          '8. Canh rong biển thịt bằm .. 20k',
          '9. Cơm gạo lứt .............. 15k',
          '10. Nước ép cam ............. 25k',
        ],
      },
    ],
  },
];

/**
 * Render một bảng thực đơn mẫu thành File PNG (Blob) để gửi lên API /api/pipeline/scan
 * giống hệt như khi người dùng chụp ảnh menu thật.
 */
export function generateSampleMenuImage(sample) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');

    // Nền bảng menu
    ctx.fillStyle = sample.theme.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Viền bảng mica
    ctx.strokeStyle = sample.theme.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // Header
    ctx.fillStyle = sample.theme.headerBg;
    ctx.fillRect(20, 20, canvas.width - 40, 120);

    ctx.fillStyle = sample.theme.headerText;
    ctx.font = 'bold 36px "Be Vietnam Pro", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sample.headerText, canvas.width / 2, 78);

    ctx.font = '500 22px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(sample.dateText, canvas.width / 2, 116);

    // Nội dung 2 cột giống bảng menu thật
    ctx.textAlign = 'left';
    const colPositions = [60, 510];

    sample.sections.forEach((sec, idx) => {
      const x = colPositions[idx] || 60;
      let y = 195;

      ctx.fillStyle = sample.theme.border;
      ctx.font = 'bold 24px "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText(sec.title, x, y);

      // Gạch chân tiêu đề nhóm
      ctx.fillRect(x, y + 10, 390, 3);
      y += 56;

      ctx.fillStyle = sample.theme.text;
      ctx.font = '500 23px "Be Vietnam Pro", Arial, sans-serif';
      sec.items.forEach((line) => {
        ctx.fillText(line, x, y);
        y += 54;
      });
    });

    // Footer nhỏ
    ctx.fillStyle = '#64748B';
    ctx.font = 'italic 18px "Be Vietnam Pro", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kính mời quý khách - Chúc quý khách ngon miệng!', canvas.width / 2, 668);

    canvas.toBlob((blob) => {
      const file = new File([blob], `${sample.id}.png`, { type: 'image/png' });
      const previewUrl = URL.createObjectURL(blob);
      const plainText = [
        sample.headerText,
        sample.dateText,
        ...sample.sections.flatMap((s) => [s.title, ...s.items]),
      ].join('\n');
      resolve({ file, previewUrl, plainText });
    }, 'image/png');
  });
}
