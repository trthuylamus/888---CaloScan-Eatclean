import React, { useState, useMemo } from 'react';
import { Plus, Check, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

const CATEGORY_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'mon_man', label: 'Món mặn' },
  { id: 'mon_xao', label: 'Rau & Xào' },
  { id: 'mon_canh', label: 'Canh' },
  { id: 'do_uong', label: 'Cơm & Nước' },
];

const DOT_TONE = {
  excellent: 'bg-[var(--accent)]',
  good: 'bg-[var(--text-secondary)]',
  moderate: 'bg-[var(--warn-text)]',
  limit: 'bg-[var(--danger-text)]',
};

const TEXT_TONE = {
  excellent: 'text-[var(--accent-text)]',
  good: 'text-[var(--text-secondary)]',
  moderate: 'text-[var(--warn-text)]',
  limit: 'text-[var(--danger-text)]',
};

export default function DishListPanel({
  dishes,
  selectedIds,
  recommendedIds,
  recommendation,
  onToggleDish,
  onApplyRecommendation,
}) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('eatclean_desc');
  const [expandedId, setExpandedId] = useState(null);

  const counts = useMemo(() => {
    const map = { all: dishes.length, mon_man: 0, mon_xao: 0, mon_canh: 0, do_uong: 0 };
    dishes.forEach((d) => {
      if (map[d.category] !== undefined) map[d.category]++;
    });
    return map;
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    const list =
      activeCategory === 'all' ? [...dishes] : dishes.filter((d) => d.category === activeCategory);

    if (sortBy === 'calo_asc') {
      list.sort((a, b) => a.calories - b.calories);
    } else if (sortBy === 'eatclean_desc') {
      list.sort((a, b) => b.eatCleanScore - a.eatCleanScore || a.calories - b.calories);
    }
    return list;
  }, [dishes, activeCategory, sortBy]);

  return (
    <div className="space-y-6">
      {/* Recommended Combo Card */}
      {recommendation && recommendation.recommendedItems.length > 0 && (
        <div className="rounded-[16px] border border-[var(--border-hairline)] border-l-[3px] border-l-[var(--accent)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                  Combo gợi ý cho chế độ {recommendation.goal.label}
                </h2>
                <span className="font-mono-num text-[13px] font-medium text-[var(--accent-text)]">
                  ~{recommendation.totals.totalWithRice} kcal
                </span>
                <span className="font-mono-num text-[12px] text-[var(--text-muted)]">
                  Đạm {Math.round(recommendation.totals.protein)}g · Carb {Math.round(recommendation.totals.carbs)}g
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {recommendation.summaryReason || recommendation.goal.riceNote}
              </p>
            </div>

            <button
              type="button"
              onClick={onApplyRecommendation}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[8px] bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98]"
            >
              <Check size={16} strokeWidth={1.5} />
              <span>Áp dụng combo</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {recommendation.recommendedItems.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
              >
                <span className="font-medium">{item.name}</span>
                <span className="font-mono-num text-[12px] text-[var(--text-muted)]">
                  {item.calories} kcal
                </span>
              </span>
            ))}
            {recommendation.suggestedRice && (
              <span className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1.5 text-[13px] text-[var(--accent-text)]">
                <span className="font-medium">+ {recommendation.suggestedRice.label}</span>
                <span className="font-mono-num text-[12px] opacity-85">
                  {recommendation.suggestedRice.calories} kcal
                </span>
              </span>
            )}
          </div>

          {recommendation.avoidDishes?.length > 0 && (
            <p className="mt-3 text-[12px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--danger-text)]">Nên hạn chế:</span>{' '}
              {recommendation.avoidDishes
                .map((d) => `${d.name} (${d.calories} kcal)`)
                .join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Filter & Sort Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {CATEGORY_TABS.map((tab) => {
            const count = counts[tab.id] || 0;
            if (tab.id !== 'all' && count === 0) return null;
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`h-8 rounded-[8px] px-3 text-[13px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--bg-card)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}{' '}
                <span className={`font-mono-num text-[12px] ${active ? 'opacity-70' : 'text-[var(--text-muted)]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sắp xếp món ăn"
          className="h-8 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 text-[13px] text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="eatclean_desc">Eat Clean tốt nhất</option>
          <option value="calo_asc">Ít Calo nhất</option>
          <option value="default">Thứ tự thực đơn</option>
        </select>
      </div>

      {/* Aligned Paper Menu Ledger */}
      {filteredDishes.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] py-12 text-center text-[14px] text-[var(--text-muted)]">
          Không có món nào trong mục này
        </div>
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-[var(--shadow-sm)]">
          <div className="hidden items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-5 py-2.5 text-[12px] text-[var(--text-muted)] sm:flex">
            <span>Món ăn</span>
            <div className="flex items-center gap-6">
              <span className="w-16 text-right">Điểm</span>
              <span className="w-16 text-right">Đạm</span>
              <span className="w-20 text-right">Năng lượng</span>
              <span className="w-24 text-right">Khay cơm</span>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {filteredDishes.map((dish) => {
              const isSelected = selectedIds.includes(dish.id);
              const isRecommended = recommendedIds.includes(dish.id);
              const isExpanded = expandedId === dish.id;
              const dotClass = DOT_TONE[dish.eatCleanTone] || DOT_TONE.good;
              const textToneClass = TEXT_TONE[dish.eatCleanTone] || TEXT_TONE.good;

              return (
                <div
                  key={dish.id}
                  className={`transition-colors duration-150 ${
                    isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-raised)]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : dish.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                        title={dish.eatCleanLabel}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                            {dish.name}
                          </span>
                          {isRecommended && (
                            <span className="shrink-0 rounded-[4px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                              Gợi ý
                            </span>
                          )}
                          <span className="text-[var(--text-muted)]">
                            {isExpanded ? (
                              <ChevronUp size={14} strokeWidth={1.5} />
                            ) : (
                              <ChevronDown size={14} strokeWidth={1.5} />
                            )}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[var(--text-muted)] sm:hidden">
                          <span className={`font-mono-num ${textToneClass}`}>
                            {dish.eatCleanScore}/10
                          </span>
                          <span>·</span>
                          <span className="font-mono-num">Đạm {dish.protein}g</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                      <span
                        className={`font-mono-num hidden w-16 text-right text-[12px] sm:inline ${textToneClass}`}
                      >
                        {dish.eatCleanScore}/10
                      </span>

                      <span className="font-mono-num hidden w-16 text-right text-[12px] text-[var(--text-secondary)] sm:inline">
                        {dish.protein}g P
                      </span>

                      <span className="font-mono-num w-20 text-right text-[14px] font-medium text-[var(--text-primary)]">
                        {dish.calories}{' '}
                        <span className="text-[11px] font-normal text-[var(--text-muted)]">kcal</span>
                      </span>

                      <div className="w-24 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleDish(dish.id)}
                          className={`inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                            isSelected
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                              : 'border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check size={14} strokeWidth={1.5} />
                              <span>Đã chọn</span>
                            </>
                          ) : (
                            <>
                              <Plus size={14} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
                              <span>Chọn</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-5 py-3 text-[13px] text-[var(--text-secondary)]">
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
                            <span>{dish.serving}</span>
                            <span>·</span>
                            <span className="font-mono-num">
                              Đạm {dish.protein}g · Tinh bột {dish.carbs}g · Béo {dish.fat}g
                            </span>
                            <span>·</span>
                            <span className={textToneClass}>{dish.eatCleanLabel}</span>
                          </div>
                          <p className="leading-relaxed text-[var(--text-secondary)]">{dish.tip}</p>
                        </div>

                        <a
                          href={dish.queries?.googleCaloUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
                        >
                          <span>Tra cứu Google</span>
                          <ExternalLink size={14} strokeWidth={1.5} />
                        </a>
                      </div>

                      {dish.webSnippets && dish.webSnippets.length > 0 && (
                        <div className="mt-3 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-3">
                          <a
                            href={dish.webSnippets[0].link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[13px] font-medium text-[var(--accent-text)] hover:underline"
                          >
                            {dish.webSnippets[0].title}
                          </a>
                          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                            {dish.webSnippets[0].snippet}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
