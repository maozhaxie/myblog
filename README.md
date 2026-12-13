# 智能博客

一个单博主的个人博客。访客可以浏览文章和关于页，博主登录后可以保存草稿、发布、撤回和删除文章，并查看阅读统计。

## 本地启动

安装 Node.js 24 LTS。在项目根目录运行：

```powershell
npm ci
Copy-Item .env.example .env.local
npm run db:migrate
npm run admin:init
npm run dev -- --hostname 127.0.0.1 --port 3001
```

首次初始化时，在终端输入你自己的管理员账号与密码。之后可以直接启动开发服务，除非有新的数据库迁移。

- 公开站点 [http://127.0.0.1:3001](http://127.0.0.1:3001)
- 博主管理 [http://127.0.0.1:3001/admin/login](http://127.0.0.1:3001/admin/login)

修改 `site.config.ts` 可以更新站点名、作者昵称、简介、头像地址和对外链接。开发模式会重新加载配置，生产环境需要重新构建。默认数据库为 `data/blog.sqlite`，也可以通过 `DATABASE_PATH` 指定位置。

## 日常开发

- 检查代码与类型，运行 `npm run lint` 和 `npm run typecheck`。
- 修改数据库表定义后，运行 `npm run db:generate` 生成迁移，检查迁移内容后运行 `npm run db:migrate`。
- 构建生产版本，运行 `npm run build`。单机启动可用 `npm run start -- --hostname 127.0.0.1`。在本机以 HTTP 验证生产构建的登录时，将 `COOKIE_SECURE=false` 仅传给本机测试进程。

## 部署与备份

### 单机部署

准备一台安装 Node.js 24 LTS 的 Linux 服务器，将 `DATABASE_PATH` 指向应用发布目录外的可写位置，例如 `/var/lib/smart-blog/blog.sqlite`。部署过程包含安装锁定依赖、备份、迁移、构建和重启。仅在首次部署时初始化管理员。用 systemd 管理 `npm run start -- --hostname 127.0.0.1`，并配置工作目录和环境变量。

配置 Caddy 接收 HTTPS 请求后转给应用。下面的域名需换成自己的域名。仅当 Node.js 只接受可信反向代理转发时设置 `TRUST_PROXY=true`。在线环境使用默认的安全 Cookie 设置。

```caddyfile
blog.example.com {
    reverse_proxy 127.0.0.1:3000 {
        header_up X-Real-IP {remote_host}
    }
}
```

### 备份与恢复

运行 `npm run db:backup` 将 SQLite 在线快照写入数据库同级的 `backups` 目录。也可以运行 `npm run db:backup -- <新文件路径>` 指定新文件。定期运行备份并将快照保存到独立位置。

恢复时停止应用，保留当前数据库及关联文件作为回退副本，在新的数据库路径放入快照并更新 `DATABASE_PATH`。运行迁移后重启应用，检查文章与统计，再登录后台。建议先使用独立路径演练恢复。

## 项目文档

- [产品需求](memory-bank/prd.md)
- [实现计划](memory-bank/plan.md)
- [项目开发指导](blog.md)
