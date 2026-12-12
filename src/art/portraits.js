// Original early-2000s anime VN-inspired SVG portrait renderer (100% original art, zero copyrighted assets)
// Supports historically grounded Wei-Jin Southern & Northern Dynasties attire + 5 dramatic expressions.

export const CHARACTERS = {
  // Hub Archivist / Guide
  shushi: {
    id: 'shushi',
    name: '林栖微',
    title: '蝉庭守卷人',
    gender: 'female',
    skin: '#fbe4d3',
    skinShade: '#e5bea5',
    hair: '#1d2438',
    hairHi: '#3d4c73',
    eyeColor: '#2e5c78',
    robeMain: '#283d5e',
    robeAccent: '#d9c8a9',
    robeTrim: '#7aa5c9',
    costume: 'scholar_female',
    hairStyle: 'long_tied',
    headwear: 'jade_pin',
  },

  // Luoyang
  lu_chengzhi: {
    id: 'lu_chengzhi',
    name: '陆澄之',
    title: '太学故吏 · 河洛旧士',
    gender: 'male',
    skin: '#f6decb',
    skinShade: '#dbb59a',
    hair: '#2a262c',
    hairHi: '#514957',
    eyeColor: '#4a4356',
    robeMain: '#dcd5c7',
    robeAccent: '#36455c',
    robeTrim: '#9e8867',
    costume: 'weijin_wide_robe',
    hairStyle: 'topknot_long',
    headwear: 'longguan', // 笼冠 / 进贤冠
  },
  yuan_hong: {
    id: 'yuan_hong',
    name: '元弘（旧姓拓跋）',
    title: '洛阳太和改制书佐',
    gender: 'male',
    skin: '#f4d9c3',
    skinShade: '#d6ae8e',
    hair: '#222126',
    hairHi: '#494754',
    eyeColor: '#5c4b32',
    robeMain: '#7d2f34',
    robeAccent: '#e6d8be',
    robeTrim: '#c7a45b',
    costume: 'hybrid_court',
    hairStyle: 'court_bun',
    headwear: 'northern_cap',
  },
  luoyang_artisan: {
    id: 'luoyang_artisan',
    name: '沈阿青',
    title: '洛阳书肆刻工 · 佛寺旧户',
    gender: 'female',
    skin: '#f5dcc7',
    skinShade: '#d9b394',
    hair: '#2b2420',
    hairHi: '#594a41',
    eyeColor: '#694a38',
    robeMain: '#526152',
    robeAccent: '#cfc3ab',
    robeTrim: '#8b7355',
    costume: 'commoner_female',
    hairStyle: 'braid_bun',
    headwear: 'cloth_band',
  },

  // Jiankang & Jiangnan
  gu_yan: {
    id: 'gu_yan',
    name: '顾砚',
    title: '会稽吴姓里正',
    gender: 'male',
    skin: '#f5decc',
    skinShade: '#dab498',
    hair: '#242933',
    hairHi: '#4a5568',
    eyeColor: '#2f4e52',
    robeMain: '#385955',
    robeAccent: '#ebe3d3',
    robeTrim: '#a89674',
    costume: 'weijin_wide_robe',
    hairStyle: 'scholar_band',
    headwear: 'headscarf',
  },
  xie_qingyuan: {
    id: 'xie_qingyuan',
    name: '谢清远',
    title: '乌衣巷侨姓清谈名士',
    gender: 'male',
    skin: '#fce8d9',
    skinShade: '#e3c0a8',
    hair: '#27293d',
    hairHi: '#545982',
    eyeColor: '#48587a',
    robeMain: '#e7e5df',
    robeAccent: '#5f7494',
    robeTrim: '#b4c2d4',
    costume: 'weijin_wide_robe',
    hairStyle: 'flowing_loose',
    headwear: 'none',
  },
  shen_ji: {
    id: 'shen_ji',
    name: '沈季',
    title: '北府军故卒 · 南朝寒门书佐',
    gender: 'male',
    skin: '#ebd0b8',
    skinShade: '#c7a082',
    hair: '#262322',
    hairHi: '#4e4845',
    eyeColor: '#4f3b2e',
    robeMain: '#3d444d',
    robeAccent: '#993d3d',
    robeTrim: '#8a8275',
    costume: 'southern_officer',
    hairStyle: 'short_tied',
    headwear: 'iron_band',
  },

  // Yecheng & Wubao
  su_wuzhu: {
    id: 'su_wuzhu',
    name: '苏远山',
    title: '冀州乡野坞堡坞主',
    gender: 'male',
    skin: '#e8c9ae',
    skinShade: '#c29977',
    hair: '#3e3d42',
    hairHi: '#787680',
    eyeColor: '#4c3f34',
    robeMain: '#635343',
    robeAccent: '#b8a68e',
    robeTrim: '#3d332a',
    costume: 'wubao_elder',
    hairStyle: 'aged_tied',
    headwear: 'cloth_cap',
  },
  zhang_mou: {
    id: 'zhang_mou',
    name: '张景文',
    title: '十六国幕府汉儒参军',
    gender: 'male',
    skin: '#f2d9c4',
    skinShade: '#d1ae90',
    hair: '#252630',
    hairHi: '#4a4d61',
    eyeColor: '#3f495e',
    robeMain: '#474359',
    robeAccent: '#d9cbb4',
    robeTrim: '#9e7c4d',
    costume: 'weijin_wide_robe',
    hairStyle: 'topknot_long',
    headwear: 'longguan',
  },

  // Pingcheng & Six Garrisons
  heba_lie: {
    id: 'heba_lie',
    name: '贺拔烈',
    title: '怀朔镇戍卒 · 六镇府户',
    gender: 'male',
    skin: '#e6c4a8',
    skinShade: '#bd9271',
    hair: '#1f1d24',
    hairHi: '#464152',
    eyeColor: '#7a4b2a',
    robeMain: '#4a3a35',
    robeAccent: '#9e5338',
    robeTrim: '#b0a28d',
    costume: 'xianbei_armor',
    hairStyle: 'wild_braid',
    headwear: 'fur_trim',
  },
  hui_jue: {
    id: 'hui_jue',
    name: '慧觉',
    title: '平城石窟抄经僧',
    gender: 'male',
    skin: '#f2dac6',
    skinShade: '#d4b398',
    hair: '#3a3430',
    hairHi: '#5a524c',
    eyeColor: '#4c463d',
    robeMain: '#8c5335',
    robeAccent: '#b8834f',
    robeTrim: '#5c3422',
    costume: 'monk_kasaya',
    hairStyle: 'monk_shaved',
    headwear: 'none',
  },

  // Guanzhong & Hexi
  suo_ming: {
    id: 'suo_ming',
    name: '索明',
    title: '敦煌凉州经师',
    gender: 'female',
    skin: '#f7dfcb',
    skinShade: '#dab79a',
    hair: '#252229',
    hairHi: '#4c4654',
    eyeColor: '#3f5a69',
    robeMain: '#54687a',
    robeAccent: '#e6d6bc',
    robeTrim: '#c29053',
    costume: 'hexi_scholar',
    hairStyle: 'hexi_twin',
    headwear: 'ribbon',
  },
  li_chong: {
    id: 'li_chong',
    name: '李崇（赐姓大野）',
    title: '西魏关中府兵校尉',
    gender: 'male',
    skin: '#eccfb6',
    skinShade: '#c9a282',
    hair: '#1f2229',
    hairHi: '#454b59',
    eyeColor: '#3a4a5e',
    robeMain: '#2e3e4d',
    robeAccent: '#b59356',
    robeTrim: '#7c2f2f',
    costume: 'fubing_armor',
    hairStyle: 'short_tied',
    headwear: 'officer_cap',
  },
};

/**
 * Generates crisp original 2000s-anime-inspired bust SVG markup with live expression states:
 * 'calm' | 'thoughtful' | 'wry' | 'grave' | 'piercing'
 */
export function renderPortraitSVG(charId, expression = 'calm') {
  const c = CHARACTERS[charId] || CHARACTERS.shushi;
  const uid = `p_${c.id}_${expression}`;
  const isShadowed = expression === 'grave' || expression === 'piercing';
  const isPiercing = expression === 'piercing';

  // Eye geometry by expression
  const pupilR = isPiercing ? 3.2 : expression === 'grave' ? 4.3 : 5.4;
  const irisRy = isPiercing ? 7.2 : expression === 'thoughtful' ? 6.2 : 8.2;
  const lidDrop =
    expression === 'thoughtful' ? 5 : expression === 'wry' ? 3 : expression === 'grave' ? 4 : 0;

  // Eyebrows
  let leftBrow = 'M116,136 Q131,130 144,135';
  let rightBrow = 'M176,135 Q189,130 204,136';
  if (expression === 'thoughtful') {
    leftBrow = 'M116,138 Q131,134 144,139';
    rightBrow = 'M176,139 Q189,134 204,138';
  } else if (expression === 'wry') {
    leftBrow = 'M116,134 Q131,129 144,136';
    rightBrow = 'M176,139 Q189,131 204,133';
  } else if (expression === 'grave') {
    leftBrow = 'M116,141 Q132,135 145,142';
    rightBrow = 'M175,142 Q188,135 204,141';
  } else if (expression === 'piercing') {
    leftBrow = 'M115,134 L145,142';
    rightBrow = 'M205,134 L175,142';
  }

  // Mouth
  let mouth = 'M151,187 Q160,192 169,187';
  if (expression === 'thoughtful') mouth = 'M152,189 Q160,188 168,189';
  else if (expression === 'wry') mouth = 'M151,189 Q162,191 171,184';
  else if (expression === 'grave') mouth = 'M151,191 Q160,186 169,191';
  else if (expression === 'piercing') mouth = 'M153,190 L167,190';

  // Back hair layer
  let backHair = '';
  if (c.hairStyle === 'long_tied') {
    backHair = `
      <path d="M98,108 C84,165 82,255 90,340 L230,340 C238,255 236,165 222,108 Z" fill="${c.hair}" />
      <path d="M104,140 C95,210 95,270 100,330" stroke="${c.hairHi}" stroke-width="4" opacity="0.45" fill="none"/>
    `;
  } else if (c.hairStyle === 'flowing_loose') {
    backHair = `
      <path d="M96,105 C78,175 74,260 88,340 L232,340 C246,260 242,175 224,105 Z" fill="${c.hair}" />
      <path d="M92,165 Q80,235 94,300 M228,165 Q240,235 226,300" stroke="${c.hairHi}" stroke-width="5" opacity="0.35" fill="none"/>
    `;
  } else if (c.hairStyle === 'hexi_twin' || c.hairStyle === 'braid_bun') {
    backHair = `
      <ellipse cx="96" cy="148" rx="18" ry="26" fill="${c.hair}" />
      <ellipse cx="224" cy="148" rx="18" ry="26" fill="${c.hair}" />
      <path d="M92,168 C84,220 88,285 96,335 L112,335 C106,285 104,220 108,168 Z" fill="${c.hair}" />
      <path d="M228,168 C236,220 232,285 224,335 L208,335 C214,285 216,220 212,168 Z" fill="${c.hair}" />
    `;
  } else if (c.hairStyle === 'wild_braid') {
    backHair = `
      <path d="M95,120 C84,185 88,250 82,318 L112,310 C108,245 108,185 112,120 Z" fill="${c.hair}" />
      <path d="M225,120 C236,185 232,250 238,318 L208,310 C212,245 212,185 208,120 Z" fill="${c.hair}" />
    `;
  } else if (c.hairStyle !== 'monk_shaved') {
    backHair = `
      <path d="M104,115 C96,165 98,215 104,265 L216,265 C222,215 224,165 216,115 Z" fill="${c.hair}" />
    `;
  }

  // Headwear / topknot layer
  let headwear = '';
  if (c.headwear === 'longguan') {
    headwear = `
      <path d="M135,76 L142,40 Q160,33 178,40 L185,76 Z" fill="#1e222e" stroke="#475569" stroke-width="2"/>
      <path d="M132,74 Q160,82 188,74" stroke="${c.robeTrim}" stroke-width="4" fill="none"/>
      <line x1="126" y1="62" x2="194" y2="62" stroke="#d4c094" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (c.headwear === 'northern_cap' || c.headwear === 'officer_cap') {
    headwear = `
      <path d="M126,84 Q160,42 194,84 L188,92 Q160,78 132,92 Z" fill="#23202a" stroke="${c.robeTrim}" stroke-width="2"/>
      <circle cx="160" cy="68" r="5" fill="${c.robeTrim}"/>
    `;
  } else if (c.headwear === 'jade_pin') {
    headwear = `
      <circle cx="160" cy="64" r="16" fill="${c.hair}"/>
      <line x1="124" y1="68" x2="196" y2="58" stroke="#7dd3c0" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="196" cy="58" r="5" fill="#99e6d5" stroke="#2c5e54" stroke-width="1.5"/>
    `;
  } else if (c.headwear === 'headscarf' || c.headwear === 'cloth_cap') {
    headwear = `
      <path d="M110,95 Q160,48 210,95 L204,104 Q160,80 116,104 Z" fill="${c.robeMain}" stroke="#26221e" stroke-width="2"/>
      <path d="M116,96 Q160,82 204,96" stroke="${c.robeAccent}" stroke-width="3" fill="none"/>
    `;
  } else if (c.headwear === 'fur_trim') {
    headwear = `
      <path d="M108,92 Q160,54 212,92 L208,104 Q160,84 112,104 Z" fill="#594a42" stroke="#2b211c" stroke-width="2"/>
      <path d="M114,96 Q160,82 206,96" stroke="#c4b299" stroke-width="4" stroke-dasharray="6,4" fill="none"/>
    `;
  } else if (c.headwear === 'ribbon') {
    headwear = `
      <circle cx="132" cy="74" r="12" fill="${c.hair}"/>
      <circle cx="188" cy="74" r="12" fill="${c.hair}"/>
      <path d="M124,78 Q160,64 196,78" stroke="${c.robeTrim}" stroke-width="4" fill="none"/>
    `;
  } else if (c.headwear === 'cloth_band' || c.headwear === 'iron_band') {
    headwear = `
      <path d="M108,98 Q160,80 212,98" stroke="${c.headwear === 'iron_band' ? '#7b8794' : c.robeAccent}" stroke-width="7" fill="none"/>
    `;
  }

  // Front hair bangs
  let frontHair = '';
  if (c.hairStyle === 'monk_shaved') {
    frontHair = `
      <path d="M114,122 Q118,86 160,82 Q202,86 206,122" fill="none" stroke="#c7a588" stroke-width="1.5" opacity="0.5"/>
    `;
  } else {
    frontHair = `
      <path d="M104,132 C100,82 126,64 160,64 C194,64 220,82 216,132
               C210,108 198,98 188,128 C184,104 172,94 162,126
               C154,96 140,102 132,129 C124,102 112,110 104,132 Z"
            fill="${c.hair}" stroke="#12141c" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M118,96 Q142,84 160,88 Q180,84 202,96" stroke="${c.hairHi}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.65"/>
      <path d="M102,126 C98,162 104,195 113,216 C113,182 112,154 116,132 Z" fill="${c.hair}"/>
      <path d="M218,126 C222,162 216,195 207,216 C207,182 208,154 204,132 Z" fill="${c.hair}"/>
    `;
  }

  // Costume shoulders & collars (historically grounded silhouettes)
  let outfit = '';
  if (c.costume === 'xianbei_armor' || c.costume === 'fubing_armor') {
    // 裲裆铠 / 裤褶胡服
    outfit = `
      <path d="M52,360 C58,280 94,242 138,236 L182,236 C226,242 262,280 268,360 Z" fill="${c.robeMain}" stroke="#141820" stroke-width="2.2"/>
      <path d="M106,244 L160,290 L214,244 L232,360 L88,360 Z" fill="${c.robeAccent}" opacity="0.92" stroke="#1b1c22" stroke-width="2"/>
      <path d="M126,240 L126,358 M194,240 L194,358" stroke="${c.robeTrim}" stroke-width="5"/>
      <path d="M108,288 L212,288 M104,316 L216,316" stroke="#1c1f26" stroke-width="2" opacity="0.5"/>
      <path d="M134,234 L160,268 L186,234" fill="none" stroke="${c.robeTrim}" stroke-width="6"/>
    `;
  } else if (c.costume === 'monk_kasaya') {
    // 偏袒袈裟
    outfit = `
      <path d="M58,360 C66,282 100,244 140,238 L180,238 C220,244 254,282 262,360 Z" fill="${c.robeAccent}" stroke="#211814" stroke-width="2.2"/>
      <path d="M74,360 C84,296 118,256 156,242 L254,312 L262,360 Z" fill="${c.robeMain}" stroke="#211814" stroke-width="2"/>
      <path d="M110,275 L235,342 M95,305 L195,358" stroke="${c.robeTrim}" stroke-width="3" opacity="0.65"/>
    `;
  } else {
    // 魏晋交领右衽褒衣博带 / 汉胡朝服
    outfit = `
      <path d="M46,360 C56,276 92,240 138,236 L182,236 C228,240 264,276 274,360 Z" fill="${c.robeMain}" stroke="#161a24" stroke-width="2.2"/>
      <!-- Inner white/cream collar -->
      <path d="M134,234 L160,276 L186,234" fill="${c.robeAccent}" stroke="#232836" stroke-width="2"/>
      <!-- Crossed right-over-left lapels (交领右衽) -->
      <path d="M126,238 L184,328 L172,334 L114,244 Z" fill="${c.robeAccent}" stroke="#1f2430" stroke-width="1.8"/>
      <path d="M194,238 L148,308 L158,314 L204,244 Z" fill="${c.robeTrim}" stroke="#1f2430" stroke-width="1.8"/>
      <!-- Broad draping folds -->
      <path d="M84,278 Q106,315 96,358 M236,278 Q214,315 224,358" stroke="#11151f" stroke-width="2.2" opacity="0.28" fill="none"/>
    `;
  }

  // Facial shadow gradient for dramatic Higurashi-inspired intensity
  const browShadow = isShadowed
    ? `<rect x="104" y="102" width="112" height="58" rx="18" fill="url(#${uid}_shadow)" opacity="${isPiercing ? 0.78 : 0.48}"/>`
    : '';

  // Subtle blush or tear sheen if calm/grave
  const cheekDetail =
    expression === 'calm' && c.gender === 'female'
      ? `<ellipse cx="124" cy="170" rx="10" ry="4.5" fill="#e8958a" opacity="0.26"/>
         <ellipse cx="196" cy="170" rx="10" ry="4.5" fill="#e8958a" opacity="0.26"/>`
      : '';

  // Aged beard accent for elder Wubao leader
  const facialHair =
    c.id === 'su_wuzhu'
      ? `<path d="M148,198 Q160,214 172,198 Q168,224 160,226 Q152,224 148,198 Z" fill="#4f4d52" opacity="0.82"/>`
      : '';

  return `
  <svg viewBox="0 0 320 360" xmlns="http://www.w3.org/2000/svg" class="vn-portrait-svg expr-${expression}" role="img" aria-label="${c.name}">
    <defs>
      <linearGradient id="${uid}_shadow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#131629" stop-opacity="0.92"/>
        <stop offset="72%" stop-color="#1d213d" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#1d213d" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${uid}_iris" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#161b29"/>
        <stop offset="45%" stop-color="${c.eyeColor}"/>
        <stop offset="100%" stop-color="#9cc6e0"/>
      </linearGradient>
      <clipPath id="${uid}_eyeL"><ellipse cx="132" cy="153" rx="14" ry="${11 - lidDrop * 0.65}"/></clipPath>
      <clipPath id="${uid}_eyeR"><ellipse cx="188" cy="153" rx="14" ry="${11 - lidDrop * 0.65}"/></clipPath>
    </defs>

    <!-- Back Hair -->
    ${backHair}

    <!-- Body / Historical Robe -->
    ${outfit}

    <!-- Neck & Shadow -->
    <path d="M144,205 L144,244 Q160,256 176,244 L176,205 Z" fill="${c.skin}" stroke="#332622" stroke-width="1.4"/>
    <path d="M144,210 Q160,226 176,210 L176,226 Q160,236 144,226 Z" fill="${c.skinShade}" opacity="0.7"/>

    <!-- Ears -->
    <ellipse cx="107" cy="158" rx="7" ry="12" fill="${c.skin}" stroke="#3b2c26" stroke-width="1.5"/>
    <ellipse cx="213" cy="158" rx="7" ry="12" fill="${c.skin}" stroke="#3b2c26" stroke-width="1.5"/>

    <!-- Face Silhouette (classic early-2000s anime chin contour) -->
    <path d="M110,116 C108,162 118,194 148,211 Q160,217 172,211 C202,194 212,162 210,116 C208,82 186,74 160,74 C134,74 112,82 110,116 Z"
          fill="${c.skin}" stroke="#2f231f" stroke-width="1.9"/>

    <!-- Subtle cheek & nose shading -->
    ${cheekDetail}
    <path d="M159,164 L157,173 L161,174" fill="none" stroke="${c.skinShade}" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Eyes (Left & Right) -->
    <g class="portrait-eyes">
      <!-- Sclera -->
      <ellipse cx="132" cy="153" rx="14" ry="${11 - lidDrop * 0.65}" fill="#fcfcfd"/>
      <ellipse cx="188" cy="153" rx="14" ry="${11 - lidDrop * 0.65}" fill="#fcfcfd"/>

      <!-- Left Iris & Pupil -->
      <g clip-path="url(#${uid}_eyeL)">
        <ellipse cx="133" cy="154" rx="9" ry="${irisRy}" fill="url(#${uid}_iris)"/>
        <circle cx="133" cy="154" r="${pupilR}" fill="#0d111a"/>
        ${!isPiercing ? `<circle cx="128" cy="149" r="3" fill="#ffffff" opacity="0.92"/><circle cx="137" cy="159" r="1.4" fill="#ffffff" opacity="0.65"/>` : `<circle cx="129" cy="150" r="1.3" fill="#ffffff" opacity="0.45"/>`}
      </g>

      <!-- Right Iris & Pupil -->
      <g clip-path="url(#${uid}_eyeR)">
        <ellipse cx="187" cy="154" rx="9" ry="${irisRy}" fill="url(#${uid}_iris)"/>
        <circle cx="187" cy="154" r="${pupilR}" fill="#0d111a"/>
        ${!isPiercing ? `<circle cx="182" cy="149" r="3" fill="#ffffff" opacity="0.92"/><circle cx="191" cy="159" r="1.4" fill="#ffffff" opacity="0.65"/>` : `<circle cx="183" cy="150" r="1.3" fill="#ffffff" opacity="0.45"/>`}
      </g>

      <!-- Upper lashes -->
      <path d="M116,${149 + lidDrop * 0.5} Q132,${140 + lidDrop} 147,${149 + lidDrop * 0.4}" fill="none" stroke="#181924" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M173,${149 + lidDrop * 0.4} Q188,${140 + lidDrop} 204,${149 + lidDrop * 0.5}" fill="none" stroke="#181924" stroke-width="3.2" stroke-linecap="round"/>
      <!-- Lower subtle lid -->
      <path d="M122,163 Q132,165 142,163" fill="none" stroke="#5c4943" stroke-width="1.2" opacity="0.6"/>
      <path d="M178,163 Q188,165 198,163" fill="none" stroke="#5c4943" stroke-width="1.2" opacity="0.6"/>
    </g>

    <!-- Dramatic Brow Shadow (Higurashi-inspired tension beat) -->
    ${browShadow}

    <!-- Eyebrows -->
    <path d="${leftBrow}" fill="none" stroke="${c.hair}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${rightBrow}" fill="none" stroke="${c.hair}" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Mouth & Optional Beard -->
    <path d="${mouth}" fill="none" stroke="#66403a" stroke-width="2" stroke-linecap="round"/>
    ${facialHair}

    <!-- Front Hair & Headwear -->
    ${frontHair}
    ${headwear}
  </svg>`;
}
