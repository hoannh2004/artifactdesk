// Nội dung và hình minh họa của trang chủ. build.mjs lo phần khung trang.
const text = {
  vi: {
    nav: { types: 'Loại tài nguyên', demo: 'Dùng thử', faq: 'Hỏi đáp' },
    navLabel: 'Trong trang này',
    title: ['Mọi tài liệu,', 'trên một chiếc bàn'],
    intro: 'Lưu và tìm lại liên kết đến tài liệu, slide, báo cáo và artifact.',
    types: { document: 'Tài liệu', slides: 'Trình bày', sheet: 'Bảng tính', design: 'Thiết kế' },
    tidy: ['Dọn bàn', 'Bày ra lại'],
    files: { document: 'Ghi chú buổi họp', slides: 'Thuyết trình cuối kỳ', sheet: 'Kế hoạch chi tiêu', design: 'Sơ đồ hệ thống' },
    panelsTitle: 'Mỗi loại một màu, nhìn là nhận ra',
    panelsIntro: 'Thư viện nhận loại tài nguyên từ địa chỉ liên kết, nên bạn không phải tự gắn nhãn.',
    panels: {
      document: ['Tài liệu và ghi chú', 'Kế hoạch, biên bản họp, bài báo cần đọc lại. Tìm bằng vài chữ trong tên.', ['Google Docs', 'PDF', 'Word', 'Markdown']],
      slides: ['Slide thuyết trình', 'Bản trình bày nằm trong nhiều thư mục vẫn hiện chung một danh sách.', ['Google Slides', 'PowerPoint', 'Keynote']],
      sheet: ['Bảng tính và số liệu', 'Mở đúng bảng số liệu mà không phải lục lại tin nhắn cũ.', ['Google Sheets', 'Excel', 'CSV']],
      design: ['Bản thiết kế', 'Giao diện, sơ đồ và poster ở cạnh tài liệu của cùng dự án.', ['Figma', 'Canva']]
    },
    fileTitles: { document: 'Kế hoạch đồ án', slides: 'Báo cáo tiến độ', sheet: 'Số liệu thí nghiệm', design: 'Giao diện ứng dụng' },
    panelsPause: 'Tạm dừng chuyển động',
    mock: {
      document: {
        done: 'Đã xong', unit: 'việc',
        tasks: [['Khảo sát người dùng', 'Minh', '03/12'], ['Viết yêu cầu', 'Lan', '06/12'], ['Vẽ giao diện', 'Hà', '10/12'], ['Lập trình thư viện', 'Quân', '15/12'], ['Thử nghiệm', 'Lan', '19/12'], ['Nộp báo cáo', 'Minh', '22/12']]
      },
      slides: {
        page: 'Trang', cover: ['Báo cáo tiến độ', 'Tháng 12, nhóm 4'],
        stats: ['Kết quả chính', [['48', 'phỏng vấn'], ['86%', 'hài lòng'], ['12', 'lỗi đã sửa']]],
        chart: ['Lượt dùng theo tuần', ['T1', 'T2', 'T3', 'T4']],
        next: ['Việc tiếp theo', ['Hoàn thiện tìm kiếm', 'Thử với 20 người', 'Viết hướng dẫn']]
      },
      sheet: { runs: ['Lần 1', 'Lần 2', 'Lần 3'], stats: ['Trung bình', 'Cao nhất', 'Số mẫu'], days: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'] },
      design: { file: 'Giao diện ứng dụng', palette: 'Bảng màu', colors: ['Tím', 'Cam', 'Xanh lá', 'Xanh dương'], screen: 'Thư viện', rows: ['Kế hoạch đồ án', 'Số liệu thí nghiệm', 'Báo cáo tiến độ'], button: 'Mở tệp', person: 'Hà' }
    },
    demo: 'Gõ không dấu vẫn tìm thấy',
    demoIntro: 'Tìm theo tên hoặc lọc theo loại. Hãy thử với vài tài nguyên mẫu dưới đây.',
    search: 'Tìm tài nguyên mẫu',
    all: 'Tất cả',
    none: 'Không có tài nguyên mẫu nào khớp.',
    example: 'ke hoach',
    tileLabels: { signIn: 'Đăng nhập', light: 'Nền sáng', dark: 'Nền tối', system: 'Theo hệ thống' },
    tiles: {
      lock: ['Chỉ mở khi đã đăng nhập', 'Mỗi tài khoản chỉ thấy tài nguyên mình được quyền xem.'],
      type: ['Tiếng Việt và tiếng Anh', 'Đổi ngôn ngữ ngay trên thanh đầu trang.'],
      mode: ['Nền sáng hoặc nền tối', 'Theo hệ thống, hoặc chọn riêng cho trình duyệt này.']
    },
    faqTitle: 'Câu hỏi thường gặp',
    faq: [
      ['ArtifactDesk có giữ bản sao tệp của tôi không?', 'Với liên kết, thư viện chỉ lưu tên và địa chỉ. Tệp gốc vẫn nằm ở dịch vụ bạn đang dùng, cùng quyền truy cập ở đó.'],
      ['Ai xem được thư viện của tôi?', 'Người xem phải đăng nhập, và mỗi tài khoản chỉ thấy tài nguyên mình được quyền xem.'],
      ['Thư viện nhận loại tài nguyên bằng cách nào?', 'Dựa vào địa chỉ và đuôi tệp. Ví dụ, liên kết Figma vào nhóm Thiết kế, tệp .xlsx vào nhóm Bảng tính. Địa chỉ chưa nhận ra nằm ở nhóm Liên kết khác.'],
      ['Tôi cần gì để đăng ký?', 'Họ tên, địa chỉ email và mật khẩu.']
    ],
    closing: 'Mở thư viện của bạn',
    samples: [
      ['document', 'Kế hoạch đồ án', 'Google Docs'], ['sheet', 'Số liệu thí nghiệm', 'Google Sheets'],
      ['slides', 'Báo cáo tiến độ', 'Google Slides'], ['design', 'Giao diện ứng dụng', 'Figma'],
      ['sheet', 'Kế hoạch chi tiêu', 'Excel'], ['document', 'Ghi chú buổi họp', 'PDF'],
      ['design', 'Sơ đồ hệ thống', 'Figma'], ['slides', 'Thuyết trình cuối kỳ', 'PowerPoint']
    ]
  },
  en: {
    nav: { types: 'Resource types', demo: 'Try it', faq: 'Questions' },
    navLabel: 'On this page',
    title: ['All your files,', 'on one desk'],
    intro: 'Save and find links to documents, slides, reports, and artifacts.',
    types: { document: 'Documents', slides: 'Slides', sheet: 'Spreadsheets', design: 'Design' },
    tidy: ['Tidy the desk', 'Spread out again'],
    files: { document: 'Meeting notes', slides: 'Final presentation', sheet: 'Spending plan', design: 'System diagram' },
    panelsTitle: 'A color for every type',
    panelsIntro: 'The library reads the type from the link address, so you never have to label anything.',
    panels: {
      document: ['Documents and notes', 'Plans, meeting notes, papers to reread. A few letters of the name will find them.', ['Google Docs', 'PDF', 'Word', 'Markdown']],
      slides: ['Slide decks', 'Decks from many different folders show up in a single list.', ['Google Slides', 'PowerPoint', 'Keynote']],
      sheet: ['Spreadsheets and data', 'Open the right numbers without digging through old messages.', ['Google Sheets', 'Excel', 'CSV']],
      design: ['Design files', 'Interfaces, diagrams, and posters sit next to the documents they belong with.', ['Figma', 'Canva']]
    },
    fileTitles: { document: 'Project plan', slides: 'Progress report', sheet: 'Experiment data', design: 'App interface' },
    panelsPause: 'Pause the animations',
    mock: {
      document: {
        done: 'Done', unit: 'tasks',
        tasks: [['Interview users', 'Minh', 'Dec 3'], ['Write requirements', 'Lan', 'Dec 6'], ['Draw the screens', 'Ha', 'Dec 10'], ['Build the library', 'Quan', 'Dec 15'], ['Run the tests', 'Lan', 'Dec 19'], ['Hand in the report', 'Minh', 'Dec 22']]
      },
      slides: {
        page: 'Slide', cover: ['Progress report', 'December, team 4'],
        stats: ['Main results', [['48', 'interviews'], ['86%', 'satisfied'], ['12', 'bugs fixed']]],
        chart: ['Visits by week', ['W1', 'W2', 'W3', 'W4']],
        next: ['Next steps', ['Finish search', 'Test with 20 people', 'Write the guide']]
      },
      sheet: { runs: ['Run 1', 'Run 2', 'Run 3'], stats: ['Average', 'Highest', 'Samples'], days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
      design: { file: 'App interface', palette: 'Colors', colors: ['Violet', 'Coral', 'Green', 'Blue'], screen: 'Library', rows: ['Project plan', 'Experiment data', 'Progress report'], button: 'Open file', person: 'Ha' }
    },
    demo: 'Find it by name or by type',
    demoIntro: 'Search by name or filter by type. Try it with the sample resources below.',
    search: 'Search the samples',
    all: 'All',
    none: 'No sample resources match.',
    example: 'plan',
    tileLabels: { signIn: 'Sign in', light: 'Light', dark: 'Dark', system: 'Match system' },
    tiles: {
      lock: ['Open only after sign-in', 'Each account sees only the resources it has access to.'],
      type: ['Vietnamese and English', 'Switch languages from the bar at the top of the page.'],
      mode: ['Light or dark', 'Follow your system, or choose one for this browser.']
    },
    faqTitle: 'Common questions',
    faq: [
      ['Does ArtifactDesk keep a copy of my files?', 'For links, the library stores only the name and address. The original file stays in the service you already use, with the same permissions.'],
      ['Who can see my library?', 'Visitors have to sign in, and each account sees only the resources it has access to.'],
      ['How does the library know the resource type?', 'It reads the address and file extension. A Figma link goes under Design, for example, and an .xlsx file goes under Spreadsheets. Addresses it does not recognize go under Other links.'],
      ['What do I need to create an account?', 'Your name, an email address, and a password.']
    ],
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
const types = Object.keys(shapes);

export const shape = (type) => `<svg class="shape" data-type="${type}" viewBox="0 0 250 250" aria-hidden="true">${shapes[type]}</svg>`;
export const shapeTiles = () => types.map((type) => `<span>${shape(type)}</span>`).join('');

// Đồ vật trên mặt bàn ở đầu trang. Mỗi loại có một tờ lớn, một tệp nhỏ và hình của loại đó.
const sheets = {
  document: '<g class="faint"><rect x="16" y="56" width="138" height="9" rx="4.5"/><rect x="16" y="76" width="138" height="9" rx="4.5"/><rect x="16" y="96" width="96" height="9" rx="4.5"/><rect x="16" y="130" width="138" height="9" rx="4.5"/><rect x="16" y="150" width="70" height="9" rx="4.5"/></g><rect class="tone" x="16" y="176" width="58" height="20" rx="10"/>',
  slides: '<rect class="tone" x="14" y="52" width="142" height="88" rx="14"/><path d="M74 78v36l31-18z" fill="#1e1e1e"/><g class="faint"><rect x="14" y="152" width="42" height="34" rx="9"/><rect x="64" y="152" width="42" height="34" rx="9"/><rect x="114" y="152" width="42" height="34" rx="9"/></g>',
  sheet: '<g class="faint"><rect x="16" y="130" width="26" height="60" rx="8"/><rect x="53" y="104" width="26" height="86" rx="8"/><rect x="90" y="118" width="26" height="72" rx="8"/></g><rect class="tone" x="127" y="66" width="26" height="124" rx="8"/>',
  design: '<path d="M26 176C26 70 144 190 144 72" fill="none" stroke="var(--shape)" stroke-width="8" stroke-linecap="round"/><path d="M26 176v-60M144 72v62" stroke="#1e1e1e40" stroke-width="2.5"/><g fill="#1e1e1e"><circle cx="26" cy="176" r="9"/><circle cx="144" cy="72" r="9"/></g><g class="faint"><circle cx="26" cy="112" r="7"/><circle cx="144" cy="138" r="7"/></g>'
};
const pieces = (copy) => types.map((type) => `
        <div class="piece piece--sheet" data-type="${type}" data-piece><strong>${copy.fileTitles[type]}</strong><svg viewBox="0 0 170 208">${sheets[type]}</svg></div>
        <div class="piece piece--file" data-type="${type}" data-piece>${shape(type)}<strong>${copy.files[type]}</strong></div>
        <div class="piece piece--shape" data-type="${type}" data-piece>${shape(type)}</div>`).join('');

// Bản xem trước trong bốn tấm màu: một tệp mẫu đang mở, tự chạy hoặc bấm được, xem home.js.
// data-from: hiện từ bước đó trở đi. data-only: chỉ hiện ở đúng bước đó. data-values: giá trị của từng bước.
const mockBar = (type, title, source) => `<div class="mock-bar">${shape(type)}<strong>${title}</strong><small>${source}</small></div>`;
const runs = [[42, 58, 51, 67, 73, 60], [55, 49, 72, 80, 64, 88], [61, 77, 69, 92, 85, 96]];
const average = (values) => Math.round(values.reduce((sum, value) => sum + value) / values.length);
const mocks = {
  document: ({ done, unit, tasks }, title) => `${mockBar('document', title, 'Google Docs')}
    <p class="mock-line">${done} <b data-values="${tasks.map((_, index) => index + 1)}" data-count>1</b>/${tasks.length} ${unit}</p>
    <span class="meter" data-values="${tasks.map((_, index) => Math.round((index + 1) / tasks.length * 100))}"></span>
    <ul class="mock-tasks">${tasks.map(([task, person, date], index) => `<li><button type="button" data-from="${index}"><svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="7"/><path d="m7 12.5 3.5 3.5L17.5 8.5"/></svg><span>${task}</span><em>${person}</em><small>${date}</small></button></li>`).join('')}</ul>`,
  slides: ({ page, cover, stats, chart, next }, title) => {
    const names = [cover[0], stats[0], chart[0], next[0]];
    return `${mockBar('slides', title, 'Google Slides')}
    <div class="mock-deck" data-next>
      <div class="mock-slide mock-slide--cover" data-only="0"><h4>${cover[0]}</h4><p>${cover[1]}</p>${shape('slides')}</div>
      <div class="mock-slide" data-only="1"><h4>${stats[0]}</h4><dl>${stats[1].map(([value, label]) => `<div><dt>${value}</dt><dd>${label}</dd></div>`).join('')}</dl></div>
      <div class="mock-slide" data-only="2"><h4>${chart[0]}</h4><div class="mini-bars">${chart[1].map((label) => `<span><i></i>${label}</span>`).join('')}</div></div>
      <div class="mock-slide" data-only="3"><h4>${next[0]}</h4><ul>${next[1].map((item) => `<li>${item}</li>`).join('')}</ul></div>
    </div>
    <div class="mock-thumbs">${names.map((name, index) => `<button type="button" data-only="${index}"><b>${index + 1}</b>${name}</button>`).join('')}</div>
    <p class="mock-line">${page} <b data-values="1,2,3,4">1</b>/4</p><span class="meter" data-values="25,50,75,100"></span>`;
  },
  sheet: ({ runs: names, stats, days }, title) => `${mockBar('sheet', title, 'Google Sheets')}
    <div class="mock-tabs">${names.map((name, index) => `<button type="button" data-only="${index}">${name}</button>`).join('')}</div>
    <dl class="mock-stats">${[runs.map(average), runs.map((run) => Math.max(...run)), [120, 164, 210]].map((values, index) =>
      `<div><dt>${stats[index]}</dt><dd data-values="${values}" data-count>${values[0]}</dd></div>`).join('')}</dl>
    <div class="mock-chart">${days.map((day, index) => {
      const values = runs.map((run) => run[index]);
      return `<div data-values="${values}"><b data-values="${values}" data-count>${values[0]}</b><i></i><small>${day}</small></div>`;
    }).join('')}</div>`,
  design: ({ file, palette, colors, screen, rows, button, person }) => `${mockBar('design', file, 'Figma')}
    <div class="mock-canvas">
      <div class="mock-palette"><small>${palette}</small>${['design', 'slides', 'sheet', 'document'].map((type, index) => `<button type="button" data-type="${type}" data-only="${index}" aria-label="${colors[index]}"></button>`).join('')}</div>
      <div class="mock-phone" data-next><header>${screen}</header>${rows.map((row) => `<p><i></i>${row}</p>`).join('')}<span>${button}</span></div>
      <div class="mock-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 2.5 20 11l-7 2-3.5 7z"/></svg><b>${person}</b></div>
    </div>`
};

// Ba ô tính năng dùng được luôn: đăng nhập, đổi ngôn ngữ và đổi nền (theme.js nhận data-theme-option).
const tileArt = {
  lock: ({ signIn }, lang, loginPath) => {
    const label = `${signIn} <span aria-hidden="true">→</span>`;
    return `<div class="lock-art"><span class="lock-dots" aria-hidden="true">${'<i></i>'.repeat(8)}</span>${loginPath === null
      ? `<span class="lock-enter" aria-hidden="true">${label}</span>` : `<a class="lock-enter" href="${loginPath}">${label}</a>`}</div>`;
  },
  type: (_, lang) => `<div class="type-art">${[['vi', '/', 'Tiếng Việt'], ['en', '/en/', 'English']].map(([code, path, label]) =>
    `<a href="${path}" lang="${code}" hreflang="${code}"${code === lang ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</div>`,
  mode: ({ light, dark, system }) => `<div class="mode-art">
    <button type="button" class="mode-window" data-theme-option="light" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ff8e61"/></svg>${light}</button>
    <button type="button" class="mode-window mode-window--dark" data-theme-option="dark" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9.5 9.5 0 1 0 9 12.5A8 8 0 0 1 12 3z" fill="#4c9bff"/></svg>${dark}</button>
    <button type="button" class="mode-system" data-theme-option="system" aria-pressed="false">${system}</button></div>`
};

const pauseIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="pause" d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z"/><path class="play" d="M4 2v12l10-6z"/></svg>';

export const homeIntro = (lang) => text[lang].intro;

export function homeNav(lang) {
  const { nav, navLabel } = text[lang];
  return `<nav class="topnav" aria-label="${navLabel}">${Object.entries(nav).map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav>`;
}

export function homeBody(lang, actions, closing, loginPath) {
  const copy = text[lang];
  const chip = (attribute, type, label, pressed) => `<button type="button" class="chip" ${attribute}="${type}" aria-pressed="${pressed}">${type && shape(type)}${label}</button>`;
  const head = (id, title, intro) => `<div class="section-head"><h2 id="${id}">${title}</h2><p>${intro}</p></div>`;
  return `
  <main class="home">
    <section class="desk" aria-labelledby="welcome" data-desk>
      <div class="pieces" aria-hidden="true">${pieces(copy)}
      </div>
      <div class="desk-copy">
        <h1 id="welcome">${copy.title.map((line) => `<span>${line}</span>`).join(' ')}</h1>
        <p>${copy.intro}</p>
        ${actions}
      </div>
      <button type="button" class="button desk-tidy" data-tidy data-on="${copy.tidy[1]}">${copy.tidy[0]}</button>
    </section>
    <section class="shell section" id="types" aria-labelledby="types-title">
      ${head('types-title', copy.panelsTitle, copy.panelsIntro)}
      <div class="panels" data-panels>${types.map((type) => {
        const [title, description, sources] = copy.panels[type];
        return `<article class="panel" data-type="${type}" data-lean>
          <span class="panel-shape" aria-hidden="true">${shape(type)}</span>
          <div class="panel-copy">${shape(type)}<h3>${title}</h3><p>${description}</p>
            <ul class="panel-sources">${sources.map((source) => `<li>${source}</li>`).join('')}</ul></div>
          <div class="mock mock--${type}" role="group" aria-label="${copy.fileTitles[type]}" data-mock data-step="0">${mocks[type](copy.mock[type], copy.fileTitles[type])}</div>
        </article>`;
      }).join('')}</div>
      <div class="panels-pause"><button type="button" class="chip" data-panels-pause aria-pressed="false">${pauseIcon}${copy.panelsPause}</button></div>
    </section>
    <section class="shell section" id="demo" aria-labelledby="demo-title" data-demo data-example="${copy.example}">
      ${head('demo-title', copy.demo, copy.demoIntro)}
      <div class="demo-box">
        <div class="demo-controls">
          <input type="search" id="demo-search" aria-label="${copy.search}" placeholder="${copy.search}" autocomplete="off">
          <div class="demo-types" role="group" aria-label="${copy.nav.types}">
            ${chip('data-demo-type', '', copy.all, true)}${types.map((type) => chip('data-demo-type', type, copy.types[type], false)).join('')}
          </div>
        </div>
        <div class="demo-stage">
          <ul class="demo-items">${copy.samples.map(([type, title, source]) =>
            `<li data-type="${type}">${shape(type)}<strong>${title}</strong><small>${source}</small></li>`).join('')}</ul>
          <p class="demo-none" role="status" data-demo-none data-message="${copy.none}"></p>
        </div>
      </div>
      <div class="bento">${Object.entries(copy.tiles).map(([id, [title, description]]) =>
        `<article class="tile tile--${id}"><h3>${title}</h3><p>${description}</p>${tileArt[id](copy.tileLabels, lang, loginPath)}</article>`).join('')}</div>
    </section>
    <section class="shell section faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">${copy.faqTitle}</h2>
      <div class="faq-list">${copy.faq.map(([question, answer], index) =>
        `<details${index ? '' : ' open'}><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div>
    </section>
    ${closing && `<section class="home-closing" aria-labelledby="closing-title" data-closing>
      <h2 id="closing-title">${copy.closing}</h2>${closing}
      <div class="closing-shapes" aria-hidden="true">${types.map(shape).join('')}</div>
    </section>`}
  </main>`;
}
