/**
 * Module 4: Eat Clean Advisor & Meal Recommendation System
 * Tối ưu hóa chọn món riêng biệt theo đặc thù dinh dưỡng của từng chế độ:
 * - Eat Clean: ưu tiên điểm Eat Clean cao nhất, chế biến ít dầu mỡ, cân bằng macro
 * - Giảm cân: tối ưu lượng Calo thấp nhất, tránh món nhiều béo/đường, giữ bữa dưới 450 kcal
 * - Tăng cơ / Gym: tối đa hóa Protein (chọn tới 2 món đạm cao + canh giàu đạm)
 * - Keto / Low-Carb: ép tinh bột (Carb) xuống mức tối thiểu, ưu tiên chất béo tốt & đạm (không cơm)
 */

export const DIET_GOALS = {
  eat_clean: {
    id: 'eat_clean',
    label: 'Eat Clean',
    targetCalories: 580,
    riceNote: 'Ăn kèm 1 chén cơm gạo lứt (170 kcal) hoặc 2/3 chén cơm trắng',
    description: 'Ưu tiên món hấp/luộc/áp chảo, ít dầu mỡ, cân bằng đạm và chất xơ',
  },
  weight_loss: {
    id: 'weight_loss',
    label: 'Giảm cân',
    targetCalories: 450,
    riceNote: 'Giới hạn 1/2 chén cơm (~105 kcal), ăn canh và rau trước để nhanh no',
    description: 'Giữ tổng năng lượng thấp dưới 450 kcal, ưu tiên món nhẹ bụng ít béo',
  },
  gym_muscle: {
    id: 'gym_muscle',
    label: 'Tăng cơ',
    targetCalories: 720,
    riceNote: 'Ăn kèm 1 chén cơm trắng (205 kcal) để nạp đủ năng lượng tập luyện',
    description: 'Tối đa hóa lượng Đạm (Protein ≥ 40g/bữa) để phục hồi và phát triển cơ',
  },
  keto: {
    id: 'keto',
    label: 'Keto',
    targetCalories: 550,
    riceNote: 'Không ăn cơm trắng và đồ uống có đường; bù năng lượng bằng đạm và chất béo tốt',
    description: 'Giới hạn tinh bột (Carb) cực thấp, ưu tiên đạm và chất béo tự nhiên',
  },
};

function scoreDishForGoal(dish, goalId) {
  switch (goalId) {
    case 'weight_loss':
      // Ưu tiên tuyệt đối Calo thấp + ít béo + điểm Eat Clean tốt
      return -dish.calories * 0.35 - dish.fat * 2.5 + dish.eatCleanScore * 8 + dish.protein * 0.5;

    case 'gym_muscle':
      // Ưu tiên tối đa Protein (đạm cao nhất thắng), chấp nhận calo vừa phải
      return dish.protein * 6.5 + dish.eatCleanScore * 3 - dish.fat * 0.6;

    case 'keto':
      // Phạt rất nặng Carb (tinh bột/đường), thưởng cao cho Fat tốt và Protein
      return -dish.carbs * 8.0 + dish.fat * 2.2 + dish.protein * 1.8 + (dish.eatCleanScore >= 5 ? 6 : -10);

    case 'eat_clean':
    default:
      // Cân bằng: ưu tiên điểm Eat Clean cao nhất (hấp/luộc/ít dầu), đạm tốt, ít béo xấu
      return dish.eatCleanScore * 16 + dish.protein * 0.9 - dish.fat * 1.2 - dish.carbs * 0.3;
  }
}

function sortByGoal(list, goalId) {
  return [...list].sort((a, b) => scoreDishForGoal(b, goalId) - scoreDishForGoal(a, goalId));
}

export const RICE_OPTIONS = [
  { id: 'none', label: 'Không cơm', calories: 0, protein: 0, carbs: 0, fat: 0 },
  { id: 'half_white', label: '½ chén cơm', calories: 105, protein: 2, carbs: 23, fat: 0 },
  { id: 'one_brown', label: '1 chén gạo lứt', calories: 170, protein: 4, carbs: 36, fat: 1.5 },
  { id: 'one_white', label: '1 chén trắng', calories: 205, protein: 4, carbs: 45, fat: 0.5 },
  { id: 'one_half_white', label: '1.5 chén trắng', calories: 310, protein: 6, carbs: 67.5, fat: 0.8 },
  { id: 'two_white', label: '2 chén trắng', calories: 410, protein: 8, carbs: 90, fat: 1 },
];

const RICE_LADDER = ['none', 'half_white', 'one_brown', 'one_white', 'one_half_white', 'two_white'];

function getRiceOption(id) {
  return RICE_OPTIONS.find((r) => r.id === id) || RICE_OPTIONS[0];
}

function pickInitialRiceId(goalId, effectiveTarget) {
  if (goalId === 'keto') return 'none';
  if (effectiveTarget < 380) return goalId === 'weight_loss' ? 'none' : 'half_white';
  if (effectiveTarget < 520) return 'half_white';
  if (effectiveTarget < 660) {
    if (goalId === 'weight_loss') return 'half_white';
    if (goalId === 'gym_muscle') return 'one_white';
    return 'one_brown';
  }
  if (effectiveTarget < 840) return 'one_white';
  if (effectiveTarget < 1040) return 'one_half_white';
  return 'two_white';
}

/**
 * Tạo gợi ý thực đơn combo chuyên biệt cho từng chế độ ăn từ danh sách món vừa quét,
 * tự động tăng/giảm số lượng món và lượng cơm sao cho sát nhất với mục tiêu Calo.
 */
export function buildEatCleanRecommendation(dishes = [], goalId = 'eat_clean', customTargetCalories = null) {
  const baseGoal = DIET_GOALS[goalId] || DIET_GOALS.eat_clean;
  const effectiveTarget =
    Number(customTargetCalories) >= 250 && Number(customTargetCalories) <= 1800
      ? Math.round(Number(customTargetCalories))
      : baseGoal.targetCalories;
  const goal = {
    ...baseGoal,
    targetCalories: effectiveTarget,
  };

  const mains = sortByGoal(
    dishes.filter((d) => d.category === 'mon_man'),
    goalId
  );
  const veggies = sortByGoal(
    dishes.filter((d) => d.category === 'mon_xao'),
    goalId
  );
  const soups = sortByGoal(
    dishes.filter((d) => d.category === 'mon_canh'),
    goalId
  );

  let suggestedRiceId = pickInitialRiceId(goalId, effectiveTarget);
  let suggestedRice = getRiceOption(suggestedRiceId);

  const recommendedItems = [];
  const chosenIds = new Set();
  const addItem = (dish) => {
    if (!dish || chosenIds.has(dish.id)) return false;
    recommendedItems.push(dish);
    chosenIds.add(dish.id);
    return true;
  };
  const currentDishCal = () => recommendedItems.reduce((s, d) => s + d.calories, 0);

  // Bước 1: Chọn bộ món cốt lõi theo đặc thù từng chế độ ăn
  if (goalId === 'gym_muscle') {
    if (mains[0]) addItem(mains[0]);
    if (mains[1] && mains[1].protein >= 15 && effectiveTarget >= 550) {
      addItem(mains[1]);
    }
    if (veggies[0]) addItem(veggies[0]);
    if (soups[0] && currentDishCal() + soups[0].calories + suggestedRice.calories <= effectiveTarget + 90) {
      addItem(soups[0]);
    }
  } else if (goalId === 'keto') {
    const lowCarbMains = mains.filter((d) => d.carbs <= 12);
    const chosenMains = lowCarbMains.length > 0 ? lowCarbMains : mains;

    if (chosenMains[0]) addItem(chosenMains[0]);
    if (chosenMains[1] && chosenMains[0].calories + chosenMains[1].calories <= effectiveTarget + 60) {
      addItem(chosenMains[1]);
    }
    const lowCarbVeggie = veggies.find((d) => d.carbs <= 10) || veggies[0];
    const lowCarbSoup = soups.find((d) => d.carbs <= 9) || soups[0];
    if (lowCarbVeggie) addItem(lowCarbVeggie);
    if (lowCarbSoup && currentDishCal() + lowCarbSoup.calories <= effectiveTarget + 60) {
      addItem(lowCarbSoup);
    }
  } else if (goalId === 'weight_loss') {
    const lightMain =
      mains.find((d) => d.calories <= 270 && d.eatCleanScore >= 6) ||
      [...mains].sort((a, b) => a.calories - b.calories)[0];
    const lightVeggie = [...veggies].sort((a, b) => a.calories - b.calories)[0];
    const lightSoup = [...soups].sort((a, b) => a.calories - b.calories)[0];

    if (lightMain) addItem(lightMain);
    if (lightVeggie) addItem(lightVeggie);
    if (lightSoup) {
      if (currentDishCal() + lightSoup.calories + suggestedRice.calories <= effectiveTarget + 40 || !lightVeggie) {
        addItem(lightSoup);
      }
    }
  } else {
    if (mains[0]) addItem(mains[0]);
    if (veggies[0]) addItem(veggies[0]);
    if (soups[0] && currentDishCal() + soups[0].calories + suggestedRice.calories <= effectiveTarget + 70) {
      addItem(soups[0]);
    }
  }

  // Bước 2: Tự động TĂNG thêm món nếu tổng Calo còn thiếu nhiều so với mục tiêu
  const maxDishes = effectiveTarget >= 1000 ? 6 : effectiveTarget >= 750 ? 5 : 4;
  const candidatePool = [
    ...mains,
    ...veggies,
    ...soups,
  ].filter((d) => (goalId === 'keto' ? d.carbs <= 14 : true));

  while (recommendedItems.length < maxDishes) {
    const currentTotal = currentDishCal() + suggestedRice.calories;
    const remaining = effectiveTarget - currentTotal;
    if (remaining < 90) break;

    const nextCandidate = candidatePool.find(
      (d) => !chosenIds.has(d.id) && currentTotal + d.calories <= effectiveTarget + 85
    );
    if (!nextCandidate) break;
    addItem(nextCandidate);
  }

  // Bước 3: Điều chỉnh lại lượng cơm nếu sau khi chọn món vẫn thiếu hoặc thừa Calo đáng kể (trừ Keto)
  if (goalId !== 'keto') {
    const dishCal = currentDishCal();
    // Nếu vẫn thiếu >= 90 kcal -> tăng bậc cơm lên nếu giúp tiến gần mục tiêu hơn
    let idx = RICE_LADDER.indexOf(suggestedRiceId);
    while (idx < RICE_LADDER.length - 1) {
      const curDiff = Math.abs(effectiveTarget - (dishCal + getRiceOption(RICE_LADDER[idx]).calories));
      const nextOpt = getRiceOption(RICE_LADDER[idx + 1]);
      const nextDiff = Math.abs(effectiveTarget - (dishCal + nextOpt.calories));
      if (dishCal + getRiceOption(RICE_LADDER[idx]).calories < effectiveTarget - 70 && nextDiff < curDiff) {
        idx += 1;
      } else {
        break;
      }
    }
    // Nếu bị vượt quá mục tiêu > 80 kcal -> hạ bậc cơm xuống nếu giúp sát mục tiêu hơn
    while (idx > 0) {
      const curTotal = dishCal + getRiceOption(RICE_LADDER[idx]).calories;
      const prevOpt = getRiceOption(RICE_LADDER[idx - 1]);
      if (curTotal > effectiveTarget + 80 && Math.abs(effectiveTarget - (dishCal + prevOpt.calories)) < Math.abs(effectiveTarget - curTotal)) {
        idx -= 1;
      } else {
        break;
      }
    }
    suggestedRiceId = RICE_LADDER[idx];
    suggestedRice = getRiceOption(suggestedRiceId);
  }

  // Danh sách món nên tránh tùy theo chế độ ăn
  let avoidDishes = [];
  if (goalId === 'keto') {
    avoidDishes = dishes
      .filter((d) => d.carbs >= 16)
      .sort((a, b) => b.carbs - a.carbs)
      .slice(0, 3);
  } else if (goalId === 'weight_loss') {
    avoidDishes = dishes
      .filter((d) => d.calories >= 330 || d.eatCleanScore <= 4)
      .sort((a, b) => b.calories - a.calories)
      .slice(0, 3);
  } else {
    avoidDishes = dishes
      .filter((d) => d.eatCleanScore <= 4)
      .sort((a, b) => a.eatCleanScore - b.eatCleanScore)
      .slice(0, 3);
  }

  const totals = recommendedItems.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const suggestedRiceCalories = suggestedRice.calories;
  const totalWithRice = totals.calories + suggestedRiceCalories;
  const totalProteinWithRice = totals.protein + suggestedRice.protein;
  const totalCarbsWithRice = totals.carbs + suggestedRice.carbs;

  const riceSummaryText =
    suggestedRice.calories > 0
      ? `${suggestedRice.label} (${suggestedRice.calories} kcal)`
      : 'Không ăn cơm';

  // Tóm tắt lý do cụ thể cho từng chế độ + mục tiêu Calo
  let summaryReason = `${recommendedItems.length} món + ${riceSummaryText} · Mục tiêu ${effectiveTarget} kcal`;
  if (goalId === 'gym_muscle') {
    summaryReason = `Nạp ${Math.round(totalProteinWithRice)}g Đạm từ ${recommendedItems.length} món + ${riceSummaryText} (mục tiêu ${effectiveTarget} kcal)`;
  } else if (goalId === 'keto') {
    summaryReason = `Chỉ ${Math.round(totalCarbsWithRice)}g Tinh bột, ${Math.round(totals.fat)}g Béo, ${Math.round(totals.protein)}g Đạm từ ${recommendedItems.length} món · Không cơm`;
  } else if (goalId === 'weight_loss') {
    summaryReason = `Tối ưu ${recommendedItems.length} món nhẹ calo + ${riceSummaryText} (mục tiêu ${effectiveTarget} kcal)`;
  } else {
    summaryReason = `Cân bằng ${recommendedItems.length} món ít dầu mỡ (${Math.round(totalProteinWithRice)}g Đạm) + ${riceSummaryText} (mục tiêu ${effectiveTarget} kcal)`;
  }

  const tips = [summaryReason];
  if (avoidDishes.length > 0) {
    tips.push(
      goalId === 'keto'
        ? `Nên tránh (nhiều tinh bột): ${avoidDishes.map((d) => `${d.name} (${d.carbs}g carb)`).join(', ')}`
        : `Nên hạn chế: ${avoidDishes.map((d) => `${d.name} (${d.calories} kcal)`).join(', ')}`
    );
  }

  return {
    goal,
    summaryReason,
    recommendedDishIds: recommendedItems.map((d) => d.id),
    recommendedItems,
    suggestedRiceOptionId: suggestedRice.id,
    suggestedRice,
    avoidDishes,
    totals: {
      ...totals,
      protein: totalProteinWithRice,
      carbs: totalCarbsWithRice,
      suggestedRiceCalories,
      totalWithRice,
    },
    tips,
  };
}
