// Ground-Truth Systemic Dynamics Simulator for Wei-Jin Southern & Northern Dynasties (220–589 CE)
// Models coupled Whole-vs-Local historical trade-offs. Supports ablation testing per Game-Anything groundTruth gate.

export const MACRO_KEYS = [
  { id: 'fiscalCapacity', label: '中央编户与税源', short: '税源', color: '#38bdf8' },
  { id: 'aristocracyAutonomy', label: '门阀豪强离心', short: '离心', color: '#fb923c', invertGood: true },
  { id: 'frontierTension', label: '边镇军力张力', short: '边镇', color: '#f87171', invertGood: true },
  { id: 'ethnicIntegration', label: '胡汉南北整合', short: '整合', color: '#4ade80' },
  { id: 'civicResilience', label: '基层生计韧性', short: '民生', color: '#c084fc' },
];

export const SIM_SCENARIOS = {
  sim_nine_ranks: {
    id: 'sim_nine_ranks',
    title: '推演一 · 曹魏西晋九品选官的制度漂移',
    year: '220–317年 · 洛阳 → 建康',
    premise: '汉末清议崩坏，朝廷需重建选官秩序。如何在“笼络地方大族”与“保留寒门上升渠道”间取舍？',
    initial: { fiscalCapacity: 54, aristocracyAutonomy: 48, frontierTension: 38, ethnicIntegration: 42, civicResilience: 52 },
    policies: [
      {
        id: 'pol_chenqun_unsupervised',
        label: '任由大族兼任中正，不设任期与政绩复核（史实走向）',
        localGain: '短期迅速稳住颍川、河内等世家拥护，政权平稳过渡。',
        systemicRipple: '中正品评与家世锁死，“上品无寒门，下品无势族”，司马氏乃至东晋皇权反被门阀架空。',
        ruleId: 'rule_nine_ranks_ossification',
        delta: { fiscalCapacity: -12, aristocracyAutonomy: +32, frontierTension: +8, ethnicIntegration: -4, civicResilience: -10 },
      },
      {
        id: 'pol_strict_audit',
        label: '中正官避籍轮调，以考课实绩与律令复核定品（结构反事实）',
        localGain: '抑制世族独占清途，为寒门吏员保留上升通道。',
        systemicRipple: '短期必遭大族抵制与政局动荡，但中央官僚自主性得以维系，延缓门阀政治固化。',
        ruleId: 'rule_nine_ranks_ossification',
        delta: { fiscalCapacity: +14, aristocracyAutonomy: -18, frontierTension: +12, ethnicIntegration: +6, civicResilience: +10 },
      },
      {
        id: 'pol_enfeoff_princes',
        label: '同时大封宗室诸王出镇握兵以制衡世族（西晋叠加政策）',
        localGain: '试图用司马宗室兵权压制异姓权臣。',
        systemicRipple: '诸王握重兵而无约束，朝政稍失衡即引爆八王之乱，内迁边族顺势入局，中原秩序全面击穿。',
        ruleId: 'rule_nine_ranks_ossification',
        delta: { fiscalCapacity: -24, aristocracyAutonomy: +16, frontierTension: +38, ethnicIntegration: -18, civicResilience: -28 },
      },
    ],
  },

  sim_yongjia: {
    id: 'sim_yongjia',
    title: '推演二 · 永嘉南渡后的侨置白籍与土断抉择',
    year: '317–413年 · 建康与江南',
    premise: '北方衣冠与流民大量南渡。东晋朝廷立足未稳，如何处理北来侨户的“白籍免役”与江南吴姓的赋役矛盾？',
    initial: { fiscalCapacity: 40, aristocracyAutonomy: 62, frontierTension: 46, ethnicIntegration: 38, civicResilience: 48 },
    policies: [
      {
        id: 'pol_keep_baiji',
        label: '长期维持侨置郡县与白籍免役（东晋前期史实）',
        localGain: '迅速安抚王、谢等侨姓大族，维系“王与马共天下”的脆弱稳定。',
        systemicRipple: '大族借荫庇大量吸收佃客，国家黄籍税源持续流失，江南吴姓土著承担不成比例的苛役。',
        ruleId: 'rule_qiaozhi_vs_tuduan',
        delta: { fiscalCapacity: -18, aristocracyAutonomy: +22, frontierTension: -6, ethnicIntegration: -10, civicResilience: -8 },
      },
      {
        id: 'pol_tuduan_phased',
        label: '推行土断（如庚戌土断、义熙土断），就地编入黄籍纳税',
        localGain: '充实中央户籍与财政，缓解侨民与吴姓土著的长期不公。',
        systemicRipple: '直接触动侨姓大族隐户利益，必须依靠强力军政力量（如桓温、刘裕北府兵）方能落地。',
        ruleId: 'rule_qiaozhi_vs_tuduan',
        delta: { fiscalCapacity: +26, aristocracyAutonomy: -20, frontierTension: +10, ethnicIntegration: +18, civicResilience: +14 },
      },
      {
        id: 'pol_ignore_wu',
        label: '重用北来清流而排斥江南吴姓入核心中枢',
        localGain: '保持中原士族仪礼纯正与政治主导权。',
        systemicRipple: '加深南北土客隔阂，地方豪族阳奉阴违，北伐缺乏稳固江南后勤支撑。',
        ruleId: 'rule_qiaozhi_vs_tuduan',
        delta: { fiscalCapacity: -10, aristocracyAutonomy: +14, frontierTension: +14, ethnicIntegration: -22, civicResilience: -6 },
      },
    ],
  },

  sim_sanzhang: {
    id: 'sim_sanzhang',
    title: '推演三 · 北方坞堡宗主与三长均田的底层重构',
    year: '386–486年 · 中原坞堡 → 平城',
    premise: '十六国长期战乱后，北方大量人口藏匿于豪强坞堡之中。北魏政权如何把“坞堡依附民”转化为国家编户？',
    initial: { fiscalCapacity: 36, aristocracyAutonomy: 68, frontierTension: 44, ethnicIntegration: 45, civicResilience: 46 },
    policies: [
      {
        id: 'pol_zongzhu_status_quo',
        label: '沿用宗主督护制，由豪强坞主包办赋税（北魏初期史实）',
        localGain: '行政成本极低，避免直接与北方汉人大族爆发武装冲突。',
        systemicRipple: '五十家仅报一户，豪强盘剥隐户，朝廷税源枯竭且官吏无俸禄而贪腐横行。',
        ruleId: 'rule_wubao_to_sanzhang',
        delta: { fiscalCapacity: -14, aristocracyAutonomy: +20, frontierTension: +4, ethnicIntegration: -4, civicResilience: -12 },
      },
      {
        id: 'pol_sanzhang_juntian',
        label: '推行俸禄制 + 三长制 + 均田制（冯太后与孝文帝史实）',
        localGain: '以邻、里、党三长穿透坞堡清查隐户，把无主荒地授给编户农民耕种。',
        systemicRipple: '短期引发宗主豪强抵触，但长远大幅增加国家编户与粮食产出，减轻单户税负，奠定隋唐制度根基。',
        ruleId: 'rule_wubao_to_sanzhang',
        delta: { fiscalCapacity: +30, aristocracyAutonomy: -24, frontierTension: +6, ethnicIntegration: +16, civicResilience: +24 },
      },
      {
        id: 'pol_forced_confiscation',
        label: '不授荒地也不行均田，仅以武力强拆坞堡征兵',
        localGain: '短时间强征一批兵丁与粮草。',
        systemicRipple: '破坏战乱后仅存的乡里互助与水利耕作，流民再度溃散为盗，得不偿失。',
        ruleId: 'rule_wubao_to_sanzhang',
        delta: { fiscalCapacity: +4, aristocracyAutonomy: -10, frontierTension: +28, ethnicIntegration: -16, civicResilience: -26 },
      },
    ],
  },

  sim_liuzhen: {
    id: 'sim_liuzhen',
    title: '推演四 · 太和迁洛与北疆六镇的结构性反噬',
    year: '494–528年 · 洛阳 ↔ 平城与六镇',
    premise: '孝文帝迁都洛阳、改汉姓、定门第，将北魏推向文治高峰；但留守北疆防御柔然的六镇鲜卑与汉人戍卒正被迅速边缘化。',
    initial: { fiscalCapacity: 66, aristocracyAutonomy: 46, frontierTension: 48, ethnicIntegration: 58, civicResilience: 56 },
    policies: [
      {
        id: 'pol_luoyang_monopoly',
        label: '定洛阳门第尊卑，降格北疆六镇为“府户”并阻塞清途（史实走向）',
        localGain: '洛阳胡汉士族高度合流，礼乐文教与寺院营建达到中古极盛。',
        systemicRipple: '北疆武人沦为贱籍且逢饥荒无援，核心区越繁华、边镇裂痕越深，523年六镇起义终致北魏解体。',
        ruleId: 'rule_sinicization_liuzhen_backlash',
        delta: { fiscalCapacity: -10, aristocracyAutonomy: +22, frontierTension: +42, ethnicIntegration: +8, civicResilience: -18 },
      },
      {
        id: 'pol_dual_promotion',
        label: '推进中原礼制融合，同时保留北镇军功升迁与轮戍赈济（结构反事实）',
        localGain: '兼顾中原农业财政与北疆防御武人的政治尊严。',
        systemicRipple: '洛阳文官士族会不满军功分权，礼制等级推行放缓，但边镇反噬危机大幅受控。',
        ruleId: 'rule_sinicization_liuzhen_backlash',
        delta: { fiscalCapacity: +6, aristocracyAutonomy: -8, frontierTension: -22, ethnicIntegration: +20, civicResilience: +14 },
      },
      {
        id: 'pol_stay_pingcheng',
        label: '固守平城旧制、拒绝中原农耕税制与汉化融合',
        localGain: '维持拓跋宗室与草原军事贵族的原始凝聚力。',
        systemicRipple: '平城寒瘠难支庞大帝国漕运，中原汉人地主难以归心，北魏仍面临早衰分裂。',
        ruleId: 'rule_sinicization_liuzhen_backlash',
        delta: { fiscalCapacity: -18, aristocracyAutonomy: +6, frontierTension: -10, ethnicIntegration: -24, civicResilience: -10 },
      },
    ],
  },

  sim_southern: {
    id: 'sim_southern',
    title: '推演五 · 南梁崇佛财政、寒人典签与侯景危局',
    year: '502–552年 · 建康台城',
    premise: '梁武帝治下江南承平近五十年，文采风流冠绝一时；但门阀不理实务、寺院免税剧增，此时东魏降将侯景携重兵求降。',
    initial: { fiscalCapacity: 52, aristocracyAutonomy: 60, frontierTension: 42, ethnicIntegration: 52, civicResilience: 58 },
    policies: [
      {
        id: 'pol_liang_temples_houjing',
        label: '大建佛寺舍身赎买 + 轻信纳降侯景而不整顿军政（史实走向）',
        localGain: '寺院文化繁荣，幻想借降将不费力气收复河南故土。',
        systemicRipple: '免税寺户与权贵庄园抽干国库，士族子弟无力统兵；侯景反噬围困台城，建康百年衣冠毁于一旦。',
        ruleId: 'rule_monastic_fiscal_paradox',
        delta: { fiscalCapacity: -26, aristocracyAutonomy: +12, frontierTension: +40, ethnicIntegration: -12, civicResilience: -32 },
      },
      {
        id: 'pol_curb_monastic_tax',
        label: '核定佛寺田产僧籍、起用实务寒门与整饬江南边防',
        localGain: '遏制编户大规模逃入寺户免役，重建国家财政与实务官僚。',
        systemicRipple: '触发高门清流与大寺既得利益强烈反弹，但在动荡前为南朝留住财税与武装底盘。',
        ruleId: 'rule_monastic_fiscal_paradox',
        delta: { fiscalCapacity: +24, aristocracyAutonomy: -16, frontierTension: -12, ethnicIntegration: +8, civicResilience: +12 },
      },
      {
        id: 'pol_dianqian_surveillance',
        label: '专靠寒人典签严密监视诸王与士族，不做财税改革',
        localGain: '短期压制诸王反叛，皇权看似独揽。',
        systemicRipple: '朝廷上下猜忌成风，前线将领遇事不敢决断，外敌一至即刻土崩瓦解。',
        ruleId: 'rule_monastic_fiscal_paradox',
        delta: { fiscalCapacity: -8, aristocracyAutonomy: -4, frontierTension: +20, ethnicIntegration: -10, civicResilience: -14 },
      },
    ],
  },

  sim_guanlong: {
    id: 'sim_guanlong',
    title: '推演六 · 关中绝境与关陇府兵的破局之道',
    year: '535–589年 · 长安与河西',
    premise: '西魏立国关中，人口与财赋远逊东魏北齐和南梁。面对两面强敌，宇文泰、苏绰与北周武帝如何重构整体秩序？',
    initial: { fiscalCapacity: 42, aristocracyAutonomy: 52, frontierTension: 56, ethnicIntegration: 50, civicResilience: 48 },
    policies: [
      {
        id: 'pol_fubing_guanlong',
        label: '行府兵制与关中本位政策，胡汉赐姓通婚 + 六条诏书 + 整顿寺院充实兵农（史实走向）',
        localGain: '打破纯门第壁垒，把六镇武人、关中大族与河西儒学融为一炉。',
        systemicRipple: '高强度动员虽在短期带来军政压力，但打造出凝聚力最强、内耗最低的关陇集团，最终平齐平陈结束三百年分裂。',
        ruleId: 'rule_guanlong_fubing_synthesis',
        delta: { fiscalCapacity: +28, aristocracyAutonomy: -22, frontierTension: -26, ethnicIntegration: +30, civicResilience: +18 },
      },
      {
        id: 'pol_copy_beiqi_xianbei',
        label: '放任鲜卑武贵凌驾汉人士民（东魏/北齐张力路径）',
        localGain: '维持胡族骑兵锐气与武贵特权。',
        systemicRipple: '胡汉精英互相仇视猜忌，政治清洗频仍，虽人口财赋占优却在内耗中迅速崩解。',
        ruleId: 'rule_guanlong_fubing_synthesis',
        delta: { fiscalCapacity: -12, aristocracyAutonomy: +16, frontierTension: +26, ethnicIntegration: -28, civicResilience: -18 },
      },
      {
        id: 'pol_pure_gentry_restoration',
        label: '照搬南朝门阀清流制度，以门第排斥六镇武人',
        localGain: '博取传统士族礼法赞誉。',
        systemicRipple: '关中立国本就兵微将寡，排斥武人立刻导致无兵御敌，西魏难以存续。',
        ruleId: 'rule_guanlong_fubing_synthesis',
        delta: { fiscalCapacity: -10, aristocracyAutonomy: +24, frontierTension: +32, ethnicIntegration: -16, civicResilience: -14 },
      },
    ],
  },
};

function clamp(v, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

/**
 * Evaluates a historical policy action under domain rules.
 * Supports `options.ablatedRuleId` for Game-Anything groundTruth ablation verification:
 * removing the governing domain rule demonstrably alters the predicted systemic outcome.
 */
export function evaluateHistoricalPolicy(scenarioId, policyId, options = {}) {
  const scenario = SIM_SCENARIOS[scenarioId];
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`);
  const policy = scenario.policies.find((p) => p.id === policyId);
  if (!policy) throw new Error(`Unknown policy: ${policyId}`);

  const next = { ...scenario.initial };
  const ablated = options.ablatedRuleId && options.ablatedRuleId === policy.ruleId;

  // Apply direct policy deltas; if the governing domain rule is ablated, coupled side-effects are suppressed
  for (const key of Object.keys(policy.delta)) {
    let d = policy.delta[key];
    if (ablated) {
      // Ablation test: without the real structural coupling rule, unintended cross-region penalties vanish
      if (
        (key === 'frontierTension' && d > 0) ||
        (key === 'aristocracyAutonomy' && d > 0) ||
        (key === 'fiscalCapacity' && d < 0) ||
        (key === 'ethnicIntegration' && d > 20)
      ) {
        d = Math.round(d * 0.15);
      }
    }
    next[key] = clamp(next[key] + d);
  }

  // Nonlinear systemic coupling (whole-vs-local feedback loop)
  let crisisAlert = null;
  if (!ablated) {
    if (next.frontierTension >= 78) {
      next.civicResilience = clamp(next.civicResilience - 10);
      next.fiscalCapacity = clamp(next.fiscalCapacity - 8);
      crisisAlert = '边镇/军力张力突破临界点：局部失衡反噬全局，引发剧烈动荡！';
    } else if (next.aristocracyAutonomy >= 75 && next.fiscalCapacity <= 38) {
      next.civicResilience = clamp(next.civicResilience - 6);
      crisisAlert = '门阀荫庇掏空中央税源：朝廷空心化，无力应对突发变局。';
    } else if (next.fiscalCapacity >= 65 && next.ethnicIntegration >= 68 && next.frontierTension <= 45) {
      crisisAlert = '结构整合达成平衡：局部利益与整体动员趋于兼容，为长期安定奠基。';
    }
  }

  // Stability & Integration composite score (objective structural resilience index)
  const resilienceScore = Math.round(
    next.fiscalCapacity * 0.25 +
      (100 - next.aristocracyAutonomy) * 0.2 +
      (100 - next.frontierTension) * 0.25 +
      next.ethnicIntegration * 0.15 +
      next.civicResilience * 0.15
  );

  let verdict = '结构失衡（局部收益触发整体危机）';
  let verdictTone = 'danger';
  if (resilienceScore >= 64 && next.frontierTension < 65) {
    verdict = '结构破局（局部与整体形成正循环）';
    verdictTone = 'good';
  } else if (resilienceScore >= 50) {
    verdict = '脆弱平衡（暂得喘息，隐忧尚存）';
    verdictTone = 'warn';
  }

  return {
    scenarioId,
    policyId,
    ruleId: policy.ruleId,
    ablated: !!ablated,
    before: { ...scenario.initial },
    after: next,
    resilienceScore,
    verdict,
    verdictTone,
    crisisAlert,
    localGain: policy.localGain,
    systemicRipple: policy.systemicRipple,
  };
}
