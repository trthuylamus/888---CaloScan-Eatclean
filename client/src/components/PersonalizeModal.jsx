import React, { useState, useMemo, useEffect } from 'react';
import { X, Check, RotateCcw } from 'lucide-react';

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Văn phòng (ít vận động)', factor: 1.2 },
  { id: 'light', label: 'Vận động nhẹ (1–3 buổi/tuần)', factor: 1.375 },
  { id: 'moderate', label: 'Tập gym đều (3–5 buổi/tuần)', factor: 1.55 },
  { id: 'active', label: 'Vận động cao (6–7 buổi/tuần)', factor: 1.725 },
];

const DEFAULT_PROFILE = {
  mode: 'body', // 'body' | 'direct'
  directLunchCalories: 580,
  gender: 'male',
  age: 24,
  heightCm: 170,
  weightKg: 65,
  activityId: 'sedentary',
  weightGoal: 'maintain', // 'lose' | 'maintain' | 'gain'
  deltaKg: 3,
  weeks: 8,
};

/**
 * Tính TDEE theo công thức Mifflin-St Jeor và quy đổi ra mục tiêu Calo bữa trưa (~35% tổng calo ngày)
 */
export function calculateNutritionPlan(profile) {
  if (profile.mode === 'direct') {
    const lunch = Math.max(250, Math.min(1500, Math.round(Number(profile.directLunchCalories) || 580)));
    return {
      dailyTarget: Math.round(lunch / 0.35),
      lunchTarget: lunch,
      suggestedGoalId: null,
      summary: `Mục tiêu tự nhập: ${lunch} kcal / bữa trưa`,
    };
  }

  const weight = Math.max(30, Math.min(200, Number(profile.weightKg) || 65));
  const height = Math.max(120, Math.min(220, Number(profile.heightCm) || 170));
  const age = Math.max(14, Math.min(90, Number(profile.age) || 24));
  const act = ACTIVITY_LEVELS.find((a) => a.id === profile.activityId) || ACTIVITY_LEVELS[0];

  const bmr =
    profile.gender === 'female'
      ? 10 * weight + 6.25 * height - 5 * age - 161
      : 10 * weight + 6.25 * height - 5 * age + 5;

  const tdee = Math.round(bmr * act.factor);
  const deltaKg = Math.max(0.5, Math.min(30, Number(profile.deltaKg) || 3));
  const weeks = Math.max(2, Math.min(52, Number(profile.weeks) || 8));

  // 1 kg mỡ/cân nặng ~ 7700 kcal; giới hạn mức thâm hụt/dư thừa an toàn (<= 650 kcal/ngày)
  const rawDailyAdjust = Math.round((deltaKg * 7700) / (weeks * 7));
  const safeDailyAdjust = Math.min(650, Math.max(150, rawDailyAdjust));

  let dailyTarget = tdee;
  let suggestedGoalId = 'eat_clean';
  let summary = `${weight}kg · Giữ dáng (${tdee} kcal/ngày)`;

  if (profile.weightGoal === 'lose') {
    dailyTarget = Math.max(1200, tdee - safeDailyAdjust);
    suggestedGoalId = 'weight_loss';
    summary = `${weight}kg → giảm ${deltaKg}kg trong ${weeks} tuần`;
  } else if (profile.weightGoal === 'gain') {
    dailyTarget = tdee + safeDailyAdjust;
    suggestedGoalId = 'gym_muscle';
    summary = `${weight}kg → tăng ${deltaKg}kg trong ${weeks} tuần`;
  }

  // Bữa trưa văn phòng thường chiếm ~35% tổng năng lượng cả ngày
  const lunchTarget = Math.round((dailyTarget * 0.35) / 5) * 5;

  return {
    bmr: Math.round(bmr),
    tdee,
    dailyTarget,
    lunchTarget,
    suggestedGoalId,
    summary,
  };
}

export default function PersonalizeModal({ isOpen, onClose, savedProfile, onApply, onReset }) {
  const [form, setForm] = useState(savedProfile || DEFAULT_PROFILE);

  useEffect(() => {
    if (isOpen) {
      setForm(savedProfile || DEFAULT_PROFILE);
    }
  }, [isOpen, savedProfile]);

  const plan = useMemo(() => calculateNutritionPlan(form), [form]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(form, plan);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <h2 className="text-[16px] font-medium text-[var(--text-primary)]">
            Tùy chỉnh Calo bữa trưa
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-1">
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'body' })}
              className={`h-8 rounded-[6px] text-[13px] font-medium transition-colors duration-150 ${
                form.mode === 'body'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Tính theo cân nặng
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'direct' })}
              className={`h-8 rounded-[6px] text-[13px] font-medium transition-colors duration-150 ${
                form.mode === 'direct'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Nhập trực tiếp Calo
            </button>
          </div>

          {form.mode === 'direct' ? (
            <div className="space-y-4">
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <label className="text-[13px] font-medium text-[var(--text-primary)]">
                    Mục tiêu Calo cho 1 bữa trưa
                  </label>
                  <span className="font-mono-num text-[20px] font-medium text-[var(--accent-text)]">
                    {form.directLunchCalories} kcal
                  </span>
                </div>
                <input
                  type="range"
                  min={300}
                  max={1200}
                  step={10}
                  value={form.directLunchCalories}
                  onChange={(e) =>
                    setForm({ ...form, directLunchCalories: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
                <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[var(--text-muted)]">
                  <span>300 kcal</span>
                  <span>600 kcal</span>
                  <span>900 kcal</span>
                  <span>1200 kcal</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                  Hoặc nhập số chính xác (kcal)
                </label>
                <input
                  type="number"
                  min={250}
                  max={1500}
                  value={form.directLunchCalories}
                  onChange={(e) =>
                    setForm({ ...form, directLunchCalories: e.target.value })
                  }
                  className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[14px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-card)] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Gender + Age + Height + Weight */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                    Giới tính
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                    Tuổi
                  </label>
                  <input
                    type="number"
                    min={14}
                    max={90}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                    Chiều cao (cm)
                  </label>
                  <input
                    type="number"
                    min={120}
                    max={220}
                    value={form.heightCm}
                    onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                    className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                    Cân nặng (kg)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={200}
                    step="0.5"
                    value={form.weightKg}
                    onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                    className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Activity Level */}
              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                  Mức độ vận động
                </label>
                <select
                  value={form.activityId}
                  onChange={(e) => setForm({ ...form, activityId: e.target.value })}
                  className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {ACTIVITY_LEVELS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Weight Goal */}
              <div>
                <label className="mb-1.5 block text-[12px] text-[var(--text-muted)]">
                  Mục tiêu cân nặng
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'lose', label: 'Giảm cân' },
                    { id: 'maintain', label: 'Giữ cân' },
                    { id: 'gain', label: 'Tăng cân' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm({ ...form, weightGoal: opt.id })}
                      className={`h-9 rounded-[8px] border text-[13px] font-medium transition-colors duration-150 ${
                        form.weightGoal === opt.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target delta kg + weeks */}
              {form.weightGoal !== 'maintain' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                      Muốn {form.weightGoal === 'lose' ? 'giảm' : 'tăng'} bao nhiêu kg
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      max={30}
                      step="0.5"
                      value={form.deltaKg}
                      onChange={(e) => setForm({ ...form, deltaKg: e.target.value })}
                      className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-[var(--text-muted)]">
                      Trong bao nhiêu tuần
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={52}
                      value={form.weeks}
                      onChange={(e) => setForm({ ...form, weeks: e.target.value })}
                      className="font-mono-num h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Live Calculated Summary */}
          <div className="rounded-[12px] bg-[var(--bg-raised)] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[12px] text-[var(--text-muted)]">
                  Đề xuất năng lượng cho bữa trưa (~35%)
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  Tổng ngày: <span className="font-mono-num text-[var(--text-primary)]">{plan.dailyTarget} kcal</span>
                  {plan.tdee ? ` (TDEE ${plan.tdee} kcal)` : ''}
                </p>
              </div>
              <span className="font-mono-num text-[24px] font-medium text-[var(--accent-text)]">
                {plan.lunchTarget} <span className="text-[12px] font-normal">kcal</span>
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
            {savedProfile ? (
              <button
                type="button"
                onClick={() => {
                  onReset();
                  onClose();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2 text-[12px] font-medium text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--danger-text)]"
              >
                <RotateCcw size={14} strokeWidth={1.5} />
                <span>Dùng mặc định</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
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
                <span>Áp dụng mục tiêu</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
