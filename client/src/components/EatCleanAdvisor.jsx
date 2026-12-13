import React from 'react';
import { X, SlidersHorizontal } from 'lucide-react';

const GOAL_TARGETS = {
  eat_clean: { label: 'Eat Clean', target: 580 },
  weight_loss: { label: 'Giảm cân', target: 450 },
  gym_muscle: { label: 'Tăng cơ', target: 720 },
  keto: { label: 'Keto', target: 550 },
};

const RICE_OPTIONS = [
  { id: 'none', label: 'Không cơm', calories: 0, protein: 0, carbs: 0, fat: 0 },
  { id: 'half_white', label: '½ chén cơm', calories: 105, protein: 2, carbs: 23, fat: 0 },
  { id: 'one_brown', label: '1 chén gạo lứt', calories: 170, protein: 4, carbs: 36, fat: 1.5 },
  { id: 'one_white', label: '1 chén trắng', calories: 205, protein: 4, carbs: 45, fat: 0.5 },
  { id: 'one_half_white', label: '1.5 chén trắng', calories: 310, protein: 6, carbs: 67.5, fat: 0.8 },
  { id: 'two_white', label: '2 chén trắng', calories: 410, protein: 8, carbs: 90, fat: 1 },
];

export default function EatCleanAdvisor({
  goalId,
  customPlan,
  onOpenPersonalize,
  selectedDishes,
  riceOptionId,
  onChangeRice,
  onToggleDish,
  onClearTray,
}) {
  const baseGoal = GOAL_TARGETS[goalId] || GOAL_TARGETS.eat_clean;
  const activeGoal = {
    ...baseGoal,
    target: customPlan?.lunchTarget || baseGoal.target,
  };
  const rice = RICE_OPTIONS.find((r) => r.id === riceOptionId) || RICE_OPTIONS[0];

  const trayTotals = selectedDishes.reduce(
    (acc, d) => ({
      calories: acc.calories + d.calories,
      protein: acc.protein + d.protein,
      carbs: acc.carbs + d.carbs,
      fat: acc.fat + d.fat,
      scoreSum: acc.scoreSum + d.eatCleanScore,
    }),
    {
      calories: rice.calories,
      protein: rice.protein,
      carbs: rice.carbs,
      fat: rice.fat,
      scoreSum: 0,
    }
  );

  const avgScore =
    selectedDishes.length > 0 ? (trayTotals.scoreSum / selectedDishes.length).toFixed(1) : null;
  const ratio = Math.min(1, trayTotals.calories / activeGoal.target);
  const isOverTarget = trayTotals.calories > activeGoal.target + 80;
  const isUnderTarget = trayTotals.calories < activeGoal.target - 110;

  const pKcal = trayTotals.protein * 4;
  const cKcal = trayTotals.carbs * 4;
  const fKcal = trayTotals.fat * 9;
  const macroSum = pKcal + cKcal + fKcal || 1;
  const pPct = Math.round((pKcal / macroSum) * 100);
  const cPct = Math.round((cKcal / macroSum) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  return (
    <aside className="lg:sticky lg:top-20">
      <div className="overflow-hidden rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-[var(--shadow-sm)]">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <h2 className="text-[15px] font-medium text-[var(--text-primary)]">Khay cơm của bạn</h2>
          {selectedDishes.length > 0 && (
            <button
              type="button"
              onClick={onClearTray}
              className="text-[12px] text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--danger-text)]"
            >
              Xóa hết
            </button>
          )}
        </div>

        <div className="space-y-6 p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-[32px] font-medium leading-none text-[var(--text-primary)]">
                  {Math.round(trayTotals.calories)}
                </span>
                <button
                  type="button"
                  onClick={onOpenPersonalize}
                  className="font-mono-num inline-flex items-center gap-1 text-[13px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 transition-colors duration-150 hover:text-[var(--accent-text)]"
                  title="Bấm để nhập Calo hoặc cân nặng"
                >
                  / {activeGoal.target} kcal
                </button>
              </div>
              {avgScore && (
                <span className="font-mono-num text-[12px] font-medium text-[var(--accent-text)]">
                  ● {avgScore}/10
                </span>
              )}
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-[4px] bg-[var(--bg-raised)]">
              <div
                className={`h-full w-full origin-left rounded-[4px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isOverTarget ? 'bg-[var(--danger-text)]' : 'bg-[var(--accent)]'
                }`}
                style={{ transform: `scaleX(${ratio})` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex h-2 w-full overflow-hidden rounded-[4px] bg-[var(--bg-raised)]">
              {trayTotals.calories > 0 && (
                <>
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${pPct}%` }}
                    title={`Đạm ${pPct}%`}
                  />
                  <div
                    className="h-full bg-[var(--macro-carb)]"
                    style={{ width: `${cPct}%` }}
                    title={`Tinh bột ${cPct}%`}
                  />
                  <div
                    className="h-full bg-[var(--macro-fat)]"
                    style={{ width: `${fPct}%` }}
                    title={`Chất béo ${fPct}%`}
                  />
                </>
              )}
            </div>
            <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                Đạm{' '}
                <span className="font-mono-num text-[var(--text-primary)]">
                  {Math.round(trayTotals.protein)}g
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--macro-carb)]" />
                Tinh bột{' '}
                <span className="font-mono-num text-[var(--text-primary)]">
                  {Math.round(trayTotals.carbs)}g
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--macro-fat)]" />
                Béo{' '}
                <span className="font-mono-num text-[var(--text-primary)]">
                  {Math.round(trayTotals.fat)}g
                </span>
              </span>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[12px] font-medium text-[var(--text-muted)]">Lượng cơm ăn kèm</p>
            <div className="grid grid-cols-2 gap-2">
              {RICE_OPTIONS.map((opt) => {
                const active = riceOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeRice(opt.id)}
                    className={`rounded-[8px] border px-3 py-2 text-left transition-colors duration-150 ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                    }`}
                  >
                    <div className="truncate text-[13px] font-medium">{opt.label}</div>
                    <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {opt.calories} kcal
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span className="font-medium">Món đã chọn</span>
              <span className="font-mono-num">{selectedDishes.length}</span>
            </div>

            {selectedDishes.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-[var(--border-strong)] py-6 text-center text-[13px] text-[var(--text-muted)]">
                Chưa chọn món nào từ thực đơn
              </p>
            ) : (
              <ul className="max-h-56 divide-y divide-[var(--border-hairline)] overflow-y-auto rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70">
                {selectedDishes.map((dish) => (
                  <li
                    key={dish.id}
                    className="flex h-10 items-center justify-between gap-2 px-3 text-[13px]"
                  >
                    <span className="truncate text-[var(--text-primary)]">{dish.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono-num text-[12px] text-[var(--text-secondary)]">
                        {dish.calories} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleDish(dish.id)}
                        aria-label={`Bỏ ${dish.name}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--danger-text)]"
                      >
                        <X size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selectedDishes.length > 0 && (
            <p
              className={`rounded-[8px] px-3 py-2.5 text-[13px] leading-relaxed ${
                isOverTarget
                  ? 'bg-[var(--danger-soft)] text-[var(--danger-text)]'
                  : isUnderTarget
                    ? 'bg-[var(--bg-raised)] text-[var(--warn-text)]'
                    : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              }`}
            >
              {isOverTarget
                ? `Vượt mục tiêu ${activeGoal.label} khoảng ${Math.round(
                    trayTotals.calories - activeGoal.target
                  )} kcal — bạn có thể giảm cơm hoặc đổi sang món hấp, luộc`
                : isUnderTarget
                  ? `Còn thiếu khoảng ${Math.round(
                      activeGoal.target - trayTotals.calories
                    )} kcal so với mục tiêu — bạn có thể chọn thêm món hoặc tăng lượng cơm`
                  : `Khẩu phần cân đối cho mục tiêu ${activeGoal.label} (${activeGoal.target} kcal)`}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
