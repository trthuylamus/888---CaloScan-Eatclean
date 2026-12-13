import React, { useState, useEffect } from 'react';
import { Pencil, RefreshCw, X, Image as ImageIcon, SlidersHorizontal, Lock } from 'lucide-react';

const GOALS = [
  { id: 'eat_clean', label: 'Eat Clean' },
  { id: 'weight_loss', label: 'Giảm cân' },
  { id: 'gym_muscle', label: 'Tăng cơ' },
  { id: 'keto', label: 'Keto' },
];

export default function OcrPanel({
  imagePreviewUrl,
  dishCount,
  rawText,
  goalId,
  isGoalLocked,
  customPlan,
  onOpenPersonalize,
  onChangeGoal,
  onReanalyzeText,
  isProcessing,
}) {
  const [editing, setEditing] = useState(false);
  const [editableText, setEditableText] = useState(rawText || '');

  useEffect(() => {
    setEditableText(rawText || '');
  }, [rawText]);

  const hasEdited = editableText.trim() !== (rawText || '').trim();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {imagePreviewUrl ? (
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              title="Xem ảnh thực đơn hoặc chỉnh sửa món"
              className="h-12 w-12 shrink-0 overflow-hidden rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-card)] transition-opacity duration-150 hover:opacity-85"
            >
              <img
                src={imagePreviewUrl}
                alt="Ảnh thực đơn"
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)]">
              <ImageIcon size={18} strokeWidth={1.5} />
            </div>
          )}

          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-[28px] font-normal leading-[1.15] text-[var(--text-primary)]">
                Thực đơn hôm nay
              </h1>
              <span className="font-mono-num text-[13px] text-[var(--text-muted)]">
                {dishCount} món
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="mt-1 inline-flex items-center gap-2 text-[13px] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
            >
              <Pencil size={14} strokeWidth={1.5} className="text-[var(--text-muted)]" />
              <span>{editing ? 'Ẩn chỉnh sửa' : 'Xem ảnh gốc hoặc sửa tên món'}</span>
            </button>
          </div>
        </div>

        {/* Segmented Goal Control + Personalize Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mục tiêu dinh dưỡng"
            title={
              isGoalLocked
                ? 'Đã khóa theo mục tiêu cân nặng — bấm Tùy chỉnh Calo để thay đổi hoặc đặt lại mặc định'
                : undefined
            }
            className={`inline-flex items-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-1 ${
              isGoalLocked ? 'select-none' : ''
            }`}
          >
            {GOALS.map((g) => {
              const active = goalId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={isGoalLocked}
                  onClick={() => onChangeGoal(g.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                      : isGoalLocked
                        ? 'cursor-not-allowed text-[var(--text-muted)] opacity-45'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  } ${active && isGoalLocked ? 'cursor-not-allowed' : ''}`}
                >
                  {active && isGoalLocked && (
                    <Lock size={12} strokeWidth={1.75} className="shrink-0 text-[var(--accent-text)]" />
                  )}
                  <span>{g.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenPersonalize}
            className={`inline-flex h-10 items-center gap-2 rounded-[10px] border px-3 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] ${
              customPlan
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            <SlidersHorizontal size={15} strokeWidth={1.5} />
            <span>
              {customPlan ? `${customPlan.lunchTarget} kcal` : 'Tùy chỉnh Calo'}
            </span>
          </button>
        </div>
      </div>

      {editing && (
        <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[13px] font-medium text-[var(--text-primary)]">
              Chỉnh sửa danh sách món nếu nhận diện còn thiếu hoặc sai tên
            </p>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Đóng"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className={`grid gap-4 ${imagePreviewUrl ? 'md:grid-cols-5' : 'grid-cols-1'}`}>
            {imagePreviewUrl && (
              <div className="md:col-span-2">
                <div className="overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  <img
                    src={imagePreviewUrl}
                    alt="Ảnh thực đơn đã tải lên"
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              </div>
            )}

            <div className={imagePreviewUrl ? 'md:col-span-3' : 'col-span-1'}>
              <textarea
                rows={6}
                value={editableText}
                onChange={(e) => setEditableText(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-[13px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  disabled={isProcessing || !editableText.trim()}
                  onClick={() => {
                    onReanalyzeText(editableText);
                    setEditing(false);
                  }}
                  className={`inline-flex h-9 items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium transition-colors duration-150 disabled:opacity-60 ${
                    hasEdited
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                      : 'border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
                  }`}
                >
                  <RefreshCw size={15} strokeWidth={1.5} className={isProcessing ? 'animate-spin' : ''} />
                  <span>Cập nhật thực đơn</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
