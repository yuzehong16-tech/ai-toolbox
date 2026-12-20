// Shared by the browser and node --test. Price order: input, cache read, output.
(function (root) {
  'use strict';
  const models = [
    ['GPT-5.4', 'openai', 2.5, 0.25, 15, 'https://developers.openai.com/api/docs/models/gpt-5.4'],
    [
      'GPT-5.4 mini',
      'openai',
      0.75,
      0.075,
      4.5,
      'https://developers.openai.com/api/docs/models/gpt-5.4-mini',
    ],
    ['GPT-5 mini', 'openai', 0.25, 0.025, 2, 'https://developers.openai.com/api/docs/models/gpt-5-mini'],
    [
      'Claude Sonnet 4.6',
      'claude-color',
      3,
      0.3,
      15,
      'https://platform.claude.com/docs/en/about-claude/pricing',
    ],
    [
      'Claude Haiku 4.5',
      'claude-color',
      1,
      0.1,
      5,
      'https://platform.claude.com/docs/en/about-claude/pricing',
    ],
    [
      'Gemini 3.1 Flash-Lite',
      'gemini-color',
      0.25,
      0.025,
      1.5,
      'https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite',
    ],
  ].map(([name, icon, input, cached, output, url]) => ({ name, icon, input, cached, output, url }));

  function estimate({ input, output, cache, calls, days }, prices) {
    if (
      ![input, output, cache, calls, days, prices.input, prices.cached, prices.output].every(
        (n) => Number.isFinite(n) && n >= 0,
      ) ||
      cache > 100 ||
      days < 1
    ) {
      throw new RangeError('Invalid usage or rates');
    }
    const hit = (input * cache) / 100;
    const unit = [(input - hit) * prices.input, hit * prices.cached, output * prices.output].map(
      (n) => n / 1e6,
    );
    const count = calls * days;
    const perCall = unit.reduce((a, b) => a + b, 0);
    const daily = perCall * calls;
    return { count, perCall, daily, total: daily * days, amounts: unit.map((n) => n * count) };
  }
  // Work with civil dates, never with local-midnight timestamps across DST changes.
  function today(date = new Date()) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  }
  function isDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const time = Date.parse(value);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
  }
  const daysLeft = (due, base = today()) => (Date.parse(due) - Date.parse(base)) / 86400000;
  function nextDue(due, cycle, anchor) {
    if (!isDate(due) || !['monthly', 'yearly'].includes(cycle)) throw new RangeError('Invalid renewal');
    const [year, month, day] = due.split('-').map(Number);
    const target = month - 1 + (cycle === 'monthly' ? 1 : 12);
    const last = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, target, Math.min(anchor || day, last))).toISOString().slice(0, 10);
  }
  function validSub(s) {
    return (
      s &&
      typeof s.name === 'string' &&
      s.name.trim() &&
      s.name.length <= 64 &&
      typeof s.id === 'string' &&
      /^[a-z0-9-]{1,64}$/i.test(s.id) &&
      isDate(s.due) &&
      ['monthly', 'yearly', 'once'].includes(s.cycle) &&
      ['USD', 'CNY', 'EUR'].includes(s.currency) &&
      Number.isFinite(s.amount) &&
      s.amount >= 0 &&
      s.amount <= 99999999 &&
      Number.isInteger(s.anchor) &&
      s.anchor >= 1 &&
      s.anchor <= 31
    );
  }
  function summaries(subs, base = today()) {
    const totals = {};
    let dueSoon = 0,
      expired = 0;
    for (const s of subs) {
      const delta = daysLeft(s.due, base);
      if (delta < 0) {
        expired++;
        continue;
      }
      if (delta <= 7) dueSoon++;
      if (s.cycle !== 'once')
        totals[s.currency] = (totals[s.currency] || 0) + s.amount / (s.cycle === 'yearly' ? 12 : 1);
    }
    return { totals, dueSoon, expired };
  }
  // An exact provider error identifier should outrank a generic HTTP status.
  function findErrors(entries, query, category = 'all') {
    const list = entries.filter((row) => category === 'all' || row[1] === category);
    const q = query.trim().toLowerCase();
    if (!q) return list;
    const words = [...new Set(q.match(/[a-z0-9_]+|[\u3400-\u9fff]+/g) || [])];
    const code = words.find((w) => /^\d{3}$/.test(w) && entries.some((row) => row[0] === w));
    const results = [];
    for (const row of list) {
      if (code && row[0] !== code) continue;
      const tags = row[4].toLowerCase().split(' ');
      const text = row.join(' ').toLowerCase();
      let score = 0;
      for (const word of words) {
        if (word === row[0].toLowerCase()) score += 5;
        else if (tags.includes(word)) score += 3;
        else if (text.includes(word)) score++;
      }
      if (score) results.push({ row, score });
    }
    results.sort((a, b) => b.score - a.score);
    return results.filter((item) => item.score >= results[0].score - 1).map((item) => item.row);
  }
  const api = { models, estimate, today, daysLeft, nextDue, validSub, summaries, isDate, findErrors };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Toolbox = api;
})(globalThis);
