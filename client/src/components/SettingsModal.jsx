import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose, apiKeys, onSave, serverConfig }) {
  const [form, setForm] = useState(apiKeys);

  useEffect(() => {
    setForm(apiKeys);
  }, [apiKeys, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <h2 className="text-[16px] font-medium text-[var(--text-primary)]">Cài đặt kết nối</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <p className="rounded-[10px] bg-[var(--bg-raised)] px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            Ứng dụng hoạt động ngay không cần cấu hình. Điền thêm API Key cá nhân nếu bạn muốn tăng giới hạn quét ảnh hoặc mở rộng tìm kiếm. Thông tin chỉ lưu trên trình duyệt này.
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[13px] font-medium text-[var(--text-primary)]">
                OCR.space API Key
              </label>
              {serverConfig?.ocrSpace && (
                <span className="text-[12px] text-[var(--accent-text)]">Đã có trong .env</span>
              )}
            </div>
            <input
              type="password"
              value={form.ocrApiKey}
              onChange={(e) => setForm({ ...form, ocrApiKey: e.target.value })}
              placeholder="Nhận key miễn phí tại ocr.space/ocrapi/freekey"
              className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]">
                Google Search API Key
              </label>
              <input
                type="password"
                value={form.googleApiKey}
                onChange={(e) => setForm({ ...form, googleApiKey: e.target.value })}
                placeholder="Tùy chọn"
                className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]">
                Search Engine ID (CX)
              </label>
              <input
                type="text"
                value={form.googleCx}
                onChange={(e) => setForm({ ...form, googleCx: e.target.value })}
                placeholder="Tùy chọn"
                className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
          </div>

          <p className="-mt-2 text-[12px] leading-relaxed text-[var(--text-muted)]">
            Google Custom Search đã ngừng cấp cho dự án mới (lỗi 403) và đóng hẳn từ 1/1/2027 — không bắt buộc.
            {serverConfig && serverConfig.googleSearchEnabled === false
              ? ' Hiện đang TẮT trên server (ENABLE_GOOGLE_SEARCH=false), nên key Google sẽ không được dùng.'
              : ''}
          </p>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98]"
            >
              <Check size={16} strokeWidth={1.5} />
              <span>Lưu cấu hình</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
