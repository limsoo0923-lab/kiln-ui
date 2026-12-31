# 项目规矩账本

## 已立规矩

- 每次对已打标发布的版本完成组件、样式、脚本或 CLI 改动后，交付发布前必须同步升级版本号并更新关联协议版本与 `CHANGELOG.md`。
- 每次在本项目完成改动或本地 `git commit` 后，收尾时主动提醒用户决定是否推送到 GitHub（`limsoo0923-lab/kiln-ui`）。
- 每次改动组件、API、CLI/审计规则、目录结构或发布流程后，同步评估并按需更新 `AGENTS.md`（及 `docs/ai/registry.md`），同时将 `AGENTS.md` 控制在 24 KB 以内防止自动注入被截断。
- 每次在本项目完成改动且构建、检查与测试全绿后，直接执行 `./ops/deploy-web.sh --publish` 部署上线至 `https://kilnui.r-66.cn`（免逐次确认）。

## 已拍板决定

- 本项目远程 `origin` 固定使用 `limsoo0923-lab` 账号直推（`https://limsoo0923-lab@github.com/limsoo0923-lab/kiln-ui.git`），不与本机 `MCOCOD` 账号混用。
- 线上官网与组件站部署至 `https://kilnui.r-66.cn`（阿里云宝塔 `39.106.28.106`，SSH 别名 `workbench`），唯一发布通道为 `./ops/deploy-web.sh --publish`（预检 `--check`、构建 `--build`、离线演练 `./ops/test-deploy.sh`）。
- 文档站采用默认英文（`/`）+ 中文（`/zh/`）静态编译双目录（`scripts/build-docs.mjs`），AI 协议文档（`AGENTS.md` / `docs/SPEC.md` / `docs/ai/*`）保持单一英文源。
- npm 发包包名拍板为 `kiln-admin-ui`（保留 `kiln-ui` 与 `kiln-admin-ui` 双命令别名）。
- 官网同时托管免 Git 秒装直链 `https://kilnui.r-66.cn/cli.tgz`（附 `cli.sha256` 校验与版本归档 `releases/kiln-admin-ui-<version>.tgz`），随 `./ops/deploy-web.sh --publish` 自动生成并烟测。
- 构建压缩采用仅开发期 `devDependencies.esbuild` 真压缩并保留零依赖自动回退，运行时产物、CLI 与离线包保持 100% 零依赖。
- Agent Skill 固定收敛为唯一顶层入口 `skills/kiln-ui/SKILL.md`（按意图路由至同目录无 frontmatter 的 `references/check.md` 与 `references/update.md`），并通过 `manifest.json` 解析版本化 `releases/kiln-admin-ui-<version>.tgz` 杜绝多顶层触发撞车与 `_npx` 固定 URL 缓存冻版。

## 遗留尾巴

- `[done]` `[2026-12-25]` Phase 2：将 12 页商城 Demo（`docs/templates/*`）统一改为单一英文版（不做双语）。
- `[done]` `[2026-12-27]` 反哺 v2.3.1：`.kiln-stat-grid` 纯 CSS 自适应 2/3 卡防半边留白；`audit` 补官方 `is-*` 白名单及 `segmented`/`notice`/`card-list` 漏通电或结构检查；文档补充 React/Next.js 切页重 `init` 与雪碧图优先提示。
- `[done]` `[2026-12-28]` 接入换图防 404：`template --skeleton-only` 自动剥离 `entry-console-art.jpg` 并留空回退纯 CSS 底纹；`SPEC.md`/`registry.md` 提醒 AI 引导用户换 16:9 品牌图；`audit` 拦截误引演示图。
