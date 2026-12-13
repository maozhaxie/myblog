# 智能博客 · 项目指导

## 1. 项目概述

智能博客是一个供访客公开阅读、由单个博主登录管理文章和查看统计的个人博客。

项目需求和首版验收以 [PRD](memory-bank/prd.md) 为准，实现顺序和当前方案见 [实现计划](memory-bank/plan.md)。实现方案发生变化时，在同一次改动里更新 `memory-bank/plan.md`，并同步本文件中受影响的约定。

## 2. 技术栈

| 职责 | 选型与约定 |
| --- | --- |
| 运行环境 | Node.js 24 LTS，本地与生产使用同一主版本，npm 管理依赖 |
| 应用框架 | Next.js App Router + TypeScript，一个项目承载公开站点、管理后台和服务端逻辑 |
| 样式 | Tailwind CSS，页面从手机宽度开始设计 |
| 数据库与迁移 | SQLite 文件持久化，better-sqlite3 连接数据库，Drizzle 定义数据结构，Drizzle Kit 生成和应用迁移 |
| 登录 | 单管理员账号，Cookie 携带随机令牌，SQLite 保存会话并负责过期和撤销 |
| 编辑与阅读 | Markdown 编辑器和实时预览，预览与文章正文共用安全渲染规则 |
| 部署 | 单台 Linux 服务器直接运行 Node.js，Caddy 提供 HTTPS，systemd 管理服务 |

## 3. 目录结构

```text
myblog/
├─ blog.md                         项目级开发约定
├─ memory-bank/
│  ├─ prd.md                       产品需求与验收条件
│  └─ plan.md                      实现方案和推进顺序
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx                全站基础布局和全局样式入口
│  │  ├─ (site)/                   首页、文章详情、关于我
│  │  ├─ admin/
│  │  │  ├─ login/                 管理员登录
│  │  │  └─ (protected)/           仪表盘、文章列表、新建和编辑
│  │  └─ api/posts/[slug]/view/     浏览量上报接口
│  ├─ components/                  文章列表、编辑器、分页和确认弹窗
│  └─ lib/
│     ├─ server/
│     │  ├─ db/                    SQLite 连接和 Drizzle 表定义
│     │  ├─ auth/                  密码校验、会话和登录限流
│     │  └─ posts/                 文章查询、状态变更和统计
│     └─ markdown/                 预览与正文共用的渲染规则
├─ migrations/                     提交到仓库的数据库迁移
├─ scripts/                        管理员初始化和数据库备份
├─ drizzle.config.ts               Drizzle Kit 的表定义、迁移目录和连接配置
├─ package.json                    依赖和常用命令
├─ site.config.ts                  昵称、头像、简介和对外链接
├─ .env.example                    环境变量示例
└─ README.md                       安装、启动、部署、备份和恢复说明
```

## 4. 常用命令

在项目根目录执行下表中的命令。本地初始化顺序见 README。

| 命令 | 用途 |
| --- | --- |
| `npm install` / `npm ci` | 初始化依赖。锁文件提交后，部署和 CI 使用 `npm ci` 按锁文件安装 |
| `npm run dev` | 启动本地开发服务 |
| `npm run db:generate` | 运行 `drizzle-kit generate`，根据表定义生成迁移 |
| `npm run db:migrate` | 运行 `drizzle-kit migrate`，按顺序应用待执行迁移 |
| `npm run admin:init` | 交互式输入账号和密码，初始化单个管理员 |
| `npm run lint` / `npm run typecheck` | 分别检查代码风格和 TypeScript 类型 |
| `npm run build` / `npm run start` | 构建应用并启动生产服务 |
| `npm run db:backup` | 用 SQLite 在线备份能力生成一致的数据库快照 |

新环境先安装依赖并配置数据库路径，再执行迁移和管理员初始化，然后启动开发服务。生产数据库放在代码发布目录之外，更新时先备份再迁移。恢复步骤由 `README.md` 记录。[Drizzle 生成迁移](https://orm.drizzle.team/docs/drizzle-kit-generate) · [Drizzle 应用迁移](https://orm.drizzle.team/docs/drizzle-kit-migrate)

## 5. 数据库 Schema

### `posts` 文章表

| 字段 | SQLite 类型与约束 | 说明 |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY` | 后台使用的文章标识 |
| `title` | `TEXT NOT NULL` | 保存草稿和发布时均必填，最多 200 字 |
| `summary` | `TEXT NOT NULL DEFAULT ''` | 发布时必填，最多 500 字，用于文章列表 |
| `body_markdown` | `TEXT NOT NULL DEFAULT ''` | Markdown 原文，发布时必填 |
| `slug` | `TEXT NOT NULL UNIQUE` | 公开链接名，创建后保持稳定 |
| `status` | `TEXT NOT NULL DEFAULT 'draft'` | 取值为 `draft` 或 `published` |
| `view_count` | `INTEGER NOT NULL DEFAULT 0` | 非负整数，使用单条数据库更新语句加一 |
| `created_at` | `INTEGER NOT NULL` | 创建时间，UTC 时间戳，单位毫秒 |
| `updated_at` | `INTEGER NOT NULL` | 内容或状态最后修改时间，浏览量变化不影响后台排序 |
| `published_at` | `INTEGER`，允许为空 | 发布时写入。修改已发布文章时保留，撤回后重新发布时更新 |

### 辅助表

| 表 | 字段与职责 |
| --- | --- |
| `admins` | `id`、唯一 `username`、`password_hash`，保存管理员账号与密码哈希 |
| `sessions` | `token_hash`、`admin_id`、`expires_at`，用于验证、过期和撤销会话 |
| `login_failures` | `id`、`source_ip`、`failed_at`，用于统计最近 60 秒的登录失败 |
| `retired_slugs` | 唯一 `slug`，保留硬删除文章用过的链接名 |

创建文章时根据标题转拼音生成 `slug`，冲突时依次尝试 `-2`、`-3`。分配链接名时也检查 `retired_slugs`。硬删除和登记退役链接在同一个数据库事务中完成，让旧地址继续返回 404。时间在页面上统一显示为 UTC+8。总浏览量取现存文章浏览量之和，撤回保留浏览量，删除同时移除该文章的计数。

## 6. 路由规范

| 区域 | 地址 | 行为 |
| --- | --- | --- |
| 公开 | `/` | 按发布时间倒序列出已发布文章，每页 10 篇，支持分页 |
| 公开 | `/posts/[slug]` | 通过 `slug` 读取已发布正文，草稿、已删除和不存在的文章返回 404 |
| 公开 | `/about` | 显示完整博主介绍及对外链接 |
| 登录 | `/admin/login` | 登录成功进入仪表盘，账号或密码错误时给出统一提示 |
| 后台 | `/admin` | 展示文章总数、已发布数、草稿数和总浏览量 |
| 后台 | `/admin/posts` | 按更新时间倒序，每页 10 篇，可按状态筛选 |
| 后台 | `/admin/posts/new` | 保存草稿或发布文章 |
| 后台 | `/admin/posts/[id]/edit` | 通过 ID 编辑文章，保存修改、发布或撤回 |
| API | `POST /api/posts/[slug]/view` | 详情打开后的浏览量上报，只更新已发布文章 |

- `(site)`、`(protected)` 是代码分组，目录名不进入网址。
- 后台登录、退出和文章表单提交使用 Next.js Server Actions。后台读写统一调用服务端模块并检查会话。
- 公开页面加载和 SEO 元信息读取保持只读。浏览器实际打开文章详情后才发起浏览量 POST，页面预加载不计数，刷新或再次打开会再计一次。
- 发布、撤回和删除成功后，首页、对应详情及后台统计在下一次访问时读取最新数据。

## 7. 鉴权规范

1. **创建账号。** 由初始化脚本交互式收集账号和密码，使用带盐密码哈希保存。
2. **校验登录。** 按来源 IP 检查过去 60 秒的失败次数。达到 5 次后，拦截下一次尝试并提示稍后再试。生产环境从可信的反向代理取来源 IP。
3. **签发会话。** 校验通过后生成随机令牌。Cookie 保存令牌，数据库只保存令牌哈希、管理员 ID 和到期时间。Cookie 使用 `HttpOnly` 和 `SameSite=Lax`，生产环境加 `Secure`，有效期为 7 天。
4. **保护后台。** 页面和每个受保护的数据读取、Server Action 或接口在服务端检查会话。后台页面在会话缺失、过期或已被撤销时跳转到登录页。如后续使用 Next.js Proxy，它只承担提前引导，最终权限检查仍在服务端的数据读取和写入入口执行。
5. **退出。** 服务端撤销会话记录并清除 Cookie，原令牌立即失效。

[Next.js 鉴权指南](https://nextjs.org/docs/app/guides/authentication)

## 8. 开发规范

- **命名。** React 组件用 PascalCase，函数和变量用 camelCase，文件名和文章链接名采用小写短横线风格，数据库字段用 snake_case。Next.js 约定文件沿用 `page.tsx`、`layout.tsx`、`route.ts` 等名称。
- **分层。** 页面负责布局和交互。数据库访问、鉴权和业务规则集中在服务端模块。列表、统计和表单共用已有查询与校验逻辑。
- **样式。** 使用 Tailwind 和共享组件统一按钮、表单、状态标签与反馈。前后台共用暖灰白 #f7f6f1、纸白 #fdfcf8 和深墨灰文字 #2c2d27。亚麻米 #eeece3 用于次级表面与草稿标签，灰橄榄绿 #4d5b42 用于链接、主操作和焦点。状态筛选的未选项共用暖灰渐变，当前项使用近明度的灰绿渐变和深绿描边。后台使用紧凑的横向顶栏，品牌只显示站点名。仪表盘统计卡保持同等视觉权重，列表和编辑表单使用统一边线。公开首页用细线、日期和标题组织文章，正文保持 16px，链接使用文字标签。保留表单标签、键盘焦点及与字段对应的错误提示。
- **安全。** 服务端校验所有表单和路由参数。保存草稿至少需要标题，发布需要标题、摘要和正文。数据库文件、会话令牌和正式环境配置留在服务器，Git 只提交环境变量示例和迁移。
- **编辑器。** Markdown 原文入库，预览和正文共用渲染规则。禁用原始 HTML，过滤危险链接，正文图片使用外链。保存失败保留输入，硬删除前显示文章标题并要求确认。
- **访问与 SEO。** 首页、文章详情和关于页提供各自的 `title` 与 `description`。发布后正文完整展示，摘要仅在文章列表可见。

## 9. 响应式设计与验收

- 以 375px、768px、1280px 分别检查手机、平板和桌面，页面整体无横向滚动。
- 手机端首页简介和文章列表纵向排列。文章保持单栏，图片随内容宽度缩放，长代码块可在块内横向滚动。
- 后台列表在窄屏可改为卡片。标题、状态、浏览量、更新时间和编辑、删除入口都可读取或操作。编辑器在窄屏下采用上下布局或标签切换，确保输入与预览都能使用。
- 用键盘完成导航、登录、编辑和删除确认。对话框关闭后焦点回到触发按钮，焦点指示始终可见。
- 交付前走通登录、存草稿、发布、公开阅读、撤回和删除，核对 404 与统计，以及应用重启后的数据持久性。完整验收项见 [PRD](memory-bank/prd.md#7-首版验收清单)。
