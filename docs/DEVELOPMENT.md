# 开发

本地运行、检查、截图、部署和目录结构。写课和写交互组件看 [AUTHORING.md](AUTHORING.md)，设计系统的用法和例外看 [DESIGN.md](DESIGN.md)。

技术栈：Vite、React 19、TypeScript、Tailwind CSS v4、MDX、KaTeX、three.js、jim-uiux。

## 运行

```bash
npm install
npm run dev           # http://localhost:5273，纯本地，不连账号服务；英文版在 /en/ 下
npm run dev:account   # 同上，再起一个本地账号中心 http://127.0.0.1:8787 并连上它，联调登录和进度同步用
```

`dev:account` 用的是 [jim-learn](https://github.com/linjiejim/jim-learn) 带的 `jim-learn-account`：Node 22 内置 SQLite 直接运行，自动建表，数据存在 `.account.sqlite`。

```bash
npm run build      # 类型检查 + 打包到 dist/
npm run preview    # 在本地起打包后的站点
npm test           # 课程冒烟测试（中英文）+ 立体视图 + 设计守卫 + 账号与同步测试
```

## 助教

课程页右边的 AI 助教（侧栏「助教」，⌘J）是 [jim-learn/kit 的功能](https://github.com/linjiejim/jim-learn/blob/main/docs/tutor.md)：读者用自己的 DeepSeek key 提问，key 加密存在浏览器里，请求从浏览器直接发给 DeepSeek；选中文字可以问、可以记成笔记，之后一起问。行为、安全边界和测试都在 jim-learn，本仓库只有四处接线：

- `src/course.ts` 的 `tutor`：这门课讲什么、给模型的约定、课文原文从哪取、开不开试用。
- `vite.config.ts` 的 `lessonSources()`：构建时把每节课的原文写成 `dist/lesson-source/<章>/<课>.txt`（英文 `<课>.en.txt`），问到这节课时才取；`contentPolicy()`：给构建出的页面加内容安全策略，页面脚本只能向本站、DeepSeek、账号中心和统计发请求。
- `src/circuit/tutor-block.tsx`：回答里的 ` ```circuit ` 块，画成原理图；「电路台」页面是 `src/site/BenchPage.tsx`。语法、排版和给模型的说明见 [CIRCUIT.md](CIRCUIT.md)。画电路时默认深入思考、电路台上先提示问什么，在 `src/circuit/asking.ts`。
- `src/tests/tutor.test.tsx`：侧栏里有入口、每节写好的课都有原文文件。

开发时不用真 key 也能试：起一个兼容 OpenAI 接口的本机服务，在助教的设置里把「接口地址」指过去（这两个输入框只在开发时出现，`customEndpoint: import.meta.env.DEV`）。

试用额度（登录的读者每天免费问几次）经账号中心转发，线上要先在账号中心那边开（jim-learn 的 [部署账号服务](https://github.com/linjiejim/jim-learn/blob/main/docs/deploy.md)），再让本站的构建带上 `VITE_TUTOR_TRIAL=1`。开发时一直是开的，本地联调：

```bash
TUTOR_KEY=anything TUTOR_BASE_URL=http://127.0.0.1:8799 npm run dev:account
```

加了新课不用做什么：原文文件按 `src/content` 里有什么生成。

使用统计只记次数，不记问了什么：读者打开助教、用自己的 key 得到回答时，页面向账号中心各报一次匿名计数；试用由账号中心自己记。没配账号中心就什么都不报。看数字在 jim-learn 仓库跑 `npm run stats`，每个数字的意思见[使用统计](https://github.com/linjiejim/jim-learn/blob/main/docs/tutor.md#使用统计)。

## 检查

- **版面**（文字重叠、出界、图上标签压在线或点上、横向溢出）：开着开发服务器，`npm run audit`（jim-learn/kit 的 `jim-learn-audit`），桌面 1280 和手机 390 各跑一遍，有问题退出码 1；`-- --prefix basics/` 只查一章。
- **手机上的实验**：`node scripts/audit-mobile-labs.mjs` 检查每个实验在 375 × 667 上图和控件能否同屏。
- **动画讲解**：`npx jim-learn-films frames <章>/<课>` 拍联系表，逐帧看，见 AUTHORING.md「看画面」。
- 课程冒烟测试会把每节课的滑块拖到两端、按钮点一遍；立体视图另有 `src/tests/view3d.test.tsx`（画不出来时回到平面图）和 `src/tests/solid-scenes.test.tsx`（换上假的渲染器真跑每个场景）。

## 截图

### README 的封面、首页截图和动图

```bash
npx jim-learn-og readme                          # 首页和章节卡片，中英文 × 浅色深色，共 8 个文件，写进 docs/images/
node scripts/readme-media.mjs                    # 封面和动图，中英文 × 浅色深色，共 8 个文件，也写进 docs/images/
node scripts/readme-media.mjs demo-zh            # 只做名字里带这个的
SHOTS_DEV_URL=https://ohmwork.linjiejim.com node scripts/readme-media.mjs   # 拍线上的
```

- **封面** `cover-<语言>-<主题>.png`：1280 × 640 的 HTML 模板，左边名字和标语，右边是真页面截下来的立体 Uno。比例 2:1，也能直接当仓库的社交预览图（Settings → Social preview，要手动上传）。
- **首页截图** `home-<语言>-<主题>.png`（首屏）和 `chapters-<语言>-<主题>.png`（前三行章节卡片，鼠标指着其中一张）：几门课共用 jim-learn 的命令，改了首页就重拍。
- **动图** `demo-<语言>-<主题>.gif`：「用正弦波拼出一个波形」实验，谐波滑块从 1 拖到 25 再回来。每个取值截一帧，ffmpeg 用 64 色调色板压成 GIF，每张 500 KB 上下；要装 ffmpeg（`brew install ffmpeg`）。
- 背景用 GitHub 页面本身的颜色（浅色 `#ffffff`、深色 `#0d1117`），README 里用 `<picture>` 按读者的主题挑一张，图没有边。

用本机装的 Chrome（playwright-core），减少动态效果（立体视图的镜头直接停在终点）、1.5 倍像素。默认拍 `http://localhost:5273`，开着开发服务器再跑。首页、Uno 的立体板子或傅里叶实验的界面改了，重跑一次。

### PR 里的截图和录屏

```bash
node scripts/pr-assets.mjs 5 login.png account.png   # 5 是 PR 号；还没开 PR 就写 draft
```

脚本把文件提交到本仓库的 `refs/pr-assets/pr-5`，在标准输出打印一段 markdown，直接贴进 PR 描述：竖图 240 宽每行三张，横图 460 宽每行两张，文件名当图注。链接钉在提交 SHA 上，之后再传也不会失效。

- 这个 ref 不在 `refs/heads` 下，`git clone`、`git fetch` 默认都不拉，仓库不会因为截图变大（`git clone --mirror` 会拉）。工作区和暂存区不受影响。
- 支持 png / jpg / webp / gif / mp4 / mov，单个文件不超过 50 MB。视频会用 ffmpeg 转成 GIF 内嵌（`brew install ffmpeg`），另附原片链接；没装 ffmpeg 就只有链接。
- **传上去就永久公开**：任何人拿到链接都能打开，旧的 ref 不清理，删掉也不保证马上打不开。截图里不能有真实用户的数据、密钥、token、本机路径。
- 要有本仓库的推送权限。从 fork 提 PR 的外部贡献者用不了，照旧把图拖进 GitHub 网页的输入框就行。
- Claude 云端会话只能推 `refs/heads/*`：脚本被拒后会自动改推临时分支 `pr-assets-inbox/<PR号>-<随机>`，[PR assets inbox](../.github/workflows/pr-assets-inbox.yml) 工作流把素材搬进 `refs/pr-assets/pr-<PR号>`，再删掉这个分支。打印出的链接推上去就能用，搬完以后也一直能用。
- 想看一个 PR 传过哪些文件：`git fetch origin refs/pr-assets/pr-5 && git ls-tree -r --name-only FETCH_HEAD`。

### 分享图

- 首页用 `public/og.png`（1200 × 630，首页首屏截图）和 `public/apple-touch-icon.png`，由 `npx jim-learn-og site` 生成（英文首页 `public/og-en.png` 一起），改了首页或品牌标记后开着开发服务器重跑一次。
- 其余每个页面（课程、章节、工具、速查）各有一张卡片 `public/og/<页面路径>.png`，用同一个模板画：背景、品牌和版式共用，只换文字（章节、标题、摘要、难度和时长，来自 `src/site/seo.ts` 里每页的 `card`）。模板在 jim-learn/kit 里，各门课共用。改了课名、摘要或加了课，跑 `npm run og`（`jim-learn-og cards`），只重画变了的；不重画，`npm test` 会指出哪张过期了。模板改了是 kit 升版本的事，`OG_TEMPLATE` 也在 kit 里。

## 立体板子的数据

拆板子三课的立体板子从厂家的设计文件提取，原始文件放在不进仓库的 `.cache/board-sources/`，只提交提取出来的 `src/widgets/boards/<板子>/board3d.json`：

| 板子 | 原始文件 | 重新生成 |
| --- | --- | --- |
| Arduino Uno | [A000066 CAD 文件](https://docs.arduino.cc/hardware/uno-rev3/)里的 `UNO-TH_Rev3e.brd`（CC BY-SA 4.0） | `python3 -I scripts/boards/eagle-board3d.py <.brd> src/widgets/boards/uno/board3d.json --id arduino-uno` |
| Raspberry Pi Pico | [Pico 的 STEP 模型和设计文件](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html)（公开发布，无限制） | `uv run --with build123d --with openpyxl python -I scripts/boards/pico-step-board3d.py <Pico-R3.step> <BOM.xlsx> src/widgets/boards/pico/board3d.json` |
| ESP32-DevKitC V4 | [乐鑫的 PCB 版图和尺寸图](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) | `python3 -I scripts/boards/esp32-pdf-board3d.py <layout.pdf> src/widgets/boards/esp32/board3d.json --dxf <dimensions.dxf>` |

数据格式写在 `src/widgets/boards/three/types.ts` 和各脚本开头。怎么给一块板子做立体图，见 AUTHORING.md「立体板子」。

## 部署

线上地址 <https://ohmwork.linjiejim.com>，托管在 GitHub Pages。推送到 `main` 后，`.github/workflows/deploy.yml` 会先跑测试、打包，再发布；拉取请求只跑检查，不发布。

- **域名**：在仓库的 Pages 设置里绑定。DNS 在腾讯云 DNSPod，记录为 `CNAME ohmwork → linjiejim.github.io.`
- **页面路由**：用的是路径式路由。打包时给每个页面（课程、章节、工具、速查）各写一份 HTML，带它自己的标题、描述和分享卡片，深层链接直接返回 200；另写 `404.html`（不进搜索）兜住其余地址，和 `sitemap.xml`。页面清单在 `src/site/seo.ts`（jim-learn/kit 的 `createSeo`：首页、各章、各课由目录生成，这里只加工具箱、各工具、符号速查、术语表），加课不用另外登记。
- **语言**：中文在根路径，英文在 `/en/` 下。「是否发布」在 `src/site/site.config.ts`，写法见 AUTHORING.md「多语言」。
- **助教**：读者自己的 key 不经过任何服务器，没有要部署的东西。构建检查里多一条：`dist/lesson-source/` 下的课文原文必须在。试用额度走账号中心，有两个开关：账号中心那边设了 `TUTOR_KEY` 才有额度可用；本站构建带 `VITE_TUTOR_TRIAL=1`（仓库 **Settings → Variables**）面板才会向读者提起试用。先开前一个，再开后一个，否则读者登录了却没有试用可用。
- **可选的登录与进度同步**：用 Jim 各门课共用的账号中心 `https://account.jimlin.me`。账号服务、协议和这里用的客户端核心都在 [jim-learn](https://github.com/linjiejim/jim-learn) 仓库，部署也在那边做；登录界面、文案和进度的对接也在 jim-learn/kit 里，本仓库只在 `src/course.ts` 给出账号中心地址。构建时带 `VITE_ACCOUNT_BASE`（仓库 **Settings → Variables → Actions** 里设成 `https://account.jimlin.me`，`deploy.yml` 会读）才显示登录入口；没配就是纯本地模式。

## 目录结构

```
src/
  course.ts      Ohmwork 在 jim-learn/kit 眼里的样子：目录、正文和动画在哪、文案、颜色、账号中心
  i18n/          语言：kit 的路径前缀和 useCopy 的转出口，本课自己的中英文
  curriculum/    课程目录（英文在 curriculum.en.ts）
  content/       课程正文，<章>/<课>.mdx，英文是同目录的 <课>.en.mdx
  films/         课前动画讲解，<章>/<课>/：旁白、配音、画面
  widgets/       各章的交互组件，<章>/<组件>.tsx；立体视图是旁边按需加载的 *3D.tsx
    boards/      拆板子：框图、分步读图，three/ 是立体板子（板面、元件库、场景、导览）
  circuit/       电路描述画成原理图：解析、排版、绘图、电路台的共享状态、内置电路
  lab/           交互工具包：jim-learn/kit/lab，加上本课的 Schematic 电路图与元件符号、立体视图、电路数学、颜色
    three/       立体视图的舞台（three.js，只在按需加载的块里）
  site/          本课的配置和页面：site.config.ts、seo.ts、text.ts，外壳和首页的薄包装，电路台、工具箱、符号速查
  tests/         课程冒烟测试、立体视图、设计守卫、账号与同步测试
scripts/         README 截图、PR 素材、手机上实验同屏的检查，boards/ 是立体板子的数据提取
docs/
  CIRCUIT.md     电路图：语法、怎么排版、给模型的说明怎么测
  AUTHORING.md   怎么写一节课、交互组件、立体视图、动画讲解、拆板子、多语言
  DESIGN.md      设计系统的用法和例外
  DEVELOPMENT.md 这一页
```

## 加一节课

1. 在 `src/curriculum/curriculum.ts` 里登记标题、摘要、难度和时长（英文在 `curriculum.en.ts`）。
2. 写 `src/content/<章>/<课>.mdx`，交互组件放 `src/widgets/<章>/`。
3. 照 [AUTHORING.md](AUTHORING.md) 的规范写，跑 `npm run og` 画分享卡（要本机装着 Chrome），再跑 `npm test`。
