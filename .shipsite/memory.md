# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-24 · 模板转售的“Proceed”不能解释为允许买家提取照片；结论旁要核对扩展许可收据与适用条款。 — why: 合并选项不能区分增强许可和扩展许可，检查器也看不到买家文件图层。 (from run_aabba235-5da-design)

## Product decisions
- 2026-12-16 · 每个卖出的付费承诺 = 一项履约条目，写上成本和目标日期，毛利不为负；先核实能交付再上新付费承诺；不编评价/用户数/退款承诺，倒计时真实到期，免费层零成本。 — why: 转化检查第 5 步的底线要求（owner 原话：每个卖出的承诺记成一项履约，写上成本和目标日期，毛利不亏损）。 (from dijiang:turn_09acd6c3574f47659f8e)
- 2026-12-12 · Section vertical rhythm is one token: --space-section: 56px in app/globals.css, used by .section, .doc-section + .doc-section, .faq-band, .provider-band/.notice-band — never hard-code section paddings or introduce a per- — why: QA found /pricing sat 28px under sections vs 56px on / (finding site-consistency); the token unifies them and fixed A18. (from run_d6fea9ad-aa4)
- 2026-12-11 · 保留原型的图库选项，但 Adobe Stock 与 iStock 必须能直接选择；只有核实适用条款的分支才能建议继续。 — why: 首页的广告与客户交接案例依赖可识别的图库和许可；选“其他”会丢失匹配依据。 (from run_7294e45f-396-design)

## Open issues
- 2026-12-14 · QA keeps finding: commerce:site-payment-redirect: the site's checkout session (GET /api/pay/checkout) did not reach Stripe's hosted checkout (at https://stock-license-compliance-explainer-checke-preview.lihanghanger.work — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_fafe4e7a-e90-infra-qa)
- 2026-12-13 · QA keeps finding: site-outcome:checkout-manage-missing: the site sells a subscription and its pricing page offers no way to manage or cancel it, on the page or in its menus (a control marked data-shipsite-billing-portal  — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_7cd4ba19-92c-infra-qa)
- 2026-12-13 · 首页首屏草稿（含本轮修复：章形印记 logo、examples 区标题对齐冻结文案、进度条动画）已保存在 render_draft 工具内并通过 self_check_draft；实拍渲染仍欠。 — why: render_draft 三轮均被 owner_browser_unavailable:daily_allowance_spent 阻止；下一轮有浏览器额度时空 edits 重发当前草稿即可补渲染，不要重写。 (from run_520dd1d3-97f-design)
- 2026-12-12 · QA keeps finding: commerce:google-sign-in: the Google sign-in control is on the page but never visible to a visitor — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_9b2b7b11-dd1-infra-qa)
- 2026-12-12 · 首页首屏本轮已成功渲染（arrival/working/answered 三时刻，对照参考板），设计契约两次通过 check_design；渲染实测的缺陷已写回契约：表面一律用填充色阶不画 1px 描边盒、内容区无细线（细线只留给表格和表单字段）、手机页头收成一个菜单按钮且 390px 无横向滚动、working 时刻要有 role="status" 阶段行加进度条、error 时刻要画在结果面板并指向相关输入。 — why: 渲染额度已用完（renders_left 0），首页不再重画；构建与 QA 会按契约里这些写回的规范重新测量。 (from run_ca181e8e-7ec-design)
- 2026-12-11 · 首页首屏设计稿已写好（本轮 render_draft 因 owner_browser_unavailable:daily_allowance_spent 仍未渲染成功）；设计契约已通过 check_design（components 节写在 prose 里才被检测到）。 — why: 下一轮有浏览器额度时先补 render_draft（arrival + answered 两态）再做首屏视觉审看；check_design 的 components 检查读 prose 而不是 design_system。 (from run_e148150a-32e)
- 2026-12-11 · 首页首屏草稿已通过 self_check_draft 但从未成功渲染：两次 render_draft 均因 owner_browser_unavailable:daily_allowance_spent 被拒。草稿在工具里是最后一份 / 草稿（h1 已改为含主关键词 "Stock license compliance explainer + checker"）。 — why: 下一轮有浏览器额度时，先对最后一份草稿跑 render_draft（空 edits）补上首屏视觉审看，再进 build。 (from run_d237f147-1ff)
- 2026-12-11 · QA keeps finding: site-outcome:payment-webhook: POST /api/pay/webhook answered 503 to a checkout.session.completed event with a wrong signature: that is the route failing, not a refusal (the provider would retry it). Che — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_83fb6ab6-1b2-infra-qa)

## Lessons
- 2026-12-14 · Repo migration 0001_init.sql lacks shipsite_pay_orders.session_id; the live DBs got it out-of-band. 0002 now declares it, so a fresh DB built from migrations alone matches what backend/pay.mjs writes — never assume repo  — why: Fresh local D1 from 0001+0002 broke the webhook test with "no column named session_id" before 0002 declared it; live preview/production already carry the column. (from run_fafe4e7a-e90)
- 2026-12-11 · shots/ screenshots saved at repo root for look_at_image get committed: git rm -r shots/ before every run_build_check (look_at_image refuses .cache paths, so root shots/ is required for inspection — just never seal with i — why: shots/*.jpg from an earlier round were tracked in the owner's repository and showed as modified when re-shot; they are scratch, not source. (from run_cf6fa761-8da)
- 2026-12-11 · 首页草稿的判定示例区不能放任何外链（render 拒绝 design_comp_external_url）；示例引用写纯文本即可。另外站长浏览器额度当日用尽时 render_draft 全部不可用，尽早画首屏。 — why: turn 2/3 首页首屏渲染两次被拒：一次因示例 verdict 里的 stock.adobe.com 外链，一次因 owner_browser_unavailable（daily allowance spent）。 (from run_165c2ad9-4ee-design)
- 2026-12-11 · backend/api.mjs redirects any 4xx answer for browser navigation to a page; /api/_site/events must stay exempt so its JSON 405/4xx reaches the platform's probes. — why: The production finding "GET /api/_site/events redirects home" was caused by that catch-all rewrite covering the measurement endpoint; the fix keys off area "_site" + rest "events". (from run_f490e0ea-925)
- 2026-12-11 · Analytics tags live only in components/Analytics.tsx (production build only, reads siteConfig.analyticsTags — never hard-code an id); the Worker's CSP already allows the measurement hosts, so no CSP edit is needed for a  — why: Shipsite keeps analyticsTags current in lib/site-config.json; a code-side id or CSP change would break that and was the cause of the "GA4 not loaded" finding. (from run_81a84bee-981)
- 2026-12-11 · Tool state markers must use the kit's data-state vocabulary (idle/working/success/result/error, components/Layout.tsx ToolFrame); "done" or "limit" read as not-success and fail the tool-sample probe. — why: check-license samples failed as "expected success, observed working" until LicenseChecker's phase values were mapped to the contract vocabulary. (from run_98c8bfdd-ab5)
