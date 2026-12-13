# 今日热榜 ‧ 实时榜中榜（静态 RSS）

把 [tophub.today/hot](https://tophub.today/hot)（实时榜中榜）变成三个可以直接订阅的静态 RSS 地址，由 GitHub Actions 每 30 分钟抓取一次并发布到 GitHub Pages。

之所以做成静态订阅，而不是自己跑一个 RSSHub 实例：`tophub.today` 部署在美国，会对中国住宅宽带 IP 做严格的人机校验（普通 HTTP 客户端一律 403），而 GitHub Actions 的机房出口不受这个限制。

## 订阅地址

部署完成后地址形如：

```
https://<你的GitHub用户名>.github.io/<仓库名>/tophub-hot-1.xml    日榜
https://<你的GitHub用户名>.github.io/<仓库名>/tophub-hot-7.xml    周榜
https://<你的GitHub用户名>.github.io/<仓库名>/tophub-hot-30.xml   月榜
```

访问站点根路径会看到一个简单的导航页。

## 部署（三步）

1. **建仓库并推送**

   ```bash
   cd tophub-hot-feed
   git init -b main
   git add -A
   git commit -m "feat: tophub hot feed"
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```

   > GitHub Pages 对**私有仓库**需要付费套餐，免费额度下请把仓库设为 Public。

2. **打开 Pages**

   仓库 → Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。

3. **手动跑一次**

   仓库 → Actions → `tophub-hot-feed` → Run workflow。首次运行完成后，Pages 地址就会出现在 workflow 的 deploy job 里，也能在 Settings → Pages 顶部看到。

之后 cron 每 30 分钟自动跑一次（整点和半点）。

## 工作流做了什么

```
checkout → setup-node 22 → npm ci → npm run build → npm run generate → upload-pages-artifact → deploy-pages
```

- `npm run build`：用 esbuild 把 RSSHub 路由文件 `lib/routes/tophub/hot.tsx` 和本地 stub 一起打包成单文件（`@/...` 别名指向 `generator/stub`，JSX 配置与 RSSHub 的 tsconfig 对齐）。
- `npm run generate`：依次生成日榜、周榜、月榜，每个榜期最多重试 3 次，**任一榜期最终失败则整个任务失败、不发布**，Pages 会继续沿用上一次成功的站点，不会出现 404。
- 生成的 `public/*.xml` 不打进 Git，只在 runner 里产出后直接作为 Pages 产物发布，仓库不会有每 30 分钟一次的提交噪音。

## 本地运行

```bash
npm install
npm run build
OUT_DIR=out node build/run.mjs 1     # 只跑日榜，输出到 out/
npm run generate                      # 三个榜期一起跑，输出到 public/
```

想离线调试渲染逻辑、不联网也能跑：

```bash
TOPHUB_FIXTURE=./fixture.json OUT_DIR=out node build/run.mjs 1
```

`fixture.json` 的格式就是接口返回体：`{"status":200,"data":[{ID,title,description,thumbnail,url,time,sitename,views,logo}, ...]}`。

## 需要知道的限制

| 项目 | 说明 |
| --- | --- |
| 时效 | cron 周期 30 分钟，GitHub 高负载时再延迟几分钟，所以订阅内容通常是 30–40 分钟内的榜单。榜中榜本身变化不快，够用；想更快可以把 `hot.yml` 的 `cron` 改回 `*/10`。 |
| 定时任务暂停 | 仓库连续 60 天没有任何活动，GitHub 会自动暂停 schedule。仓库里的 `keepalive` workflow 每月 1 日更新 `.github/keepalive.md` 制造一次提交来防止这件事，一般不用管。 |
| 单次抓取 | 每个榜期只发一次请求（重试另算），远低于会触发站点安全验证的频率。 |
| 条目时间 | `pubDate` 用的是接口里的话题时间戳；月榜里会出现较早的话题，这是接口本身的语义。 |
| 去重 | `guid` 为 `tophub/hot/{话题ID}`，同一话题跨期不会重复推送。 |

## 目录结构

```
.github/workflows/hot.yml      # 定时抓取 + 发布 Pages
.github/workflows/keepalive.yml # 每月一次提交，避免 schedule 被 GitHub 暂停
generator/
  build.mjs                    # esbuild 打包
  run.ts                       # 跑单个榜期并写 XML
  generate.mjs                 # 依次跑三个榜期，带重试
  render-rss.ts                # Data → RSS 2.0
  stub/                        # RSSHub 内部模块的替身（config / ofetch / parseDate / jsx）
lib/routes/tophub/
  hot.tsx                      # 路由本体，与准备提给上游 RSSHub 的版本完全一致
public/
  index.html                   # 站点导航页
```

`lib/routes/tophub/hot.tsx` 是准备提交给 [RSSHub](https://github.com/DIYgod/RSSHub) 上游的正式路由（`/tophub/hot/:days?`），本仓库只借用它来做静态生成。等上游合并后，自建实例就可以直接订阅 `/tophub/hot/7`，不必再依赖本仓库。
