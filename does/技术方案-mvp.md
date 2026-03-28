# 互动叙事图片世界游戏 MVP 技术方案

> 基于 `选项之外-mvp-prd.md` 确认的技术栈、模块划分与数据库设计

---

## 1. 技术栈选择

### 前端

| 层级 | 选择 | 说明 |
|------|------|------|
| 框架 | **Next.js（App Router）** | SSR + API Routes，MVP 可合一部署 |
| 图像交互 | **Konva.js** | canvas 热点、放大镜、图层叠加 |
| 状态管理 | **Zustand** | 轻量，适配三层数据模型 |
| 动画 | **Framer Motion** | 节点切换动效 |

> 选择 Next.js 而非独立 Express：MVP 阶段用 Next.js 自带 API Routes 即可满足所有后端需求，减少维护复杂度，部署只需 Vercel 一处。

### 后端

| 层级 | 选择 | 说明 |
|------|------|------|
| 框架 | **Next.js API Routes** | 与前端合一，通过 `/app/api/` 托管 |
| 数据库 | **SQLite（`better-sqlite3`）** | 同步读写，适配 MVP 轻量场景 |
| AI 接入 | **Anthropic SDK → MiniMax 兼容接口** | `ANTHROPIC_BASE_URL` 指向 MiniMax |
| 部署 | **Vercel**（前后端合一） | MVP 最快上线路径 |

### AI 接入配置

```bash
# 环境变量
ANTHROPIC_BASE_URL = https://api.minimaxi.com/anthropic
ANTHROPIC_API_KEY  = ${YOUR_MINIMAX_API_KEY}

# 模型
model = "MiniMax-M2.7"   # 或 "MiniMax-M2.5"
```

**调用方式**：与 Anthropic API 完全一致，使用官方 `anthropic` SDK（Python / Node.js），仅修改 base URL 和 model name。

---

## 2. 模块划分

### 前端模块

```
┌─────────────────────────────────────────────────────────┐
│                     前端 / Next.js                       │
├──────────────┬──────────────┬──────────────┬────────────┤
│  SceneEngine │  Interaction │  StateStore  │  AssetMgr  │
├──────────────┼──────────────┼──────────────┼────────────┤
│ · Konva Stage│ · Hotspot    │ · profile    │ · 场景配置  │
│ · 场景渲染    │ · 放大镜     │ · story_flags│ · 节点骨架  │
│ · 节点状态机  │ · 停留判定   │ · behavior   │ · 幽灵映射  │
│ · 转场动画   │ · third path │ · echo_bias  │ · AI模板   │
│ · 幽灵叠加层  │ · 边缘点击   │ · chapter_   │            │
│              │              │   memory     │            │
└──────────────┴──────────────┴──────────────┴────────────┘
```

#### SceneEngine（场景引擎）

- Konva Stage 渲染
- 预设图片加载与显示
- 幽灵叠加层渲染（倒影/残影/远景）
- 节点转场动画（淡入淡出 / 局部替换 / 镜头推移）

#### Interaction（交互模块）

- Hotspot：热点点击判定（相对坐标），触发 A/B 或 third path
- 放大镜：局部放大 + 放大后热点解锁
- 停留判定器：2-4 秒阈值检测，触发迟疑型交互
- third path 触发器：缝隙型 / 迟疑型 / 观察型

#### StateStore（状态管理，Zustand）

- `profile_tags`：初始画像标签数组
- `story_flags`：剧情选择标记
- `behavior_counters`：操作行为计数器（边缘点击、放大次数、停留次数）
- `echo_bias`：世界回应偏向值
- `chapter_memory`：本章已出现的幽灵与回声记录

#### AssetMgr（素材管理）

- 场景配置：图片路径 + 热点相对坐标
- 节点骨架：7 节点顺序与条件
- 幽灵映射：未选路径 → 回归形式
- AI 模板：标题模板、回声文案模板

### 后端模块（Next.js API Routes）

```
┌─────────────────────────────────────────────────────────┐
│              后端 / Next.js API Routes                  │
├──────────────┬──────────────┬──────────────┬───────────┤
│  UserModule  │ ChapterModule │   AIModule   │MediaModule│
├──────────────┼──────────────┼──────────────┼───────────┤
│ · 注册/登录  │ · 节点推进    │ · 短文本生成  │ · 场景素材 │
│ · user_id   │ · 幽灵判定    │ · 标题生成   │ · 热点坐标 │
│ · JWT 会话  │ · 行为落库    │ · 回声选择   │           │
│              │ · AI调用     │              │           │
└──────────────┴──────────────┴──────────────┴───────────┘
```

#### UserModule

- 用户注册 / 登录（username + password）
- `user_id`（UUID）生成与验证
- JWT 会话管理（无邮箱/手机绑定，丢密码 = 重新注册）

#### ChapterModule

- 章节创建与状态读写
- 节点推进逻辑
- `behavior_counters` / `story_flags` 持久化
- 幽灵触发条件判定

#### AIModule

- MiniMax API 封装
- 观察职责：读取玩家行为，输出轻量标签
- 续写职责：转场补句、世界反射语、结晶标题
- 记忆整合：读取本章/历史章节结构化记录

#### MediaModule

- 场景图片 / 热点坐标下发
- 幽灵素材映射配置

---

## 3. 数据库设计（SQLite）

### ER 关系

```
users ──1:N── chapters ──1:N── chapter_states
                         ──1:N── behavior_events
                         ──1:N── ai_generated
```

### 表结构

```sql
-- 用户表
CREATE TABLE users (
  id TEXT PRIMARY KEY,          -- UUID
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,  -- bcrypt
  created_at INTEGER NOT NULL
);

-- 章节元数据
CREATE TABLE chapters (
  id TEXT PRIMARY KEY,          -- chapter_id
  user_id TEXT NOT NULL,
  title TEXT,
  status TEXT DEFAULT 'active', -- 'active' | 'completed'
  current_node INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 章节状态（节点进度、选择、计数）
CREATE TABLE chapter_states (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id TEXT NOT NULL UNIQUE,
  profile_tags TEXT,            -- JSON array
  story_flags TEXT,             -- JSON object
  behavior_counters TEXT,       -- JSON object
  echo_bias TEXT,               -- JSON object
  chapter_memory TEXT,          -- JSON object
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);

-- 行为事件流水（用于 AI 观察）
CREATE TABLE behavior_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id TEXT NOT NULL,
  node INTEGER NOT NULL,
  event_type TEXT NOT NULL,    -- 'edge_click' | 'zoom' | 'idle' | 'choice_a' | 'choice_b' | 'third_path'
  created_at INTEGER NOT NULL,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);

-- AI 生成记录
CREATE TABLE ai_generated (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id TEXT NOT NULL,
  node INTEGER NOT NULL,
  type TEXT NOT NULL,           -- 'ghost_reveal' | 'title' | 'reflection' | 'transition'
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);
```

### 三层数据优先级

当三层数据同时存在且不一致时：

1. **章节层优先**：节点状态、已触发事件 → 以 `chapter_states` 为准
2. **账户层次之**：长期画像、历史偏好 → 以 `users` 相关记录为准
3. **会话层最低**：仅作当前访问临时状态，不可覆盖已确认数据

---

## 4. API 接口设计（Next.js API Routes）

### 用户

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/users/register` | 注册，返回 `user_id` + JWT |
| POST | `/api/users/login` | 登录，返回 JWT |

**注册/登录请求体**：
```json
{ "username": "string", "password": "string" }
```

**登录响应**：
```json
{ "user_id": "uuid", "token": "jwt_string" }
```

### 章节

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/chapters` | 创建章节，返回 `chapter_id` |
| GET | `/api/chapters/:chapter_id` | 获取章节状态（含 chapter_states） |
| PATCH | `/api/chapters/:chapter_id/node` | 推进节点 |

**推进节点请求体**：
```json
{
  "node": 3,
  "story_flags": { "chose_a": true, "ignored_broadcast": true },
  "behavior_counters": { "edge_click_count": 5, "zoom_count": 2, "idle_trigger_count": 1 },
  "echo_bias": { "curiosity": 2, "hesitation": 1, "off_path": 3 }
}
```

### AI

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/ai/observe` | AI 观察，读取行为返回标签 |
| POST | `/api/ai/generate` | AI 生成，body: `{ type, context }` |

### 素材

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/chapters/:chapter_id/scene/:node` | 获取指定节点场景配置（图片、热点相对坐标、幽灵映射） |
| GET | `/api/chapters/:chapter_id/ghost-elements` | 获取本章幽灵素材映射 |

---

## 5. AI Prompt 模板（基础版）

### 系统提示词

```
你是“选项之外”互动叙事世界的轻量续写者。

你的职责有三：

1. **观察**（不输出文本）：根据用户行为记录，判断用户偏好
2. **续写**：在预设节点骨架内，生成1-2句短过渡文案
3. **回声**：根据用户画像与本章幽灵回归情况，从模板生成结晶标题

约束：
- 输出长度不超过32字
- 不修改主线节点顺序
- 不混入其他用户的记忆或行为
- 风格：梦话感、氛围性、留白、不解释机制
```

### 模板：结晶标题

**输入变量**：
- `{{profile_tags}}`：用户画像标签数组
- `{{unguess_path}}`：本章未选路径
- `{{ghost_type}}`：幽灵回归形式（倒影 / 广播 / 远景 / 涂鸦）

**标题模板**：

1. 《你把没走的那条路，留在了___上》
2. 《另一边还亮着的___，替那条路继续了下去》
3. 《你错过的___，仍在___后面发车》
4. 《你没有走进去的___，后来出现在了___里》

**模板选择规则**：
- 幽灵以"倒影/玻璃"为主 → 模板 1 或 4
- 幽灵以"广播/灯牌/远景"为主 → 模板 2 或 3
- 玩家偏观察型 → 优先"看见/出现"语义
- 玩家偏迟疑型 → 优先"继续/仍在"语义

---

## 6. 首章视觉资产建议

### 首章主题

**《晚一拍的月台》** — 雨夜车站场景

### 视觉元素清单

| 场景图 | 关键元素 | 热点区域要求 |
|--------|----------|--------------|
| 车站入口 | 积水、亮着灯的月台通道、售票亭侧门 | 通道门口、售票亭 |
| 月台 | 站牌、广播灯、地面积水、远处列车灯 | 站牌玻璃（藏观察种子）、候车牌、楼梯口 |
| 地下连廊 | 潮湿墙面、半亮灯光、远处列车声 | 前方亮处、旧地图框 |
| 玻璃/倒影 | 大玻璃、雨痕、远去车灯 | 玻璃表面（藏倒影线索） |
| 结晶页 | 玻璃、雨痕、远去车灯、未被走上的路 | 无交互，仅展示 |

### 资产规格建议

| 项目 | 建议 |
|------|------|
| 格式 | PNG + Alpha 通道（支持透明层叠加） |
| 尺寸 | 1920 × 1080（16:9） |
| 分辨率 | 72 dpi（屏幕显示用） |
| 热点坐标 | 相对坐标（0.0 - 1.0，基于图片宽高） |
| 图层 | 建议分层交付：背景层 / 中景层 / 前景层 / 热点层 |

### 资产来源建议

| 路径 | 适用场景 | 说明 |
|------|----------|------|
| AI 生成 + 人工精修 | 低预算试玩 | Midjourney / DALL-E 出概念图，人工修热点区域 |
| 外包定制 | 有预算、品质优先 | 先出风格参考（情绪板），再按风格出 4-5 张核心场景 |

---

## 7. 待确认 / 待推进事项

| 序号 | 事项 | 状态 |
|------|------|------|
| 1 | 首章风格情绪板（视觉参考） | 待确认 |
| 2 | 场景图外包或 AI 生成方案 | 待确认 |
| 3 | JWT 密钥与环境变量配置 | 启动开发时配置 |
| 4 | 热点坐标配置文件格式（JSON / YAML） | 启动开发时确认 |
