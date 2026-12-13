import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, X } from 'lucide-react';
import Header from './components/Header';
import UploadZone from './components/UploadZone';
import OcrPanel from './components/OcrPanel';
import DishListPanel from './components/DishListPanel';
import EatCleanAdvisor from './components/EatCleanAdvisor';
import SettingsModal from './components/SettingsModal';
import PersonalizeModal, { calculateNutritionPlan } from './components/PersonalizeModal';

const STORAGE_KEY = 'caloscan_api_keys_v1';
const THEME_KEY = 'caloscan_theme_v1';
const PROFILE_KEY = 'caloscan_profile_v1';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [apiKeys, setApiKeys] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved
        ? JSON.parse(saved)
        : { ocrApiKey: '', googleApiKey: '', googleCx: '' };
    } catch {
      return { ocrApiKey: '', googleApiKey: '', googleCx: '' };
    }
  });

  const [serverConfig, setServerConfig] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);

  const [savedProfile, setSavedProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const customPlan = useMemo(
    () => (savedProfile ? calculateNutritionPlan(savedProfile) : null),
    [savedProfile]
  );

  const isGoalLocked = Boolean(savedProfile?.mode === 'body' && customPlan?.suggestedGoalId);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [domainWarning, setDomainWarning] = useState('');
  // Cảnh báo khi Google Search lỗi (vd. 403 do API đã đóng với dự án mới) — app vẫn dùng CSDL nội bộ
  const [searchWarning, setSearchWarning] = useState('');

  // Results state
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [dishes, setDishes] = useState([]);
  const [recommendation, setRecommendation] = useState(null);

  // Advisor & Meal tray state
  const [goalId, setGoalId] = useState(() => customPlan?.suggestedGoalId || 'eat_clean');
  const [selectedIds, setSelectedIds] = useState([]);
  const [riceOptionId, setRiceOptionId] = useState('one_brown');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) =>
        setServerConfig(
          data.configuredKeys
            ? { ...data.configuredKeys, googleSearchEnabled: Boolean(data.googleSearchEnabled) }
            : null
        )
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!error) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setError('');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [error]);

  const hasCustomKeys = Boolean(apiKeys.ocrApiKey || apiKeys.googleApiKey);

  const handleSaveKeys = (nextKeys) => {
    setApiKeys(nextKeys);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextKeys));
    } catch {
      // ignore storage errors
    }
  };

  const handleReset = () => {
    setError('');
    setDomainWarning('');
    setSearchWarning('');
    setImagePreviewUrl('');
    setRawText('');
    setDishes([]);
    setRecommendation(null);
    setSelectedIds([]);
  };

  const handleScanImage = async (file, previewUrl, fallbackSampleText = '') => {
    setError('');
    setDomainWarning('');
    setIsProcessing(true);
    setImagePreviewUrl(previewUrl);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('goal', goalId);
      if (customPlan?.lunchTarget) {
        formData.append('targetCalories', String(customPlan.lunchTarget));
      }
      if (apiKeys.ocrApiKey) formData.append('ocrApiKey', apiKeys.ocrApiKey);
      if (apiKeys.googleApiKey) formData.append('googleApiKey', apiKeys.googleApiKey);
      if (apiKeys.googleCx) formData.append('googleCx', apiKeys.googleCx);

      const res = await fetch('/api/pipeline/scan', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        if (fallbackSampleText) {
          await handleAnalyzeText(fallbackSampleText, true);
          return;
        }
        throw new Error(data.error || 'Không thể đọc ảnh thực đơn. Vui lòng thử ảnh rõ nét hơn.');
      }

      setRawText(data.ocr?.rawText || '');
      setSearchWarning(data.search?.warning || '');
      setDishes(data.dishes || []);
      setRecommendation(data.recommendation || null);
      setSelectedIds(data.recommendation?.recommendedDishIds || []);
      if (data.recommendation?.suggestedRiceOptionId) {
        setRiceOptionId(data.recommendation.suggestedRiceOptionId);
      }
      setDomainWarning(
        data.domainCheck?.level === 'warning' ? data.domainCheck.message : ''
      );
    } catch (err) {
      setError(err.message || 'Đã xảy ra lỗi khi phân tích thực đơn.');
      setImagePreviewUrl('');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeText = async (text, keepExistingError = false) => {
    if (!keepExistingError) setError('');
    setDomainWarning('');
    setIsProcessing(true);

    try {
      const res = await fetch('/api/pipeline/analyze-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: text,
          goal: goalId,
          targetCalories: customPlan?.lunchTarget || null,
          googleApiKey: apiKeys.googleApiKey,
          googleCx: apiKeys.googleCx,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể phân tích thực đơn.');
      }

      setRawText(text);
      setSearchWarning(data.search?.warning || '');
      setDishes(data.dishes || []);
      setRecommendation(data.recommendation || null);
      setSelectedIds(data.recommendation?.recommendedDishIds || []);
      if (data.recommendation?.suggestedRiceOptionId) {
        setRiceOptionId(data.recommendation.suggestedRiceOptionId);
      }
      setDomainWarning(
        data.domainCheck?.level === 'warning' ? data.domainCheck.message : ''
      );
    } catch (err) {
      setError(err.message || 'Lỗi khi phân tích thực đơn.');
    } finally {
      setIsProcessing(false);
    }
  };

  const refreshRecommendation = async (nextGoal, nextTargetCalories, autoApplyToTray = false) => {
    if (dishes.length === 0) return;
    try {
      const res = await fetch('/api/advisor/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishes,
          goal: nextGoal,
          targetCalories: nextTargetCalories || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.recommendation) {
        setRecommendation(data.recommendation);
        if (autoApplyToTray) {
          setSelectedIds(data.recommendation.recommendedDishIds || []);
        }
        if (data.recommendation.suggestedRiceOptionId) {
          setRiceOptionId(data.recommendation.suggestedRiceOptionId);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleChangeGoal = async (nextGoal) => {
    if (isGoalLocked) return;
    setGoalId(nextGoal);
    if (nextGoal === 'keto') setRiceOptionId('none');
    else if (nextGoal === 'weight_loss') setRiceOptionId('half_white');
    else if (nextGoal === 'gym_muscle') setRiceOptionId('one_white');
    else setRiceOptionId('one_brown');

    await refreshRecommendation(nextGoal, customPlan?.lunchTarget, true);
  };

  const handleApplyPersonalize = async (profile, plan) => {
    setSavedProfile(profile);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    const nextGoal = plan.suggestedGoalId || goalId;
    if (plan.suggestedGoalId) {
      setGoalId(plan.suggestedGoalId);
    }
    await refreshRecommendation(nextGoal, plan.lunchTarget, true);
  };

  const handleResetPersonalize = async () => {
    setSavedProfile(null);
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      // ignore
    }
    await refreshRecommendation(goalId, null, true);
  };

  const handleToggleDish = (dishId) => {
    setSelectedIds((prev) =>
      prev.includes(dishId) ? prev.filter((id) => id !== dishId) : [...prev, dishId]
    );
  };

  const handleApplyRecommendation = () => {
    if (recommendation?.recommendedDishIds) {
      setSelectedIds(recommendation.recommendedDishIds);
    }
    if (recommendation?.suggestedRiceOptionId) {
      setRiceOptionId(recommendation.suggestedRiceOptionId);
    }
  };

  const selectedDishes = useMemo(
    () => dishes.filter((d) => selectedIds.includes(d.id)),
    [dishes, selectedIds]
  );

  const hasResults = dishes.length > 0 || Boolean(rawText);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      <Header
        onOpenSettings={() => setSettingsOpen(true)}
        hasCustomKeys={hasCustomKeys}
        onReset={handleReset}
        hasResults={hasResults}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-6 py-6 sm:px-8">
        {domainWarning && (
          <div className="flex items-start gap-3 rounded-[12px] border border-[var(--warn-border)] bg-[var(--bg-card)] px-4 py-3 text-[13px] text-[var(--warn-text)]">
            <AlertCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[var(--warn-text)]" />
            <p className="leading-relaxed">{domainWarning}</p>
          </div>
        )}

        {searchWarning && hasResults && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-[12px] border border-[var(--warn-border)] bg-[var(--bg-card)] px-4 py-3 text-[13px] text-[var(--warn-text)]"
          >
            <AlertCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[var(--warn-text)]" />
            <p className="flex-1 leading-relaxed">{searchWarning}</p>
            <button
              type="button"
              onClick={() => setSearchWarning('')}
              aria-label="Ẩn cảnh báo"
              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        )}

        {!hasResults ? (
          <UploadZone
            goalId={goalId}
            isGoalLocked={isGoalLocked}
            onChangeGoal={handleChangeGoal}
            customPlan={customPlan}
            onOpenPersonalize={() => setPersonalizeOpen(true)}
            onScanImage={handleScanImage}
            onAnalyzeText={handleAnalyzeText}
            isProcessing={isProcessing}
          />
        ) : (
          <div className="animate-enter space-y-6">
            <OcrPanel
              imagePreviewUrl={imagePreviewUrl}
              dishCount={dishes.length}
              rawText={rawText}
              goalId={goalId}
              isGoalLocked={isGoalLocked}
              customPlan={customPlan}
              onOpenPersonalize={() => setPersonalizeOpen(true)}
              onChangeGoal={handleChangeGoal}
              onReanalyzeText={handleAnalyzeText}
              isProcessing={isProcessing}
            />

            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <DishListPanel
                  dishes={dishes}
                  selectedIds={selectedIds}
                  recommendedIds={recommendation?.recommendedDishIds || []}
                  recommendation={recommendation}
                  onToggleDish={handleToggleDish}
                  onApplyRecommendation={handleApplyRecommendation}
                />
              </div>

              <div className="lg:col-span-4">
                <EatCleanAdvisor
                  goalId={goalId}
                  customPlan={customPlan}
                  onOpenPersonalize={() => setPersonalizeOpen(true)}
                  selectedDishes={selectedDishes}
                  riceOptionId={riceOptionId}
                  onChangeRice={setRiceOptionId}
                  onToggleDish={handleToggleDish}
                  onClearTray={() => setSelectedIds([])}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-[var(--border-hairline)] py-6 text-center text-[12px] text-[var(--text-muted)]">
        CaloScan EatClean · Trợ lý đọc thực đơn cơm trưa & tính Calo
      </footer>

      {error && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="error-modal-title"
          onClick={() => setError('')}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-enter w-full max-w-md overflow-hidden rounded-[16px] border border-[var(--danger-border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
              <div className="flex items-center gap-2.5 text-[var(--danger-text)]">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--danger-soft)]">
                  <AlertCircle size={17} strokeWidth={1.75} />
                </span>
                <h2 id="error-modal-title" className="text-[15px] font-medium">
                  Thông báo thực đơn
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Đóng thông báo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-5 py-5">
              <p className="text-[14px] leading-relaxed text-[var(--danger-text)]">{error}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-3.5">
              {(error.includes('429') || (error.includes('403') && error.includes('OCR.space'))) && (
                <>
                  <a
                    href="https://ocr.space/ocrapi/freekey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)]"
                  >
                    Lấy key miễn phí
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSettingsOpen(true);
                    }}
                    className="inline-flex h-9 items-center rounded-[8px] bg-[var(--accent)] px-3.5 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
                  >
                    Nhập Key ngay
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setError('')}
                className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKeys={apiKeys}
        onSave={handleSaveKeys}
        serverConfig={serverConfig}
      />

      <PersonalizeModal
        isOpen={personalizeOpen}
        onClose={() => setPersonalizeOpen(false)}
        savedProfile={savedProfile}
        onApply={handleApplyPersonalize}
        onReset={handleResetPersonalize}
      />
    </div>
  );
}
