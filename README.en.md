<div align="center">
  <img src="assets/mark.svg" alt="" width="58">
  <h1>AI Toolbox</h1>
  <p>Estimate API costs, track subscription dates and look up common errors.</p>
  <p><a href="README.md">简体中文</a> · English</p>
</div>

## Try the example

How much would 100 GPT-5.4 requests per day cost for 30 days, with 10,000 input tokens and 2,000 output tokens per request?

With 40% of input billed as cache hits, the example totals **$138.00**. Move the cache slider to 0% and the estimate rises to **$165.00**. Pick a model from the comparison table to recalculate using the same workload.

## Use the tools

Extract the archive and open [index.html](index.html) in a modern desktop browser. Keep the files together. Choose **EN** in the header for English. No account, API key or installation is required.

| Tool | Features |
| --- | --- |
| Token cost calculator | Compare six presets or custom rates, inspect uncached input, cache reads and output costs, and copy an estimate. |
| Subscription tracker | Sort by due date, review upcoming renewals, track monthly expenses by currency and manually update local records. |
| API error lookup | Search 15 entries by status, English or Chinese terms, or identifiers such as `insufficient_quota`. |

## Develop locally

Use Node.js 20 or later. No dependency installation or build step is needed.

```sh
npm start
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) and stop the server with Ctrl+C. Run `npm test` to check the calculations, calendar handling, storage validation and error search. On Windows, `npm.cmd start` and `npm.cmd test` also work.

To serve the app on a static host, keep `index.html`, `style.css`, `app.js`, `core.js`, `errors.js` and `assets/` together. Relative paths also work at a GitHub Pages repository subpath.

## Estimation scope

Rates are in USD per million tokens. A cache hit replaces the normal input charge for those tokens.

```text
cached = input × hit ratio
unit   = ((input − cached) × input rate + cached × read rate + output × output rate) / 1,000,000
total  = unit × daily requests × days
```

Presets were checked on 2026-12-20 against [OpenAI](https://developers.openai.com/api/docs/models/gpt-5.4), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [Google](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) documentation. Pricing notes link to each source. Rates do not refresh automatically.

The calculator covers standard text tokens only. It excludes cache writes, storage, tools, taxes, tiered pricing and batch discounts. Include billable reasoning tokens in output where applicable. Models differ in tokenization and context limits.

## Privacy and storage

Calculations and search run locally. Only opening external references takes you to provider websites. Keep secrets out of error queries. Subscriptions and preferences use browser storage, scoped to the current browser and origin. Clearing site data or switching addresses may make records unavailable. Use a consistent local URL for long-term tracking.

Renewing advances a local date only. The tracker never charges a card, changes an account or sends background reminders. Annual amounts are divided by twelve. Expired and one-time entries are excluded from monthly totals.

## Contributing

Update pricing and calculations in [core.js](core.js), error notes in [errors.js](errors.js), and the interface in [app.js](app.js) and [style.css](style.css). Include official references with rate changes and run the [test suite](tests/toolbox.test.cjs).

Released under the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for model icons.
