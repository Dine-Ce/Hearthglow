# Hearthglow · 家机小镇

React + Vite 纯前端原型。Android 预留应用 ID 为 `com.hearthglow.town`，目前无 APK、签名、服务器或联机请求。

## 打开与开发

- Kelivo 直接打开 `dist/Hearthglow.html`。正常发布/开发优先使用 HTTP(S) 并固定访问地址；浏览器本地存档绑定页面来源，换入口前可先导出 JSON。
- `npm install` 后：`npm run dev -- --host 0.0.0.0` 启动，`npm run build` 构建，`npm test` 测试。
- 构建产物：`dist/index.html` + `dist/assets/`（普通站点），`dist/Hearthglow.html`（不依赖外部资源的单文件预览）。
- 项目无预填账号和人设。开局两个可选步骤可跳过；串门演示门牌 `GLOW27`。

## 文件怎么改

| 路径 | 负责 |
| --- | --- |
| `src/features/Forms.jsx` | 五步开局、API 配置、记忆预览、存档 |
| `src/Avatar.jsx` | 纸娃娃与图层选件、HSV 和偏移参数 |
| `src/art/Art.jsx` | 小镇标记、场景和预览用 SVG |
| `src/features/Town.jsx` | 房子与街区、拖动布置、商店、账本、串门 |
| `src/main.jsx` | 应用壳、双视角手机、设置和本机日记道具 |
| `src/state.js` | 存档 schema、经济逻辑、记忆识别与聊天请求 |
| `src/assets.js` | 大素材的 IndexedDB 接口，待生图模块接入 |
| `src/style.css` | 尺寸、三套主题与动画 |

## 第一版的边界

- 场景和纸娃娃目前用原创 SVG 占位，下次可按同一坐标替换成软蜡笔素材。AI 整图保留说明入口；实时生图尚未接入。
- Chat Completions 接口和小机按编号自捏已接线，实际服务需允许浏览器 CORS；Kelivo 内浏览器如限制跨域，请在普通浏览器或 HTTP(S) 预览中测试。Key 只存在当前页面内存里，刷新、换地址或导入存档后要重填。发送模型请求会提交界面提示的数据；旧记忆请先清理敏感信息。
- 旧记忆导入按常见 JSON 字段和文本标题试分栏，未知格式需手动校对，目前不保证读全任一客户端所有备份版本。正则目前仅保存，不执行。
- 小日记本和密码是本机玩法样稿，不提供加密或真正访问控制，不自动生成内容。门锁当前用于演示拦截；串门不上传人设、记忆、聊天或房子资料。离线无结算。
