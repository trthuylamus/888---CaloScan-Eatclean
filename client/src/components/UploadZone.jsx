import React, { useRef, useState } from 'react';
import { Upload, Camera, FileText, ArrowRight, Loader2, SlidersHorizontal, Lock } from 'lucide-react';

const HOME_GOALS = [
  { id: 'eat_clean', label: 'Eat Clean', target: '580 kcal', desc: 'Ít dầu mỡ, cân bằng' },
  { id: 'weight_loss', label: 'Giảm cân', target: '450 kcal', desc: 'Nhẹ calo, nhiều rau' },
  { id: 'gym_muscle', label: 'Tăng cơ', target: '720 kcal', desc: 'Ưu tiên đạm cao' },
  { id: 'keto', label: 'Keto', target: '550 kcal', desc: 'Hạn chế tinh bột' },
];

export default function UploadZone({
  goalId,
  isGoalLocked,
  onChangeGoal,
  customPlan,
  onOpenPersonalize,
  onScanImage,
  onAnalyzeText,
  isProcessing,
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [manualText, setManualText] = useState(
    'Thịt kho tàu\nGà xào sả ớt\nCá thu sốt cà chua\nRau muống xào tỏi\nRau củ luộc\nCanh chua cá lóc\nCanh bí đao nấu tôm\nTrà đá'
  );

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP)');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    onScanImage(file, previewUrl);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  return (
    <section className="animate-enter py-8 sm:py-12 lg:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Editorial Headline + Upload Action */}
        <div className="space-y-8 lg:col-span-6">
          <div className="space-y-4">
            <h1 className="font-display text-[38px] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-[52px]">
              Biết rõ lượng Calo trên bảng cơm trưa trước khi gọi món
            </h1>
            <p className="max-w-[34rem] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
              Tải ảnh chụp bảng thực đơn quán cơm văn phòng hoặc cơm bình dân để xem ngay Calo từng món và ghép khay cơm Eat Clean hợp mục tiêu.
            </p>
          </div>

          {!showTextInput ? (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-[16px] border p-6 transition-colors duration-150 ${
                  dragActive
                    ? 'border-[var(--accent)] bg-[var(--bg-raised)]'
                    : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-card)]'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-[14px] font-medium text-[var(--text-primary)]">
                      {isProcessing ? 'Đang đọc thực đơn của bạn...' : 'Kéo thả ảnh bảng menu vào đây'}
                    </p>
                    <p className="text-[13px] text-[var(--text-muted)]">
                      Ảnh chụp bảng mica, thực đơn giấy hoặc ảnh màn hình (JPG, PNG)
                    </p>
                  </div>

                  {isProcessing && (
                    <Loader2 size={18} strokeWidth={1.5} className="shrink-0 animate-spin text-[var(--accent-text)]" />
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[var(--accent)] px-5 text-[14px] font-medium text-[var(--accent-fg)] shadow-[var(--shadow-sm)] transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <Upload size={16} strokeWidth={1.5} />
                    <span>Chọn ảnh thực đơn</span>
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:opacity-85 active:scale-[0.98] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <Camera size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
                    <span>Chụp ảnh</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setShowTextInput(true)}
                className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                <FileText size={16} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                <span>Hoặc nhập trực tiếp danh sách món ăn</span>
              </button>
            </div>
          ) : (
            <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-sm)]">
              <div className="mb-3 flex items-center justify-between">
                <label className="text-[13px] font-medium text-[var(--text-primary)]">
                  Danh sách món ăn trong thực đơn
                </label>
                <button
                  type="button"
                  onClick={() => setShowTextInput(false)}
                  className="text-[13px] text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
                >
                  Quay lại tải ảnh
                </button>
              </div>
              <textarea
                rows={6}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Mỗi món một dòng: Thịt kho tàu, Gà xào sả ớt..."
                className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-[14px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={isProcessing || !manualText.trim()}
                  onClick={() => onAnalyzeText(manualText)}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[var(--accent)] px-5 text-[14px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60"
                >
                  {isProcessing ? (
                    <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                  ) : (
                    <ArrowRight size={16} strokeWidth={1.5} />
                  )}
                  <span>Xem lượng Calo</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Real Eat Clean Lunch Visual + Pre-Scan Diet Goal Selector */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
              <img
                src="/hero-lunch.jpg"
                alt="Khay cơm trưa Eat Clean Việt Nam với ức gà áp chảo sả ớt, rau củ luộc, canh chua và cơm gạo lứt"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
              <span className="text-[13px] text-[var(--text-secondary)]">
                Ức gà sả ớt · Rau luộc · Canh chua · Cơm gạo lứt
              </span>
              <span className="font-mono-num text-[12px] font-medium text-[var(--accent-text)]">
                ~565 kcal
              </span>
            </div>
          </div>

          {/* Pre-scan Goal Selector */}
          <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-[var(--text-muted)]">
                Mục tiêu bữa trưa của bạn
              </p>
              <button
                type="button"
                onClick={onOpenPersonalize}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
              >
                <SlidersHorizontal size={13} strokeWidth={1.5} />
                <span>
                  {customPlan
                    ? `${customPlan.lunchTarget} kcal · Sửa chỉ số`
                    : 'Nhập Calo / Cân nặng'}
                </span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {HOME_GOALS.map((g) => {
                const active = goalId === g.id;
                const displayTarget =
                  active && customPlan ? `${customPlan.lunchTarget} kcal` : g.target;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={isGoalLocked}
                    title={
                      isGoalLocked
                        ? 'Đã khóa theo mục tiêu cân nặng — bấm Sửa chỉ số để đổi hoặc dùng mặc định'
                        : undefined
                    }
                    onClick={() => onChangeGoal(g.id)}
                    className={`rounded-[8px] border px-3 py-2.5 text-left transition-colors duration-150 ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : isGoalLocked
                          ? 'cursor-not-allowed border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-45'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                    } ${active && isGoalLocked ? 'cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[13px] font-medium text-[var(--text-primary)]">
                      <span>{g.label}</span>
                      {active && isGoalLocked && (
                        <Lock size={12} strokeWidth={1.75} className="shrink-0 text-[var(--accent-text)]" />
                      )}
                    </div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-[var(--accent-text)]">
                      {displayTarget}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {g.desc}
                    </div>
                  </button>
                );
              })}
            </div>
            {customPlan && (
              <p className="mt-3 text-[12px] text-[var(--text-secondary)]">
                Đang áp dụng cá nhân hóa: <span className="text-[var(--text-primary)]">{customPlan.summary}</span>
                {isGoalLocked && ' · Chế độ ăn đã khóa theo mục tiêu cân nặng'}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
