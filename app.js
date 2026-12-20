(() => {
  'use strict';
  const { models, estimate, today, daysLeft, nextDue, validSub, summaries } = window.Toolbox;
  const $ = (id) => document.getElementById(id);
  const icons = {
    calc: '<rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M8 7h8M8 11.5h.1M12 11.5h.1M16 11.5h.1M8 15h.1M12 15h.1M16 15v3M8 18h.1M12 18h.1"/>',
    calendar:
      '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M7.5 2.5v4m9-4v4M3 10h18M8 14h2m4 0h2m-8 3.5h2"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    globe:
      '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.1" ry="9.5"/><path d="M2.5 12h19"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    moon: '<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M15.5 5V4A1.5 1.5 0 0 0 14 2.5H4A1.5 1.5 0 0 0 2.5 4v10A1.5 1.5 0 0 0 4 15.5h1"/>',
    reset: '<path d="M3.5 10a8.5 8.5 0 1 1 1.3 7M3.5 4.5V10H9"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    settings:
      '<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
    chart: '<path d="M10 3a9 9 0 1 0 11 11H10Z"/><path d="M14 2.6V10h7.4A9 9 0 0 0 14 2.6Z"/>',
    bars: '<path d="M4 20h16M6 16v-5m6 5V4m6 12V8" stroke-width="2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 0 1 5 .6c0 2.2-2.5 2.2-2.5 4M12 17h.01"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    book: '<path d="M12 6C9 3.5 5 4 2.5 4.6v14c3-.8 6.5-1 9.5 1 3-2 6.5-1.8 9.5-1v-14C19 4 15 3.5 12 6Zm0 0v13"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    edit: '<path d="m4 15-1 6 6-1L20 9a2.8 2.8 0 0 0-5-5zM13 6l5 5"/>',
    trash:
      '<path d="M3 6h18m-16 0 1.4 13a2 2 0 0 0 2 2h7.2a2 2 0 0 0 2-2L19 6M9 6V3h6v3m-5 4v7m4-7v7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
    money:
      '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
    sort: '<path d="M3 6h18M3 12h12M3 18h6"/>',
  };
  function icon(name, size = 18) {
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  }
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const storage = {
    get(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem('aitb:v1:' + key)) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('aitb:v1:' + key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
  };
  let en = storage.get('en', false) === true;
  let dark = storage.get('dark', false) === true;
  const t = (zh, english) => (en ? english : zh);
  const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  function money(n, fine = false) {
    if (!n) return '$0.00';
    if (n < 0.000001) return '<$0.000001';
    const digits = fine || n < 0.01 ? 6 : 2;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: digits });
  }
  const names = () => [
    t('普通输入', 'Uncached input'),
    t('缓存输入', 'Cached input'),
    t('输出', 'Output'),
  ];
  const logo = (m) =>
    m.icon
      ? `<img class="provider ${m.icon}" alt="" src="./assets/${m.icon}.svg">`
      : icon('settings', 21);
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
  }
  function modal(title, html, small = false) {
    const d = $('dialog');
    d.className = small ? 'small' : '';
    d.innerHTML = `<div class="section-head"><h2 id="modalTitle">${title}</h2><button class="plain" id="closeDialog" aria-label="${t('关闭', 'Close')}">${icon('close', 21)}</button></div>${html}`;
    d.setAttribute('aria-labelledby', 'modalTitle');
    $('closeDialog').onclick = () => d.close();
    d.showModal();
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast(t('已复制到剪贴板', 'Copied to clipboard'));
    } catch {
      modal(t('手动复制', 'Copy manually'), `<textarea readonly id="manual">${esc(text)}</textarea>`);
      $('manual').select();
    }
  }
  const defaults = { input: 10000, output: 2000, cache: 40, calls: 100, days: 30 };
  let usage = { ...defaults },
    selected = 0,
    custom = { input: 1, cached: 0.1, output: 5 },
    sort = 'cost';
  const current = () => models[selected] || { ...custom, name: t('自定义模型', 'Custom model') };
  const pages = () => ({
    calculator: [t('费用计算', 'Calculator'), 'calc', t('Token 费用计算器', 'Token cost calculator')],
    subscriptions: [t('订阅管理', 'Subscriptions'), 'calendar', t('订阅管理', 'Subscriptions')],
    errors: [t('错误查询', 'Error lookup'), 'search', t('API 错误查询', 'API error lookup')],
  });
  function page() {
    const id = location.hash.slice(1);
    return Object.hasOwn(pages(), id) ? id : 'calculator';
  }
  function header() {
    document.documentElement.lang = en ? 'en' : 'zh-CN';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const active = page();
    document.title = pages()[active][2] + ' · AI Toolbox';
    $('top').innerHTML = `<div class="wrap topbar">
    <a class="brand" href="#calculator"><img src="./assets/mark.svg" alt="" width="35" height="35">AI Toolbox</a>
    <nav aria-label="${t('工具', 'Tools')}">${Object.entries(pages())
      .map(
        ([id, [name, sym]]) =>
          `<a href="#${id}" ${id === active ? 'aria-current="page"' : ''}>${icon(sym, 18)}${name}</a>`,
      )
      .join('')}</nav>
    <div class="prefs"><button class="plain" id="lang" aria-label="${t('Switch to English', '切换到简体中文')}">${icon('globe', 18)}${t('EN', '中文')}</button>
    <span></span><button class="plain" id="theme" aria-label="${dark ? t('浅色模式', 'Light mode') : t('深色模式', 'Dark mode')}">${icon(dark ? 'sun' : 'moon', 20)}</button></div>
  </div>`;
    $('lang').onclick = () => {
      en = !en;
      storage.set('en', en);
      render();
    };
    $('theme').onclick = () => {
      dark = !dark;
      storage.set('dark', dark);
      header();
      $('theme').focus();
    };
    $('foot').innerHTML =
      `<span>AI Toolbox <b>v0.1.0</b></span><span>${icon('lock', 15)}${t('数据仅保存在当前浏览器', 'Data stays in this browser')}</span><button class="plain" id="about">${t('关于工具箱', 'About')} · MIT</button>`;
    $('about').onclick = () =>
      modal(
        t('关于 AI Toolbox', 'About AI Toolbox'),
        `<p>${t('三个可以离线使用的小工具，帮助你估算模型调用费用、记录订阅和排查错误。无需登录或 API 密钥。', 'Three offline tools for estimating model costs, tracking renewals and diagnosing API errors. No login or API key needed.')}</p><p>${t('订阅和偏好保存在此浏览器中。清除网站数据或更换浏览器后，原记录将不可见。', 'Subscriptions and preferences are local to this browser. Clearing site data or changing browsers removes access to these records.')}</p><p>AI Toolbox v0.1.0 · MIT License<br>© 2026 AI Toolbox contributors</p><p>${t('模型图标来自', 'Model icons by')} <a href="https://github.com/lobehub/lobe-icons" target="_blank" rel="noreferrer">LobeHub</a> · MIT</p>`,
        true,
      );
  }
  function intro(subtitle, actions = '') {
    return `<div class="intro"><div><h1>${pages()[page()][2]}</h1><p>${subtitle}</p></div>${actions ? '<div class="actions">' + actions + '</div>' : ''}</div>`;
  }
  function field(id, title, value, unit, max = 99999999, min = 0, step = 1) {
    return `<label class="field"><span>${title}</span><span class="control">
  <input id="${id}" type="number" min="${min}" max="${max}" step="${step}" inputmode="${step === 1 ? 'numeric' : 'decimal'}" value="${value}" required>
  ${unit ? '<small>' + unit + '</small>' : ''}</span></label>`;
  }
  function wave() {
    // A ribbon of fine contour lines drawn locally. No bitmap or remote assets.
    let paths = '';
    for (let i = 0; i < 49; i++) {
      const f = i / 48;
      paths += `<path opacity="${(0.22 + 0.55 * (1 - f)).toFixed(2)}" d="M-10 ${123 + f * 55} C110 ${115 + f * 100} 145 ${38 + f * 128} 236 ${102 + f * 44} S354 ${176 - f * 153} 445 ${80 - f * 27} S542 ${14 + f * 56} 612 ${12 + f * 65}"/>`;
    }
    return `<svg class="wave" viewBox="0 0 580 205" preserveAspectRatio="none" aria-hidden="true"><defs>
  <linearGradient id="stroke"><stop stop-color="#b5aaff" stop-opacity="0"/><stop offset=".36" stop-color="#c5c1ff" stop-opacity=".18"/><stop offset=".65" stop-color="#a6b8ff"/><stop offset=".92" stop-color="#f2e6ff"/><stop offset="1" stop-color="#ccc6ff"/></linearGradient>
  </defs><g stroke="url(#stroke)" stroke-width=".78" fill="none">${paths}</g></svg>`;
  }
  function calculator() {
    const m = current();
    $('app').innerHTML =
      intro(
        t(
          '根据模型单价和调用量，估算你的 API 使用成本。',
          'Estimate API spending from model prices and request volume.',
        ),
        `<button class="btn" id="reset">${icon('reset', 17)}${t('重置', 'Reset')}</button><button class="btn primary" id="copy">${icon('copy', 17)}${t('复制结果', 'Copy estimate')}</button>`,
      ) +
      `<div class="dashboard"><section class="panel params">
    <div class="section-head"><h2>${icon('settings', 21)}${t('计算参数', 'Usage settings')}</h2>
    <button id="sources" class="text-btn">${icon('book', 16)}${t('价格说明', 'Pricing notes')}</button></div>
    <div class="model">
    <label for="model">${t('选择模型', 'Model')}</label>
    <div class="select model-select">${logo(m)}<select id="model">
      ${[...models.map((x) => x.name), t('自定义模型', 'Custom model')].map((s, i) => `<option value="${i}" ${i === selected ? 'selected' : ''}>${s}</option>`).join('')}</select>${icon('down', 18)}</div>
    ${
      models[selected]
        ? `<div class="rates"><span>${t('输入', 'Input')} <b>${money(m.input, true)}</b></span><i></i><span>${t('缓存', 'Cache')} <b>${money(m.cached, true)}</b></span><i></i><span>${t('输出', 'Output')} <b>${money(m.output, true)}</b></span><small>/ 1M tokens</small></div>`
        : `<div class="rate-fields">${['input', 'cached', 'output'].map((key, i) => field('rate-' + key, names()[i], custom[key], '', 100000, 0, 'any')).join('')}</div><small>${t('每百万 Token 的美元单价', 'USD per million tokens')}</small>`
    }
    </div>
    <div class="pair">${field('input', t('单次输入', 'Input per request'), usage.input, 'tokens', 200000)}${field('output', t('单次输出', 'Output per request'), usage.output, 'tokens', 1000000)}</div>
    <div class="cache"><div><label for="cache">${t('输入缓存命中率', 'Input cache hit rate')}</label><button class="plain" id="cacheInfo" aria-label="${t('了解缓存命中率', 'About cache hits')}">${icon('help', 16)}</button><output for="cache" id="cacheValue"></output></div>
      <input type="range" min="0" max="100" id="cache" value="${usage.cache}"><div class="ticks">${[0, 25, 50, 75, 100].map((n) => `<button data-percent="${n}">${n}%</button>`).join('')}</div>
    </div>
    <div class="pair">${field('calls', t('每日调用次数', 'Requests per day'), usage.calls, t('次', 'calls'))}${field('days', t('计算天数', 'Period'), usage.days, t('天', 'days'), 366, 1)}</div>
    <div class="validation" id="validation" role="alert" hidden></div>
    </section>
    <div class="results">
      <section class="hero">${wave()}<div class="hero-top"><span id="totalLabel"></span><span class="currency">USD</span></div>
      <div class="total" id="total" aria-live="polite"></div>
      <div class="metrics"><div><span>${t('单次费用', 'Per request')}</span><strong id="perCall"></strong></div><div><span>${t('每日费用', 'Per day')}</span><strong id="daily"></strong></div><div><span>${t('总调用次数', 'Total requests')}</span><strong id="count"></strong></div></div></section>
      <section class="panel breakdown"><h2>${icon('chart', 21)}${t('费用构成', 'Cost breakdown')}</h2><div class="break-content" id="breakdown"></div></section>
    </div></div>
    <section class="panel comparison"><div class="section-head"><h2>${icon('bars', 21)}${t('模型费用对比', 'Model comparison')}</h2><div class="select sort">${icon('sort', 17)}
    <select id="sort" aria-label="${t('排序', 'Sort models')}"><option value="cost">${t('费用从低到高', 'Lowest cost first')}</option><option value="desc">${t('费用从高到低', 'Highest cost first')}</option><option value="name">${t('按模型名称', 'Model name')}</option></select>${icon('down', 15)}</div></div>
    <div id="compare"></div><p class="fineprint">${icon('info', 16)}${t('按相同 Token 用量和缓存比例估算，仅计文本费用。实际价格、模型限制和分词方式以各服务商为准。', 'Uses identical token counts and cache ratios. Text only. Prices, limits and tokenization vary by provider.')}</p></section>`;
    $('model').onchange = (e) => {
      selected = +e.target.value;
      calculator();
      $('model').focus();
    };
    $('sort').value = sort;
    $('sort').onchange = (e) => {
      sort = e.target.value;
      update();
    };
    $('reset').onclick = () => {
      usage = { ...defaults };
      selected = 0;
      sort = 'cost';
      custom = { input: 1, cached: 0.1, output: 5 };
      calculator();
      toast(t('已恢复示例参数', 'Example values restored'));
    };
    $('cacheInfo').onclick = () =>
      modal(
        t('输入缓存命中率', 'Input cache hit rate'),
        `<p>${t('已按缓存读取价计费的输入 Token 占全部输入的比例。比如单次输入 10,000 个 Token，其中 4,000 个命中缓存，就填 40%。', 'The fraction of your input billed at the cache-read rate. If 4,000 of 10,000 input tokens are cache hits, use 40%.')}</p><p>${t('不使用缓存时选 0%。单独收取的缓存写入与存储费用未计入。', 'Use 0% without caching. Separate cache write and storage fees are excluded.')}</p>`,
        true,
      );
    $('sources').onclick = () =>
      modal(
        t('价格说明', 'Pricing notes'),
        `<p>${t('预设采用标准文本 API 单价，单位为美元 / 百万 Token。只计普通输入、缓存读取和输出，不含缓存写入、存储、工具、税费及批量折扣。', 'Presets use standard text rates per million tokens in USD. Estimates exclude cache writes, storage, tools, taxes and batch discounts.')}</p><p>${t('预设价格核对于 2026-12-20，不会自动更新。单次输入最多估算 200,000 个 Token。请核对模型是否支持你的上下文和输出长度。', 'Rates were checked on 2026-12-20 and do not update automatically. The calculator accepts up to 200,000 input tokens. Check the model’s actual context and output limits.')}</p><div class="source-list">${models.map((x) => `<a href="${x.url}" rel="noreferrer" target="_blank">${logo(x)}${x.name}${icon('book', 16)}</a>`).join('')}</div>`,
      );
    $('app')
      .querySelectorAll('input')
      .forEach((el) => {
        el.oninput = update;
      });
    $('app')
      .querySelectorAll('[data-percent]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            $('cache').value = el.dataset.percent;
            update();
          }),
      );
    $('copy').onclick = () => {
      const x = estimate(usage, current());
      copy(
        [
          current().name + ' · ' + usage.days + t(' 天', ' days'),
          t('每次输入 / 输出', 'Input / output per request') +
            '  ' +
            fmt(usage.input) +
            ' / ' +
            fmt(usage.output) +
            ' tokens',
          t('缓存命中率', 'Cache hit rate') + '  ' + usage.cache + '%',
          t('每日调用', 'Requests per day') + '  ' + fmt(usage.calls),
          t('每百万 Token 单价（输入 / 缓存 / 输出）', 'Rates per 1M (input / cached / output)') +
            '  ' +
            [current().input, current().cached, current().output].map((n) => money(n, true)).join(' / '),
          t('单次费用', 'Per request') + '  ' + money(x.perCall, true),
          t('预计总费用', 'Estimated total') + '  ' + money(x.total) + ' USD',
        ].join('\n'),
      );
    };
    update();
  }
  function update() {
    const invalid = $('app').querySelector('input:invalid');
    $('copy').disabled = !!invalid;
    $('validation').hidden = !invalid;
    $('cacheValue').textContent = $('cache').value + '%';
    $('cache').style.setProperty('--filled', $('cache').value + '%');
    if (invalid) {
      $('validation').textContent =
        invalid.closest('label').firstElementChild.textContent +
        ' · ' +
        t('请输入范围内的', 'Enter a valid ') +
        (invalid.step === '1' ? t('整数', 'integer') : t('数值', 'number')) +
        ' (' +
        invalid.min +
        '–' +
        fmt(+invalid.max) +
        ')';
      for (const id of ['total', 'perCall', 'daily', 'count', 'breakdown', 'compare'])
        $(id).textContent = '—';
      return;
    }
    for (const k of Object.keys(usage)) usage[k] = Number($(k).value);
    if (!models[selected]) for (const k of Object.keys(custom)) custom[k] = Number($('rate-' + k).value);
    const { total, perCall, daily, count, amounts } = estimate(usage, current());
    $('totalLabel').textContent =
      t('预计总费用', 'Estimated cost') + ' · ' + usage.days + t(' 天', ' days');
    $('total').textContent = money(total);
    $('total').classList.toggle('compact', money(total).length > 11);
    $('perCall').textContent = money(perCall, true);
    $('daily').textContent = money(daily);
    $('count').textContent = fmt(count);
    const shares = amounts.map((n) => (total ? (n / total) * 100 : 0));
    let offset = 0;
    const arcs = shares
      .map((s, i) => {
        const gap = Math.min(0.65, s / 4, (100 - s) / 4);
        const arc =
          s > 0
            ? `<circle class="seg${i}" cx="70" cy="70" r="59" pathLength="100" stroke-dasharray="${Math.max(0, s - gap)} 100" stroke-dashoffset="${-offset - gap / 2}"/>`
            : '';
        offset += s;
        return arc;
      })
      .join('');
    $('breakdown').innerHTML =
      `<div class="ring"><svg viewBox="0 0 140 140" aria-hidden="true" fill="none" stroke-width="16"><circle cx="70" cy="70" r="59" stroke="var(--track)"/>${arcs}</svg>
    <div><b>${usage.days}</b><small>${t('天', 'days')}</small></div></div>
    <div class="legend">${names()
      .map(
        (name, i) =>
          `<div><span><i class="dot seg${i}"></i>${name}</span><strong>${money(amounts[i])}</strong><small>${shares[i].toFixed(1)}%</small></div>`,
      )
      .join('')}</div>`;
    const rows = (models[selected] ? models : [...models, current()]).map((m, i) => ({
      m,
      i,
      cost: estimate(usage, m).total,
    }));
    rows.sort((a, b) =>
      sort === 'name'
        ? a.m.name.localeCompare(b.m.name)
        : (a.cost - b.cost) * (sort === 'desc' ? -1 : 1),
    );
    const peak = Math.max(...rows.map((x) => x.cost));
    $('compare').innerHTML =
      `<table><thead><tr><th>${t('模型名称', 'Model')}</th><th>${t('输入 / 1M', 'Input / 1M')}</th><th>${t('缓存 / 1M', 'Cache / 1M')}</th><th>${t('输出 / 1M', 'Output / 1M')}</th><th>${t('预计总费用', 'Estimated cost')}</th></tr></thead>
    <tbody>${rows
      .map(
        ({ m, i, cost }) => `<tr class="${i === selected ? 'current' : ''}">
    <td><button class="model-link" data-model="${i}">${logo(m)}<span>${m.name}</span>${i === selected ? `<b>${t('当前', 'Selected')}</b>` : ''}</button></td>
    <td>${money(m.input, true)}</td><td>${money(m.cached, true)}</td><td>${money(m.output, true)}</td>
    <td><div class="comparison-amount"><div><i style="width:${peak ? (cost / peak) * 100 : 0}%"></i></div><strong>${money(cost)}</strong></div></td></tr>`,
      )
      .join('')}</tbody></table>`;
    $('compare')
      .querySelectorAll('button')
      .forEach(
        (el) =>
          (el.onclick = () => {
            selected = Number(el.dataset.model);
            calculator();
            $('model').focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }),
      );
  }
  const stored = storage.get('subs', []);
  let subscriptions = Array.isArray(stored) ? stored.filter(validSub) : [];
  function amountText(n, currency) {
    return (
      { USD: '$', CNY: '¥', EUR: '€' }[currency] +
      n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
  }
  function saveSubs(next, message) {
    const persisted = storage.set('subs', next);
    subscriptions = next;
    $('dialog').close();
    subscriptionsPage();
    toast(
      persisted
        ? message
        : t(
            '无法写入本地存储，记录只在本次打开期间有效。',
            'Storage unavailable. Changes last only until refresh.',
          ),
    );
  }
  function dueTitle(delta) {
    if (delta === 0) return t('今天到期', 'Due today');
    if (delta < 0) return t('已过期 ' + -delta + ' 天', -delta + 'd overdue');
    return t(delta + ' 天后到期', 'Due in ' + delta + 'd');
  }
  const cycles = () => ({
    monthly: t('每月', 'Monthly'),
    yearly: t('每年', 'Yearly'),
    once: t('一次性', 'One-time'),
  });
  function subscriptionsPage() {
    const subs = [...subscriptions].sort((a, b) => a.due.localeCompare(b.due));
    const { totals, dueSoon, expired } = summaries(subs);
    const totalText =
      Object.entries(totals)
        .map(([c, n]) => amountText(n, c))
        .join(' + ') || '—';
    $('app').innerHTML =
      intro(
        t(
          '记录订阅支出和下次到期日，数据只保存在当前浏览器。',
          'Track spending and due dates in this browser only.',
        ),
        `<button class="btn primary" id="add">${icon('plus')}${t('添加订阅', 'Add subscription')}</button>`,
      ) +
      `<div class="stats">${[
        [t('每月固定支出', 'Monthly recurring cost'), totalText, 'money'],
        [t('7 天内到期', 'Due within 7 days'), dueSoon, 'calendar'],
        [t('已过期', 'Overdue'), expired, 'info'],
      ]
        .map(
          ([name, value, sym]) =>
            `<section class="panel"><h3>${icon(sym, 19)}${name}</h3><strong>${value}</strong></section>`,
        )
        .join('')}</div>
    <section class="panel list"><div class="section-head"><h2>${icon('calendar', 21)}${t('我的订阅', 'My subscriptions')}<small>${subs.length}</small></h2><button id="rules" class="text-btn">${icon('help', 16)}${t('统计规则', 'How totals work')}</button></div>
    ${
      subs.length
        ? subs
            .map((s) => {
              const delta = daysLeft(s.due);
              return `<div class="subrow"><div class="subname"><b>${esc(s.name)}</b><span>${cycles()[s.cycle]} · ${amountText(s.amount, s.currency)} ${s.currency}</span></div>
      <div class="dueline"><time>${s.due}</time><small class="${delta < 0 ? 'late' : delta <= 7 ? 'soon' : 'ok'}">${dueTitle(delta)}</small></div>
      <div class="rowactions">${s.cycle !== 'once' ? `<button class="text-btn" data-renew="${s.id}" ${s.due >= '9998-01-01' ? 'disabled' : ''}>${icon('reset', 16)}${t('续期', 'Renew')}</button>` : ''}
      <button class="plain" data-edit="${s.id}" aria-label="${t('编辑', 'Edit')} ${esc(s.name)}">${icon('edit')}</button>
      <button class="plain" data-delete="${s.id}" aria-label="${t('删除', 'Remove')} ${esc(s.name)}">${icon('trash')}</button></div></div>`;
            })
            .join('')
        : `<div class="empty"><div class="empty-art">${icon('calendar', 40)}</div><h3>${t('还没有订阅记录', 'No subscriptions yet')}</h3><p>${t('添加第一项订阅，就能在这里查看支出和到期日。', 'Add a subscription to see its cost and upcoming due date.')}</p><button class="btn" id="first">${icon('plus', 17)}${t('添加第一项订阅', 'Add your first subscription')}</button></div>`
    }
    </section><p class="note">${icon('info', 16)}${t('仅作记录，不会自动扣费、续订或发送通知。清除浏览器数据会移除记录。', 'For tracking only. No charges, automatic renewals or notifications. Clearing browser data removes your records.')}</p>`;
    $('add').onclick = () => editSub();
    if ($('first')) $('first').onclick = () => editSub();
    $('rules').onclick = () =>
      modal(
        t('统计规则', 'How totals work'),
        `<p>${t('每月固定支出只统计未过期的周期订阅，年付金额除以 12，不同币种分别统计。一次性费用不计入月支出。', 'Recurring totals exclude overdue and one-time items. Annual fees are divided by 12. Different currencies are kept separate.')}</p><p>${t('到期日按设备本地日期计算。续期只把记录的日期向后移动一个账期。', 'Due dates use your device’s local calendar. Renew advances the saved date by one cycle only.')}</p>`,
        true,
      );
    $('app')
      .querySelectorAll('[data-edit]')
      .forEach((b) => (b.onclick = () => editSub(subs.find((s) => s.id === b.dataset.edit))));
    $('app')
      .querySelectorAll('[data-delete],[data-renew]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            const del = !!b.dataset.delete;
            const s = subs.find((x) => x.id === (b.dataset.delete || b.dataset.renew));
            const newDate = del ? null : nextDue(s.due, s.cycle, s.anchor);
            modal(
              del ? t('删除这条记录？', 'Delete this record?') : t('更新到期日', 'Update due date'),
              `<p><strong>${esc(s.name)}</strong></p><p>${del ? t('这只会删除本地记录，不会取消实际订阅。', 'Only the local record will be removed. Your actual subscription is unaffected.') : t('到期日将从 ' + s.due + ' 更新为 ' + newDate + '。不会产生扣费。', 'The due date will change from ' + s.due + ' to ' + newDate + '. No payment will be made.')}</p>
      <div class="actions end"><button id="cancel" class="btn">${t('取消', 'Cancel')}</button><button id="confirm" class="btn ${del ? 'danger' : 'primary'}">${del ? t('删除记录', 'Delete record') : t('确认续期', 'Update date')}</button></div>`,
              true,
            );
            $('cancel').onclick = () => $('dialog').close();
            $('confirm').onclick = () =>
              saveSubs(
                del
                  ? subs.filter((x) => x.id !== s.id)
                  : subs.map((x) => (x.id === s.id ? { ...x, due: newDate } : x)),
                del ? t('记录已删除', 'Record removed') : t('到期日已更新', 'Due date updated'),
              );
          }),
      );
  }
  function editSub(existing) {
    const s = existing || {
      name: '',
      amount: '',
      due: nextDue(today(), 'monthly'),
      cycle: 'monthly',
      currency: 'USD',
    };
    const options = (pairs, chosen) =>
      Object.entries(pairs)
        .map(
          ([key, name]) => `<option value="${key}" ${chosen === key ? 'selected' : ''}>${name}</option>`,
        )
        .join('');
    modal(
      existing ? t('编辑订阅', 'Edit subscription') : t('添加订阅', 'Add subscription'),
      `
    <form id="subForm">
      <label class="field">${t('服务名称', 'Service name')}<input id="subName" placeholder="${t('例如 ChatGPT Plus', 'e.g. ChatGPT Plus')}" value="${esc(s.name)}" required maxlength="64" autofocus></label>
      <div class="pair">${field('amount', t('每期金额', 'Amount'), s.amount, '', 99999999, 0, 0.01)}
      <label class="field">${t('币种', 'Currency')}<span class="select"><select id="currency">${options({ USD: 'USD ($)', CNY: 'CNY (¥)', EUR: 'EUR (€)' }, s.currency)}</select>${icon('down', 16)}</span></label></div>
      <div class="pair"><label class="field">${t('计费周期', 'Billing cycle')}<span class="select"><select id="cycle">${options(cycles(), s.cycle)}</select>${icon('down', 16)}</span></label>
      <label class="field">${t('下次到期日', 'Next due date')}<input type="date" id="due" min="1900-01-01" max="9998-12-31" value="${s.due}" required></label></div>
      <div class="actions end"><button type="button" class="btn" id="cancel">${t('取消', 'Cancel')}</button><button class="btn primary">${t('保存订阅', 'Save subscription')}</button></div>
    </form>`,
    );
    $('cancel').onclick = () => $('dialog').close();
    $('subName').oninput = () => $('subName').setCustomValidity('');
    $('subForm').onsubmit = (e) => {
      e.preventDefault();
      const due = $('due').value;
      const name = $('subName').value.trim();
      if (!name) {
        $('subName').setCustomValidity(t('请填写名称', 'Enter a name'));
        $('subName').reportValidity();
        return;
      }
      const item = {
        id: existing?.id || crypto.randomUUID(),
        name,
        due,
        amount: +$('amount').value,
        cycle: $('cycle').value,
        currency: $('currency').value,
        anchor: existing?.due === due ? existing.anchor : Number(due.slice(-2)),
      };
      if (!validSub(item)) return;
      saveSubs(
        [...subscriptions.filter((x) => x.id !== item.id), item],
        t('订阅已保存', 'Subscription saved'),
      );
    };
  }
  let query = '',
    filter = 'all';
  function errorsPage() {
    const categories = {
      all: t('全部', 'All'),
      request: t('请求与权限', 'Requests & access'),
      quota: t('限流与额度', 'Limits & credit'),
      server: t('服务端', 'Server'),
      network: t('网络与浏览器', 'Network & browser'),
    };
    $('app').innerHTML =
      intro(
        t(
          '输入状态码或报错关键词，查看原因和处理建议。',
          'Search by status code or keyword for causes and next steps.',
        ),
      ) +
      `<section class="panel lookup">
    <div class="searchbox">${icon('search', 22)}<input type="search" id="query" value="${esc(query)}" maxlength="200" aria-label="${t('查询错误', 'Find errors')}" placeholder="${t('例如 429、invalid_api_key、CORS', 'Try 429, invalid_api_key or CORS')}"></div>
    <div class="filters">${Object.entries(categories)
      .map(
        ([id, name]) => `<button data-filter="${id}" aria-pressed="${filter === id}">${name}</button>`,
      )
      .join('')}<span id="matchCount" aria-live="polite"></span></div>
    <div id="matches"></div>
    </section><p class="note">${icon('lock', 16)}${t('查询仅在本机进行。输入错误码或关键词即可，请勿粘贴密钥。', 'Search runs on this device. Use error codes or keywords and keep API keys private.')}</p>`;
    $('query').oninput = (e) => {
      query = e.target.value;
      matches();
    };
    $('app')
      .querySelectorAll('[data-filter]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            filter = b.dataset.filter;
            $('app')
              .querySelectorAll('[data-filter]')
              .forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.filter === filter));
            matches();
          }),
      );
    matches();
  }
  function matches() {
    const q = query.trim();
    const list = window.Toolbox.findErrors(window.errorEntries, q, filter);
    $('matchCount').textContent = t('共 ' + list.length + ' 条', list.length + ' results');
    $('matches').innerHTML =
      list
        .map((row, i) => {
          const [code, category, zh, title, , whyZh, why, fixZh, fix] = row;
          const url =
            category === 'network'
              ? 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS'
              : code === '413' || code === '503'
                ? 'https://platform.claude.com/docs/en/api/errors'
                : 'https://developers.openai.com/api/docs/guides/error-codes';
          return `<details ${i === 0 && q ? 'open' : ''}><summary><code class="${category}">${code}</code>${t(zh, title)}${icon('down', 18)}</summary>
    <div class="answer"><h3>${t('可能原因', 'Possible cause')}</h3><p>${t(whyZh, why)}</p>
    <h3>${t('处理建议', 'What to try')}</h3><p>${t(fixZh, fix)}</p>
    <div class="actions"><button class="text-btn" data-copy="${i}">${icon('copy', 16)}${t('复制建议', 'Copy advice')}</button>
    ${['CORS', '429', '401', '403', '400', '404', '500', '413', '503'].includes(code) ? `<a class="text-btn" href="${url}" target="_blank" rel="noreferrer">${icon('book', 16)}${t('参考文档', 'Reference')}</a>` : ''}</div></div></details>`;
        })
        .join('') ||
      `<div class="empty"><div class="empty-art">${icon('search', 32)}</div><h3>${t('没有匹配的错误', 'No matching errors')}</h3><p>${t('试试更短的关键词，或清除当前筛选。', 'Try a shorter keyword or clear your filters.')}</p><button class="btn" id="clear">${t('清除筛选', 'Clear filters')}</button></div>`;
    if ($('clear'))
      $('clear').onclick = () => {
        filter = 'all';
        query = '';
        errorsPage();
        $('query').focus();
      };
    $('matches')
      .querySelectorAll('[data-copy]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            const row = list[b.dataset.copy];
            copy(
              row[0] + ' · ' + t(row[2], row[3]) + '\n' + t(row[5], row[6]) + '\n' + t(row[7], row[8]),
            );
          }),
      );
  }
  function render() {
    header();
    ({ calculator, subscriptions: subscriptionsPage, errors: errorsPage })[page()]();
  }
  window.addEventListener('hashchange', () => {
    if ($('dialog').open) $('dialog').close();
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener('storage', (e) => {
    if (e.key === 'aitb:v1:subs' || !e.key) {
      const next = storage.get('subs', []);
      subscriptions = Array.isArray(next) ? next.filter(validSub) : [];
      if (page() === 'subscriptions' && !$('dialog').open) subscriptionsPage();
    }
  });
  render();
})();
