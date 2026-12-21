// Nội dung và hình minh họa của trang chủ. build.mjs lo phần khung trang.
const text = {
  vi: {
    title: ['Thư viện riêng', 'cho công việc.'],
    intro: 'Lưu và tìm lại liên kết đến tài liệu, slide, báo cáo và artifact.',
    types: { document: 'Tài liệu', slides: 'Trình bày', sheet: 'Bảng tính', design: 'Thiết kế' },
    demo: 'Gõ không dấu vẫn tìm thấy',
    demoIntro: 'Tìm theo tên hoặc lọc theo loại. Hãy thử với vài tài nguyên mẫu dưới đây.',
    search: 'Tìm tài nguyên mẫu',
    filter: 'Loại tài nguyên',
    all: 'Tất cả',
    none: 'Không có tài nguyên mẫu nào khớp.',
    example: 'ke hoach',
    closing: 'Mở thư viện của bạn',
    samples: [
      ['document', 'Kế hoạch đồ án', 'Google Docs'], ['sheet', 'Số liệu thí nghiệm', 'Google Sheets'],
      ['slides', 'Báo cáo tiến độ', 'Google Slides'], ['design', 'Giao diện ứng dụng', 'Figma'],
      ['sheet', 'Kế hoạch chi tiêu', 'Excel'], ['document', 'Ghi chú buổi họp', 'PDF'],
      ['design', 'Sơ đồ hệ thống', 'Figma'], ['slides', 'Thuyết trình cuối kỳ', 'PowerPoint']
    ]
  },
  en: {
    title: ['Your personal', 'resource library.'],
    intro: 'Save and find links to documents, slides, reports, and artifacts.',
    types: { document: 'Documents', slides: 'Slides', sheet: 'Spreadsheets', design: 'Design' },
    demo: 'Find it by name or by type',
    demoIntro: 'Search by name or filter by type. Try it with the sample resources below.',
    search: 'Search the samples',
    filter: 'Resource type',
    all: 'All',
    none: 'No sample resources match.',
    example: 'plan',
    closing: 'Open your library',
    samples: [
      ['document', 'Project plan', 'Google Docs'], ['sheet', 'Experiment data', 'Google Sheets'],
      ['slides', 'Progress report', 'Google Slides'], ['design', 'App interface', 'Figma'],
      ['sheet', 'Spending plan', 'Excel'], ['document', 'Meeting notes', 'PDF'],
      ['design', 'System diagram', 'Figma'], ['slides', 'Final presentation', 'PowerPoint']
    ]
  }
};

const shapes = {
  document: '<rect width="250" height="250" rx="58"/>',
  slides: '<circle cx="125" cy="125" r="125"/>',
  sheet: '<path d="M102 14a26 26 0 0 1 46 0l99 190a26 26 0 0 1-23 38H26a26 26 0 0 1-23-38z"/>',
  design: '<path d="M0 60A60 60 0 0 1 60 0c105 0 190 85 190 190a60 60 0 0 1-60 60H60a60 60 0 0 1-60-60z"/>'
};

const shape = (type) => `<svg class="shape" data-type="${type}" viewBox="0 0 250 250" aria-hidden="true">${shapes[type]}</svg>`;

// Mỗi hình có hai lớp: .fly bay vào lúc mở trang, .drift nghiêng nhẹ theo con trỏ.
function art(types) {
  const scenes = {
    document: [0, 0, `<rect class="paper" x="62" y="34" width="126" height="146" rx="14"/>
      <g class="lines"><path d="M84 66h54"/><path d="M84 92h82"/><path d="M84 116h82"/><path d="M84 140h46"/></g>`, 125, 220],
    slides: [270, 0, `<rect class="paper" x="70" y="58" width="110" height="78" rx="13"/><path class="play" d="M112 80v34l30-17z"/>`, 125, 180],
    sheet: [0, 270, `<g class="bars"><rect x="80" y="128" width="26" height="52" rx="7"/><rect x="112" y="84" width="26" height="96" rx="7"/><rect x="144" y="110" width="26" height="70" rx="7"/></g>`, 125, 220],
    design: [270, 270, `<path class="handles" d="M52 164V92M182 164v-72"/><path class="curve" d="M52 164C52 40 182 220 182 92"/>
      <g class="nodes"><circle cx="52" cy="164" r="11"/><circle cx="182" cy="92" r="11"/></g>`, 116, 220]
  };
  return `<svg class="home-art" viewBox="-10 -10 540 540" role="img" aria-label="${Object.values(types).join(', ')}" data-art>
    ${Object.entries(scenes).map(([type, [x, y, scene, labelX, labelY]]) => `<g transform="translate(${x} ${y})"><g class="fly" data-type="${type}"><g class="drift">
      <g class="shape">${shapes[type]}</g>${scene}<text x="${labelX}" y="${labelY}" text-anchor="middle">${types[type]}</text>
    </g></g></g>`).join('')}
  </svg>`;
}

export const homeIntro = (lang) => text[lang].intro;

export function homeBody(lang, actions, closing) {
  const copy = text[lang];
  const chip = (type, label) => `<button type="button" data-demo-type="${type}" aria-pressed="${type === ''}">${type && shape(type)}${label}</button>`;
  return `
  <main class="home">
    <section class="shell home-hero" aria-labelledby="welcome">
      <div class="home-copy">
        <h1 id="welcome">${copy.title.map((line) => `<span>${line}</span>`).join(' ')}</h1>
        <p>${copy.intro}</p>
        ${actions}
      </div>
      ${art(copy.types)}
    </section>
    <section class="home-demo" aria-labelledby="demo-title" data-demo data-example="${copy.example}">
      <div class="shell">
        <h2 id="demo-title">${copy.demo}</h2>
        <p>${copy.demoIntro}</p>
        <div class="demo-controls">
          <input type="search" id="demo-search" aria-label="${copy.search}" placeholder="${copy.search}" autocomplete="off">
          <div class="demo-types" role="group" aria-label="${copy.filter}">
            ${chip('', copy.all)}${Object.entries(copy.types).map(([type, label]) => chip(type, label)).join('')}
          </div>
        </div>
        <div class="demo-stage">
          <ul class="demo-items">${copy.samples.map(([type, title, source]) =>
            `<li data-type="${type}">${shape(type)}<strong>${title}</strong><small>${source}</small></li>`).join('')}</ul>
          <p class="demo-none" role="status" data-demo-none data-message="${copy.none}"></p>
        </div>
      </div>
    </section>
    ${closing && `<section class="home-closing" aria-labelledby="closing-title">
      <div class="shell"><h2 id="closing-title">${copy.closing}</h2>${closing}</div>
      <div class="closing-shapes" aria-hidden="true">${Object.keys(shapes).map(shape).join('')}</div>
    </section>`}
  </main>`;
}
