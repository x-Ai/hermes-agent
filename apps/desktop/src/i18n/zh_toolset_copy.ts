import type { Translations } from './types'

type ToolsetsCopy = Translations['settings']['toolsets']

// Settings › Capabilities provider picker copy, spread into `settings.toolsets` in zh.ts.
// `badgeTokens` and `tagCopy` are keyed by the VERBATIM badge token / provider tag the
// dashboard router emits (`hermes_cli/tools_config.py`, `TOOL_CATEGORIES`): a reworded
// row falls back to English silently, so a renamed tag needs its key updated here and
// the old spelling may stay for a backend that still sends it. The model maps are
// keyed by catalog model id (`GET /api/tools/toolsets/{name}/models`) or, for
// `modelSpeeds`, by the verbatim speed; a live catalog's compact strengths list
// ("4-15s, 720p, audio, i2v") goes through `modelStrengthTokens` instead.
export const zhToolsetBadgeTokens: ToolsetsCopy['badgeTokens'] = {
  recommended: '推荐',
  free: '免费',
  'free tier': '免费档',
  'keyless/paid': '免密钥/付费',
  'key optional': '密钥可选',
  local: '本地',
  'no Chromium': '无需 Chromium',
  'self-hosted': '自托管',
  paid: '付费',
  preview: '预览',
  subscription: '订阅',
  'no key': '免密钥',
  'search only': '仅搜索',
  'optional gateway': '可选网关',
  native: '原生',
  cloud: '云端'
}

export const zhToolsetTagCopy: ToolsetsCopy['tagCopy'] = {
  '30 prebuilt voices, controllable via prompts': '30 种预置语音，可通过提示词控制',
  'Anti-detection browser (Firefox/Camoufox)': '反检测浏览器 (Firefox/Camoufox)',
  'Background computer-use via cua-driver — does NOT steal your cursor or focus. Works with any model.':
    '通过 cua-driver 后台控制电脑 — 不会抢占你的光标或焦点，适用于任何模型',
  'Browser login at accounts.x.ai — no API key required': '在 accounts.x.ai 浏览器登录 — 无需 API 密钥',
  'Chatterbox, Qwen3-TTS, … — live catalog from api.deepinfra.com':
    'Chatterbox、Qwen3-TTS 等 — 来自 api.deepinfra.com 的实时目录',
  'Direct xAI API billing via XAI_API_KEY': '通过 XAI_API_KEY 直接按 xAI API 计费',
  'Good quality, no API key needed': '音质不错，无需 API 密钥',
  'Grok voices — uses xAI Grok OAuth or XAI_API_KEY': 'Grok 语音 — 使用 xAI Grok OAuth 或 XAI_API_KEY',
  'Headless Chromium, no API key needed': '无头 Chromium，无需 API 密钥',
  'High quality voices': '高质量语音',
  'Hosted Langfuse (cloud.langfuse.com)': '托管版 Langfuse (cloud.langfuse.com)',
  'Lightweight local ONNX TTS (~25MB), no API key': '轻量本地 ONNX TTS（约 25MB），无需 API 密钥',
  'Local neural TTS, 44 languages (voices ~20-90MB)': '本地神经网络 TTS，支持 44 种语言（语音包约 20-90MB）',
  'Managed Browser Use billed to your subscription': '托管 Browser Use，计入你的订阅',
  'Managed FAL image generation billed to your subscription': '托管 FAL 图像生成，计入你的订阅',
  'Managed image generation (FAL, Krea 2, Nous Portal models) billed to your subscription':
    '托管图像生成（FAL、Krea 2、Nous Portal 模型），费用计入你的订阅',
  'Managed FAL video generation billed to your subscription': '托管 FAL 视频生成，计入你的订阅',
  'Managed Firecrawl billed to your subscription': '托管 Firecrawl，计入你的订阅',
  'Managed web search and extract billed to your subscription': '托管网页搜索与内容提取，费用计入你的订阅',
  'Managed OpenAI TTS billed to your subscription': '托管 OpenAI TTS，计入你的订阅',
  'Most natural voices': '最自然的语音',
  'Multilingual, native Opus': '多语言，原生 Opus',
  'PKCE OAuth — opens the setup wizard': 'PKCE OAuth — 将打开设置向导',
  'REST API integration': 'REST API 集成',
  'Run your own Firecrawl instance (Docker)': '运行你自己的 Firecrawl 实例 (Docker)',
  'Self-hosted Langfuse instance': '自托管 Langfuse 实例',
  "Agentic web search via Grok's web_search tool — uses xAI Grok OAuth or XAI_API_KEY.":
    '通过 Grok 的 web_search 工具进行智能体式网页搜索 — 使用 xAI Grok OAuth 或 XAI_API_KEY',
  'Cloud browser with remote execution': '支持远程执行的云端浏览器',
  'Cloud browser with stealth and proxies': '带隐身与代理的云端浏览器',
  'FLUX, Qwen-Image, … — live catalog from api.deepinfra.com':
    'FLUX、Qwen-Image 等 — 来自 api.deepinfra.com 的实时目录',
  'Free, privacy-respecting metasearch. Point SEARXNG_URL at your instance.':
    '免费、尊重隐私的元搜索，把 SEARXNG_URL 指向你的实例',
  'Free-tier API key — 2k queries/mo, search only.': '免费档 API 密钥 — 每月 2000 次查询，仅搜索',
  'Full search + extract; supports direct API and Nous tool-gateway routing.':
    '完整的搜索 + 提取，支持直连 API 和 Nous 工具网关路由',
  'Full search + extract; supports keyless cloud, direct API, and Nous tool-gateway routing.':
    '完整的搜索与提取，支持免密钥云服务、直连 API 和 Nous 工具网关路由',
  'Gemini Flash Image, gpt-image-2, Krea 2, Qwen Image 3 & more via OpenRouter; uses OPENROUTER_API_KEY':
    '通过 OpenRouter 使用 Gemini Flash Image、gpt-image-2、Krea 2、Qwen Image 3 等模型，需要 OPENROUTER_API_KEY',
  'Gemini Flash Image & more via OpenRouter; uses OPENROUTER_API_KEY':
    '经 OpenRouter 使用 Gemini Flash Image 等，使用 OPENROUTER_API_KEY',
  'Image API model (from live OpenRouter catalog)': '图像 API 模型（来自 OpenRouter 实时目录）',
  'Image-output model (from live OpenRouter catalog)': '图像输出模型（来自 OpenRouter 实时目录）',
  'Krea 2 foundation model — Medium ($0.03), Large ($0.06), Medium Turbo ($0.015). Style transfer, moodboards, reference-guided generation. Direct key or managed Nous Subscription gateway.':
    'Krea 2 基础模型 — Medium ($0.03)、Large ($0.06)、Medium Turbo ($0.015)，风格迁移、情绪板、参考引导生成，可直连密钥或经托管 Nous 订阅网关',
  'LTX, Pixverse, Veo 3.1, Seedance 2.0, Kling 4K, Happy Horse — text-to-video & image-to-video':
    'LTX、Pixverse、Veo 3.1、Seedance 2.0、Kling 4K、Happy Horse — 文生视频与图生视频',
  'LTX, Pixverse, Seedance 2.0/2.5/Mini, Veo 3.1, MiniMax H3, FLUX 3, Kling 4K, Happy Horse, Grok Imagine, Gemini Omni — text-to-video & image-to-video':
    'LTX、Pixverse、Seedance 2.0/2.5/Mini、Veo 3.1、MiniMax H3、FLUX 3、Kling 4K、Happy Horse、Grok Imagine、Gemini Omni — 文生视频与图生视频',
  'Muse Image via Meta Model API (api.meta.ai)': '通过 Meta Model API（api.meta.ai）使用 Muse Image',
  'Objective-tuned search + parallel page extraction.': '面向目标调优的搜索 + 并行页面提取',
  "Objective-tuned search + page extraction on Parallel's anonymous free tier. Rate-limited under burst load.":
    '通过 Parallel 匿名免费套餐进行面向目标优化的搜索与页面提取，突发负载下会受到速率限制',
  'Objective-tuned search + parallel page extraction via the Parallel SDK. Unthrottled, guaranteed service.':
    '通过 Parallel SDK 进行面向目标优化的搜索与并行页面提取，无速率限制，服务有保障',
  'Pick from flux-2-klein, flux-2-pro, gpt-image, nano-banana, etc. — text-to-image & image editing':
    '可选 flux-2-klein、flux-2-pro、gpt-image、nano-banana 等 — 文生图与图像编辑',
  'Perplexity Search API — ranked, date-stamped web results plus query-relevant page snippets for extract.':
    'Perplexity 搜索 API — 提供按相关性排序且带日期的网页结果，并为内容提取返回与查询相关的页面摘要',
  'Reference-grounded image generation via Nous Portal (OpenRouter-backed)':
    '经 Nous Portal 的参考图像生成（OpenRouter 支撑）',
  'Search + extract in one provider.': '搜索 + 提取一体的提供方',
  'Search + extract. Works keyless; set TAVILY_API_KEY for higher limits.':
    '搜索与提取，无需密钥即可使用，设置 TAVILY_API_KEY 可获得更高限额',
  'Search + extract. Opt-in keyless; set TAVILY_API_KEY for higher limits.':
    '搜索与提取，可选择免密钥使用，设置 TAVILY_API_KEY 可获得更高限额',
  'Search via the ddgs Python package — no API key (pair with any extract provider)':
    '通过 ddgs Python 包搜索 — 无需 API 密钥（可搭配任意提取提供方）',
  'Search runs on the provider side (needs the Codex Responses transport + an openai-codex login); search only, extraction still uses another backend':
    '搜索由提供方侧执行（需要 Codex Responses 传输方式并登录 openai-codex），仅支持搜索，内容提取仍使用其他后端',
  'Semantic + neural web search with content extraction.': '语义 + 神经网络网页搜索，带内容提取',
  "Semantic + neural web search with content extraction on Exa's anonymous free tier. Rate-limited under burst load.":
    '通过 Exa 匿名免费套餐进行语义与神经网络网页搜索及内容提取，突发负载下会受到速率限制',
  'Semantic + neural web search with content extraction via the Exa SDK. Unthrottled, guaranteed service.':
    '通过 Exa SDK 进行语义与神经网络网页搜索及内容提取，无速率限制，服务有保障',
  "Independent web index for AI apps — fast search + page fetch on Keenable's anonymous free tier.":
    '面向 AI 应用的独立网页索引 — 通过 Keenable 匿名免费套餐提供快速搜索与页面抓取',
  'Independent web index for AI apps. Keyed access with higher limits and guaranteed service.':
    '面向 AI 应用的独立网页索引，密钥访问具有更高限额和服务保障',
  'Wan, p-video, … — live catalog from api.deepinfra.com; text-to-video & image-to-video':
    'Wan、p-video 等 — 来自 api.deepinfra.com 的实时目录，文生视频与图生视频',
  'gpt-image-2 at low/medium/high quality tiers — text-to-image & image editing':
    'gpt-image-2，低/中/高质量档 — 文生图与图像编辑',
  'gpt-image-2 via ChatGPT/Codex OAuth — no API key required; supports text and image inputs':
    '经 ChatGPT/Codex OAuth 使用 gpt-image-2 — 无需 API 密钥，支持文本与图像输入',
  'grok-imagine-image - text-to-image & image editing; uses xAI Grok OAuth or XAI_API_KEY. xAI Imagine storage is enabled so generated media gets a reusable public URL without an automatic expiry. xAI may bill for stored files and public URL hosting. Disable this with `image_gen.xai.storage.enabled: false` or set `expires_after` to change the retention.':
    'grok-imagine-image — 文生图与图像编辑，使用 xAI Grok OAuth 或 XAI_API_KEY，已启用 xAI Imagine 存储，生成的媒体会获得可复用的公开 URL 且不自动过期，xAI 可能对存储文件和公开 URL 托管计费，可用 `image_gen.xai.storage.enabled: false` 关闭，或设置 `expires_after` 更改保留期',
  'grok-imagine-video for text/reference; grok-imagine-video-1.5 for image-to-video; edit/extend: pass the stored public HTTPS MP4 (`video` / `public_url` from a prior Imagine result); uses xAI Grok OAuth or XAI_API_KEY. xAI Imagine storage is enabled so generated media gets a reusable public URL without an automatic expiry. xAI may bill for stored files and public URL hosting. Disable this with `video_gen.xai.storage.enabled: false` or set `expires_after` to change the retention.':
    'grok-imagine-video 用于文本/参考生成，grok-imagine-video-1.5 用于图生视频，编辑/扩展：传入此前 Imagine 结果的公开 HTTPS MP4（`video` / `public_url`），使用 xAI Grok OAuth 或 XAI_API_KEY，已启用 xAI Imagine 存储，生成的媒体会获得可复用的公开 URL 且不自动过期，xAI 可能对存储文件和公开 URL 托管计费，可用 `video_gen.xai.storage.enabled: false` 关闭，或设置 `expires_after` 更改保留期',
  'faster-whisper on-device, no API key': '本地 faster-whisper 转写，无需 API 密钥',
  'Managed OpenAI transcription billed to your subscription': '托管 OpenAI 转写，计入你的订阅',
  'voice transcription (gateway voice messages voice mode)': '语音转写（网关语音消息与语音模式）',
  'whisper-1, gpt-4o-transcribe, gpt-transcribe': 'whisper-1、gpt-4o-transcribe、gpt-transcribe',
  'Live STT catalog from api.deepinfra.com': '来自 api.deepinfra.com 的实时 STT 目录',
  'Whisper large-v3 family — very fast': 'Whisper large-v3 系列 — 速度极快',
  'Whisper via OpenRouter API': '经 OpenRouter API 使用 Whisper',
  'grok-stt — uses xAI Grok OAuth or XAI_API_KEY': 'grok-stt — 使用 xAI Grok OAuth 或 XAI_API_KEY',
  'scribe_v2 — diarization + audio-event tagging': 'scribe_v2 — 说话人区分 + 音频事件标注',
  'New SOTA web harness (CLI 3.0)': '全新最优 web 执行引擎 (CLI 3.0)',
  "No paid tier needed — uses Brave's free API.": '无需付费套餐 — 使用 Brave 免费 API',
  'Ultra-low-latency streaming': '极低延迟流式输出',
  'Zig headless browser spawned by Hermes, text-only (no screenshots)':
    '由 Hermes 启动的 Zig 无头浏览器，仅支持文本（不支持截图）',
  'LTX, Pixverse, Seedance 2.0/2.5/Mini, Veo 3.1, MiniMax H3, FLUX 3, Kling 4K, Happy Horse, Wan 2.2 — text-to-video & image-to-video':
    'LTX、Pixverse、Seedance 2.0/2.5/Mini、Veo 3.1、MiniMax H3、FLUX 3、Kling 4K、Happy Horse、Wan 2.2 — 文生视频与图生视频',
  'Pick from flux-2-klein, flux-2-pro, gpt-image, nano-banana-2, nano-banana-pro, etc. — text-to-image & image editing':
    '可选 flux-2-klein、flux-2-pro、gpt-image、nano-banana-2、nano-banana-pro 等 — 文生图与图像编辑',
  "A2A (Agent-to-Agent) protocol v1.0 support for Hermes Agent — both directions of the open Linux Foundation standard for inter-agent communication. OUTBOUND (client tools): a2a_discover, a2a_call, a2a_list, a2a_history, and a2a_orchestrate let the agent fetch another agent's Agent Card and send it tasks over JSON-RPC — works with any A2A-compliant peer (Hermes, LangChain, CrewAI, Google ADK, OpenClaw, ...). INBOUND (platform adapter): exposes Hermes as an A2A-discoverable agent. An Agent Card is served at /.well-known/agent-card.json (v1.0 canonical path; legacy agent.json also answers) and incoming tasks are routed into the agent's live gateway session like any other platform — so the agent that replies is the same one talking to its user, with full memory and context, not a throwaway clone. Security is on by default: no bearer Token configured => localhost-only bind. Inbound task text passes through prompt-injection filters; outbound text is scrubbed of credential-shaped strings; every exchange is audit-logged and persisted to disk outside the context-compaction pipeline so conversations survive compaction and restarts. Pure stdlib transport (http.server + urllib) — no a2a-sdk dependency required.":
    'A2A（Agent-to-Agent，智能体间协议）v1.0 支持 Hermes Agent — 实现 Linux 基金会开放标准的双向智能体间通信，OUTBOUND（客户端工具）：a2a_discover、a2a_call、a2a_list、a2a_history 和 a2a_orchestrate 让智能体获取其他智能体的 Agent Card 并通过 JSON-RPC 发送任务 — 兼容任何 A2A 兼容节点（Hermes、LangChain、CrewAI、Google ADK、OpenClaw 等），INBOUND（平台适配器）：将 Hermes 暴露为可被 A2A 发现的智能体，Agent Card 在 /.well-known/agent-card.json 提供（v1.0 规范路径，旧版 agent.json 也支持），传入任务会被路由到智能体的实时网关会话中，就像其他平台一样 — 因此响应的智能体是与用户对话的同一个，拥有完整内存和上下文，而非临时克隆体，默认开启安全机制：未配置 bearer Token 则仅绑定 localhost，入站任务文本会经过提示注入过滤，出站文本会清洗凭据型字符串，每次交换都会审计日志并持久化到磁盘（不在上下文压缩流程内），因此对话可以在压缩和重启后继续，纯标准库传输（http.server + urllib） — 无需 a2a-sdk 依赖',
  'whisper-large-v3-turbo, whisper-large-v3 — very fast': 'whisper-large-v3-turbo、whisper-large-v3 — 速度极快',
  'Grok Voice Transcribe — uses xAI Grok OAuth or XAI_API_KEY':
    'Grok Voice Transcribe — 使用 xAI Grok OAuth 或 XAI_API_KEY',
  'voxtral-mini-latest — multilingual': 'voxtral-mini-latest — 多语言',
  'GPT Image 2 / 2.5 Flare / 2.5 Sunburst — text-to-image & image editing':
    'GPT Image 2 / 2.5 Flare / 2.5 Sunburst — 文生图与图像编辑',
  'LTX 2.3/2.5, Pixverse, Seedance 2.0/2.5/Mini, Veo 3.1, MiniMax H3, FLUX 3, Kling 3.0/4K/O3, Wan 3.0, Happy Horse, Grok Imagine, Gemini Omni — text-to-video & image-to-video':
    'LTX 2.3/2.5、Pixverse、Seedance 2.0/2.5/Mini、Veo 3.1、MiniMax H3、FLUX 3、Kling 3.0/4K/O3、Wan 3.0、Happy Horse、Grok Imagine、Gemini Omni — 文生视频与图生视频',
  'Veo 3.1, Sora 2 Pro, Kling 3, Seedance 2, Wan 3, Hailuo 3, Grok Imagine & more — live catalog; text-to-video, image-to-video & reference-to-video; uses OPENROUTER_API_KEY':
    'Veo 3.1、Sora 2 Pro、Kling 3、Seedance 2、Wan 3、Hailuo 3、Grok Imagine 等 — 实时目录，支持文生视频、图生视频与参考生视频，需要 OPENROUTER_API_KEY',
  'LTX 2.3/2.5, Pixverse, Seedance 2.0/2.5/Mini, Veo 3.1, MiniMax H3, FLUX 3, Kling 3.0/4K/O3, Wan 2.7/3.0, Happy Horse, Grok Imagine, Gemini Omni — text-to-video & image-to-video':
    'LTX 2.3/2.5、Pixverse、Seedance 2.0/2.5/Mini、Veo 3.1、MiniMax H3、FLUX 3、Kling 3.0/4K/O3、Wan 2.7/3.0、Happy Horse、Grok Imagine、Gemini Omni — 文生视频与图生视频',
  'Krea 3 — generates and edits images ($0.03 at 1K, $0.06 at 2K) — and Krea 2 Medium ($0.03), Large ($0.06), Medium Turbo ($0.015) with style transfer and moodboards. Direct key or managed Nous Subscription gateway.':
    'Krea 3 — 生成与编辑图像（1K $0.03，2K $0.06）— 以及 Krea 2 Medium ($0.03)、Large ($0.06)、Medium Turbo ($0.015)，支持风格迁移与情绪板，可直连密钥或经托管 Nous 订阅网关',
  'Managed image generation (FAL, Krea 3 and Krea 2, Nous Portal models) billed to your subscription':
    '托管图像生成（FAL、Krea 3 与 Krea 2、Nous Portal 模型），费用计入你的订阅',
  'Fast, reliable fallback with good layout adherence': '快速可靠的备用模型，布局遵循能力良好',
  'Highest fidelity; best prompt adherence; slower on OpenRouter':
    '保真度最高、提示词遵循能力最佳，经 OpenRouter 使用时速度较慢',
  'Gemini image family, sub-2s, 14 aspect ratios incl. extreme':
    'Gemini 图像系列，不到 2 秒，支持 14 种含极端比例的宽高比',
  'Nano Banana 2 Lite enables high speed image generation a reality, while keeping the high quality editing of Nano Banana.':
    '高速生成图像，同时保留 Nano Banana 的高质量编辑能力',
  'Nano Banana Pro (Gemini 3 Pro Image) is designed to tackle the most challenging image generation by incorporating state-of-the-art reasoning capabilities. It is the best model for complex and multi-turn image generation and editing.':
    'Nano Banana Pro（Gemini 3 Pro Image）融合先进推理能力，可应对最具挑战性的图像生成，最适合复杂、多轮的图像生成与编辑',
  'Veo 3.1 is the latest text-to-video model from Google that generates high-fideli':
    'Google 最新文生视频模型，可由简单提示词生成带同步音频的高保真电影级视频'
}

export const zhModelLabels: ToolsetsCopy['modelLabels'] = {
  'gpt-image-2-low': 'GPT Image 2（低）',
  'gpt-image-2-medium': 'GPT Image 2（中）',
  'gpt-image-2-high': 'GPT Image 2（高）',
  'gpt-image-2.5-flare': 'GPT Image 2.5 Flare（自动）',
  'gpt-image-2.5-flare-low': 'GPT Image 2.5 Flare（低）',
  'gpt-image-2.5-flare-medium': 'GPT Image 2.5 Flare（中）',
  'gpt-image-2.5-flare-high': 'GPT Image 2.5 Flare（高）',
  'gpt-image-2.5-flare-xhigh': 'GPT Image 2.5 Flare（超高）',
  'gpt-image-2.5-flare-max': 'GPT Image 2.5 Flare（最高）',
  'gpt-image-2.5-sunburst': 'GPT Image 2.5 Sunburst（自动）',
  'gpt-image-2.5-sunburst-low': 'GPT Image 2.5 Sunburst（低）',
  'gpt-image-2.5-sunburst-medium': 'GPT Image 2.5 Sunburst（中）',
  'gpt-image-2.5-sunburst-high': 'GPT Image 2.5 Sunburst（高）',
  'gpt-image-2.5-sunburst-xhigh': 'GPT Image 2.5 Sunburst（超高）',
  'gpt-image-2.5-sunburst-max': 'GPT Image 2.5 Sunburst（最高）',
  'minimax-h3-max': 'MiniMax H3 Max（FAL 后训练版）'
}

export const zhModelSpeeds: ToolsetsCopy['modelSpeeds'] = {
  Fast: '快速',
  Slower: '较慢',
  '<1s': '少于 1 秒',
  '~1s': '约 1 秒',
  '~2s': '约 2 秒',
  '~3s': '约 3 秒',
  '~5s': '约 5 秒',
  '~5-10s': '约 5–10 秒',
  '~5-30s': '约 5–30 秒',
  '~6s': '约 6 秒',
  '~8s': '约 8 秒',
  '~8-15s': '约 8–15 秒',
  '~10s': '约 10 秒',
  '~10-20s': '约 10–20 秒',
  '~12s': '约 12 秒',
  '~15s': '约 15 秒',
  '~15-25s': '约 15–25 秒',
  '~20s': '约 20 秒',
  '~25-60s': '约 25–60 秒',
  '~30-60s': '约 30–60 秒',
  '~30-90s': '约 30–90 秒',
  '~40s': '约 40 秒',
  '~60-120s': '约 60–120 秒',
  '~60-180s': '约 60–180 秒',
  '~60-240s': '约 60–240 秒',
  '~120-300s': '约 120–300 秒',
  '~2min': '约 2 分钟',
  '<2s': '少于 2 秒',
  '~5-20s': '约 5–20 秒',
  '~5s (1K) / ~40s (2K, high thinking)': '约 5 秒（1K）/ 约 40 秒（2K，深度思考）'
}

export const zhModelDescriptions: ToolsetsCopy['modelDescriptions'] = {
  'grok-imagine-image': '生成快速、质量出色',
  'grok-imagine-image-2.0': '擅长文字与版式，小字号清晰可读，质量最佳',
  'grok-imagine-image-quality': '保真度和细节更高，速度比标准模型慢',
  'gpt-image-2-low': '迭代最快，成本最低',
  'gpt-image-2-medium': '均衡表现 — 默认选项',
  'gpt-image-2-high': '保真度最高，提示词遵循能力最强',
  'fal-ai/flux-2/klein/9b': '快速生成，文字清晰',
  'fal-ai/flux-2-pro': '影棚级写实效果',
  'fal-ai/z-image/turbo': '中英双语，60 亿参数',
  'fal-ai/nano-banana-pro': 'Gemini 3 Pro，深度推理与文字渲染',
  'fal-ai/nano-banana-2': '快速推理、多语言文字与信息图',
  'fal-ai/gpt-image-1.5': '提示词遵循度高',
  'fal-ai/gpt-image-2': '顶尖文字渲染与中日韩文支持，具备世界知识的写实效果',
  'fal-ai/ideogram/v3': '出色的字体排版',
  'fal-ai/recraft/v4/pro/text-to-image': '设计与品牌系统，适合生产使用',
  'fal-ai/qwen-image': '基于大语言模型，擅长复杂文字',
  'fal-ai/krea/v2/medium/text-to-image': '插画、动漫、绘画及富有表现力的艺术风格',
  'fal-ai/krea/v2/large/text-to-image': '写实摄影与原始质感（运动模糊、颗粒、胶片）',
  'bytedance/seedream/v5/pro/text-to-image': '字节跳动旗舰模型，擅长密集布局，原生支持 14 种语言文字',
  'bytedance/seedream/v5/lite/text-to-image': '更快、更经济的 Seedream 档位，支持高分辨率输出',
  'ideogram/v4/instant': '最新 Ideogram 排版能力，适合海报与标志，可即时生成',
  'ideogram/v4/fast': '通过 rendering_speed 提供 Ideogram V4 多档质量',
  'alibaba/qwen-image-3/text-to-image': '复杂中英文字渲染，分辨率可由提示词控制',
  'microsoft/mai-image-2.5-pro': '微软旗舰模型，适合主视觉与精确排版',
  'fal-ai/recraft/v4.1/text-to-image': '以设计为先的栅格图像，适合品牌系统与编辑设计',
  'openai/gpt-image-2.5/flare/text-to-image': '日常创作，自然光影与纹理',
  'openai/gpt-image-2.5/sunburst/text-to-image': '精细编辑，主体与构图保持一致',
  'xai/grok-imagine-image/v2.0/text-to-image': 'xAI，设计级文字排版与布局，提示词遵循能力强',
  'gpt-image-2.5-flare': '适合日常图像生成与编辑',
  'gpt-image-2.5-flare-low': '适合日常图像生成与编辑',
  'gpt-image-2.5-flare-medium': '适合日常图像生成与编辑',
  'gpt-image-2.5-flare-high': '适合日常图像生成与编辑',
  'gpt-image-2.5-flare-xhigh': '适合日常图像生成与编辑',
  'gpt-image-2.5-flare-max': '适合日常图像生成与编辑',
  'gpt-image-2.5-sunburst': '适合精细图像生成与编辑',
  'gpt-image-2.5-sunburst-low': '适合精细图像生成与编辑',
  'gpt-image-2.5-sunburst-medium': '适合精细图像生成与编辑',
  'gpt-image-2.5-sunburst-high': '适合精细图像生成与编辑',
  'gpt-image-2.5-sunburst-xhigh': '适合精细图像生成与编辑',
  'gpt-image-2.5-sunburst-max': '适合精细图像生成与编辑',
  'google/gemini-3.1-flash-lite-image': '价格低、速度快，支持 14 种精确宽高比和 14 张参考图',
  'google/gemini-3.1-flash-image': '宽高比与 Lite 相同，另支持分辨率控制（512/1K/2K/4K）',
  'openai/gpt-image-2': '编辑保真度最佳，最多 16 张参考图，提示词遵循能力最强',
  'openai/gpt-image-1-mini': '此处唯一支持透明背景（抠图 PNG）的模型',
  'microsoft/mai-image-2.5': '支持标准宽高比，可作为 Gemini 之外的可靠备选',
  'x-ai/grok-imagine-image-quality': '写实效果出色，支持最丰富的特殊宽高比与 1K/2K 分辨率',
  'krea/krea-2-medium': '写实且富有表现力，支持通过种子确定性复现',
  'krea/krea-2-medium-turbo': '成本最低，适合批量内容、卡片和缩略图，支持种子',
  'qwen/qwen-image-3-pro': '小字号文字与细节渲染精确，最多生成 6 张，支持 1K/2K 与种子',
  'krea-2-medium': '插画、动漫、绘画及富有表现力的风格，更快、更经济',
  'krea-2-large': '写实摄影、原始质感（运动模糊、颗粒）及富有表现力的风格',
  'krea-2-medium-turbo': 'Krea 2 中速度最快，以更低延迟和成本提供中等质量',
  'muse-image-1.0': 'Meta Model API 图像生成',
  'ltx-2.3': '220 亿参数模型，原生生成音频，价格实惠',
  'pixverse-v6': '经济实惠，支持负面提示词，时长 1–15 秒',
  'seedance-2.0-mini': '字节跳动，速度更快、成本更低的 Seedance 档位，支持音频与口型同步，4–15 秒',
  'veo3.1': 'Google DeepMind，电影级画面、原生音频，提示词遵循度高',
  'seedance-2.0': '字节跳动，电影级画面，同步音频与口型，4–15 秒',
  'seedance-2.5': '字节跳动旗舰模型，单次生成原生 30 秒视频，音频与画面共享潜空间，支持口型同步',
  'minimax-h3': 'MiniMax 前沿模型，原生 2K（最高 4K），5–15 秒，支持 7 种宽高比',
  'minimax-h3-max': 'FAL 后训练的 MiniMax H3，质量、提示词遵循与美感表现顶尖，数秒内生成 768p、5–15 秒视频',
  'flux-3': 'Black Forest Labs 前沿视频模型，原生音频，5–20 秒，支持 8 种宽高比',
  'grok-imagine-1.5': 'xAI，快速生成带音频的风格化视频，1–15 秒，每秒成本低',
  'gemini-omni-flash': 'Google，文生视频与图生视频，原生音频，符合物理规律的运动，最高 4K，3–10 秒',
  'kling-v3-4k': '4K 输出，原生中英文音频，3–15 秒',
  'happy-horse': '阿里巴巴旗舰模型，1080p，原生音频与多语言口型同步，3–15 秒，支持 9 种宽高比',
  'grok-imagine-video': '支持文生视频，同时兼容旧版图生视频流程',
  'grok-imagine-video-1.5': 'xAI 最新图生视频模型',
  'black-forest-labs/FLUX-1-schnell': '120 亿参数的蒸馏流模型，可在 1–4 步内快速生成高质量图像，提示词遵循能力强',
  'black-forest-labs/FLUX-2-klein-9b': 'FLUX 2 系列中质量与延迟平衡出色的生产级模型，支持先进的图像生成与编辑',
  'PrunaAI/p-image': '实时高保真图像生成，文字渲染、细节精度和提示词遵循表现出色，约 1 秒完成',
  'black-forest-labs/FLUX-1-dev': 'Black Forest Labs 的 120 亿参数图像模型，擅长复杂提示词、精细画面以及手部与面部结构',
  'black-forest-labs/FLUX-2-pro': '多参考图像生成与编辑，细节、色彩精度和空间推理出色，可精确控制写实效果',
  'stabilityai/sdxl-turbo': 'Stability AI 的高速 SDXL 蒸馏模型，用较少步骤生成高质量图像',
  'google/nano-banana-2': '高质量图像生成与编辑，结合 Google 图片搜索增强长尾实体识别和视觉理解',
  'google/nano-banana-pro': '融合先进推理能力，适合复杂、多轮图像生成与编辑',
  'Qwen/Qwen-Image-Max': '减少生成图像的"AI 感"，提升人物材质、自然纹理与文字渲染的真实感和细节',
  'Wan-AI/Wan2.6-T2I': '升级画质、美感与指令遵循能力，支持精确风格控制、写实人像、长文本理解及广泛文化题材',
  'Bria/fibo_edit': '面向生产的开源图像编辑模型，原生蒙版，采用轻量 80 亿参数架构',
  'black-forest-labs/FLUX-2-klein-4b': 'FLUX 2 系列中速度最快的模型，支持先进的图像生成与编辑',
  'black-forest-labs/FLUX-2-max': 'Black Forest Labs 新一代顶级图像模型，显著提升图像质量与编辑一致性',
  'black-forest-labs/FLUX-2-dev': '采用更快、更模块化的架构，提升性能与控制能力，适合自定义推理工作流',
  'Bria/fibo': '开源、原生 JSON 的文生图模型，可通过详细结构化描述精细控制光线、构图与相机参数',
  'ByteDance/Seedream-4':
    '先进的多模态图像创作模型，原生支持文本、单图与多图输入，可用于融合、编辑和批量生成并保持主体一致',
  'Bria/Bria-3.2-vector': '仅 40 亿参数的商用级文生图模型，美感与文字渲染出色，可媲美领先开源模型',
  'Bria/Bria-3.2': '仅 40 亿参数的商用级文生图模型，美感与文字渲染出色，可媲美领先开源模型',
  'Bria/blur_background': '在保持主体清晰的同时柔化背景，完全基于授权数据训练，适合安全的商业用途',
  'Bria/erase_foreground': '精确移除图像中的主要主体或前景对象，完全基于授权数据训练，适合专业与商业用途',
  'Bria/remove_background': '无缝移除图像背景，适合专业编辑，完全基于授权数据训练，可安全用于商业用途',
  'Bria/expand': '高质量扩展图像边界，通过生成新像素调整至所需宽高比，基于授权数据训练',
  'Qwen/Qwen-Image-Edit': '新一代图像编辑模型，擅长文字修改、风格迁移、视角变换和元素调整，同时保持整体一致性',
  'black-forest-labs/FLUX.1-Kontext-dev':
    '120 亿参数的图像编辑模型，可按自然语言进行一致的多步编辑，以开放权重按非商业许可发布',
  'black-forest-labs/FLUX-1-Redux-dev':
    '适用于 FLUX.1 基础模型的图像变体适配器，支持轻微变体、文字驱动的重绘和高质量 400 万像素输出',
  'black-forest-labs/FLUX-1.1-pro': 'Black Forest Labs 的先进专有模型，提示词遵循、画质、细节与输出多样性表现顶尖',
  'ByteDance/Seedance-1.5-Pro': '字节跳动专业视频模型，采用原生 V2A 生成，实现一体化、同步的音视频输出',
  'PrunaAI/p-video': '实时生成文本、图像与音频驱动的视频，最高支持 1080p 48 FPS、内置音频及 4 倍速预览模式',
  'Wan-AI/Wan2.2-T2V-A14B': '新一代 140 亿参数视频基础模型，采用两阶段去噪架构，可由文字提示生成连贯、清晰的 480p 视频',
  'Pixverse/Pixverse-6-T2V': '统一的模型驱动视频工作流，支持最长 15 秒、1080p 与多镜头引擎，适合叙事和专业营销内容',
  'ByteDance/Seedance-2.0': '新一代专业级多模态视频创作模型，支持图像、视频和音频等多模态参考输入',
  'Wan-AI/Wan2.6-T2V': '将提示词转换为流畅视频，智能镜头编排支持主体、场景与氛围一致的多镜头叙事',
  'nvidia/Cosmos3-Super': '统一理解与生成的世界基础模型，通过推理器与生成器共享潜在表示，生成写实且时间一致的模拟',
  'nvidia/Cosmos3-Nano': '统一理解与生成的世界基础模型，通过推理器与生成器共享潜在表示，生成写实且时间一致的模拟',
  'Pixverse/Pixverse-T2V-HD': 'PixVerse 1080p 高保真模式，显著提升锐度、清晰度与细节，适合精致的专业项目',
  'Pixverse/Pixverse-T2V': 'PixVerse 720p 快速可靠模式，适合预览和社交媒体内容，优先保障生成速度',
  'fal-ai/kling-image/v3/text-to-image': '快手，写实细节出色，原生 2K 价格低廉，宽高比选择丰富',
  'meta/muse-image/text-to-image': 'Meta，写实与文字排版兼顾，价格亲民',
  'Bria/remove_background_guided':
    'Bria 的提示词引导抠图：说明要保留或移除的内容，即可在原分辨率下得到带真实透明度的干净抠图，原始像素保持不变，完全基于授权数据训练，可安全用于商业用途',
  'Bria/fibo_edit-1.5': '基于 FIBO 1.5 的指令式图像编辑：用一句文字指令或蒙版编辑一张图，或将最多四张参考图合成为一张',
  'Bria/fibo-1.5':
    'Bria 的原生 JSON 文生图模型 FIBO 1.5，蒸馏至少量采样步并经后训练强化写实与质感，可用结构化提示词控制光线、构图与相机',
  'ltx-2.5': 'Lightricks 开源音视频模型，原生音频，图生视频最长 20 秒 / 4K，提供镜头运动预设',
  'minimax-h3-max-turbo': 'fal 面向吞吐调优的 H3 Max 变体，以更低的价格和延迟接近 Max 画质，480P–1080P，5–15 秒',
  'kling-v3': '快手前沿核心模型，电影级运动，原生音频，3–15 秒',
  'kling-v3-pro': 'Kling 3.0 最高画质档，电影级运动，原生音频，3–15 秒',
  'kling-o3': '快手前沿模型，原生多镜头叙事，可选音频，3–15 秒',
  'wan-3.0': '阿里巴巴最新一代，2–30 秒片段，原生音频，最高 1080p，支持口型同步',
  'wan-3.0-prime': '阿里巴巴高级档，迭代更快、保真度更高，2–30 秒，原生音频',
  'openai/gpt-image-2.6/flare/text-to-image': 'OpenAI 最新图像模型，适合日常创作与编辑',
  'openai/gpt-image-2.6/sunburst/text-to-image': 'OpenAI 最新图像模型，擅长精细编辑并保持一致',
  'krea-3': '按指令生成图像或编辑现有图像，保持产品、角色、标志与文字一致',
  'x-ai/grok-imagine-image-2.0': '写实效果出色，支持最丰富的特殊宽高比（9:19.5、20:9、2:1 等），1K/2K，低/中质量档',
  'Bria/fibo-2.0':
    'Bria 最新的原生 JSON 文生图模型 FIBO 2.0，接替 FIBO 1.0 与 1.5，可用结构化提示词控制光线、构图与相机，仅使用授权数据训练，可安全商用',
  'Lightricks/LTX-2.3-Pro':
    'Lightricks 更高保真的 LTX-2.3 模型，可由文本或首帧生成横屏或竖屏视频，最高 4K、24–50 fps，带同步音频，片段时长 6、8 或 10 秒',
  'Lightricks/LTX-2.3-Fast':
    'Lightricks 成本最低的视频模型，可由文本或首帧生成横屏或竖屏视频，最高 4K、24–50 fps，带同步音频，片段最长 20 秒',
  'Lightricks/LTX-2.5-Pro':
    'Lightricks 更高保真的 LTX-2.5 模型，可由文本或首帧生成 16:9、9:16、1:1、3:2 或 2:3 视频，最高 4K、24–50 fps，带同步音频与原生多镜头，片段时长 6、8 或 10 秒',
  'Lightricks/LTX-2.5-Fast':
    'Lightricks 速度优化的 LTX-2.5 模型，可由文本或首帧生成 16:9、9:16、1:1、3:2 或 2:3 视频，最高 4K、24–50 fps，带同步音频与原生多镜头，片段最长 20 秒',
  'wan-2.7': '阿里巴巴，1080p，自动生成音频，支持多镜头提示词，2–15 秒'
}

export const zhModelPrices: ToolsetsCopy['modelPrices'] = {
  'gpt-image-2-low': '价格因用量而异',
  'gpt-image-2-medium': '价格因用量而异',
  'gpt-image-2-high': '价格因用量而异',
  'fal-ai/flux-2/klein/9b': '$0.006/百万像素',
  'fal-ai/flux-2-pro': '$0.03/百万像素',
  'fal-ai/z-image/turbo': '$0.005/百万像素',
  'fal-ai/nano-banana-pro': '$0.15/张图（1K）',
  'fal-ai/nano-banana-2': '低成本 Flash 档位',
  'fal-ai/gpt-image-1.5': '$0.034/张图',
  'fal-ai/gpt-image-2': '$0.04–0.06/张图',
  'fal-ai/ideogram/v3': '$0.03–0.09/张图',
  'fal-ai/recraft/v4/pro/text-to-image': '$0.25/张图',
  'fal-ai/qwen-image': '$0.02/百万像素',
  'fal-ai/krea/v2/medium/text-to-image': '$0.030（文本）/ $0.035（风格参考）',
  'fal-ai/krea/v2/large/text-to-image': '$0.060（文本）/ $0.065（风格参考）',
  'bytedance/seedream/v5/pro/text-to-image': '$0.0675/张图（≤1536²）',
  'bytedance/seedream/v5/lite/text-to-image': '$0.035/张图',
  'ideogram/v4/instant': '$0.0075/百万像素',
  'ideogram/v4/fast': '$0.005–0.018/百万像素',
  'alibaba/qwen-image-3/text-to-image': '$0.04（1K）/ $0.075（2K）每张图',
  'microsoft/mai-image-2.5-pro': '~$0.17/张图',
  'google/nano-banana-2-lite': '~$0.04/张图（固定 1K）',
  'fal-ai/recraft/v4.1/text-to-image': '$0.035/张图',
  'openai/gpt-image-2.5/flare/text-to-image': '按 Token 计费',
  'openai/gpt-image-2.5/sunburst/text-to-image': '按 Token 计费',
  'xai/grok-imagine-image/v2.0/text-to-image': '$0.06/张图（1K，中等质量）',
  'gpt-image-2.5-flare': '价格因用量而异',
  'gpt-image-2.5-flare-low': '价格因用量而异',
  'gpt-image-2.5-flare-medium': '价格因用量而异',
  'gpt-image-2.5-flare-high': '价格因用量而异',
  'gpt-image-2.5-flare-xhigh': '价格因用量而异',
  'gpt-image-2.5-flare-max': '价格因用量而异',
  'gpt-image-2.5-sunburst': '价格因用量而异',
  'gpt-image-2.5-sunburst-low': '价格因用量而异',
  'gpt-image-2.5-sunburst-medium': '价格因用量而异',
  'gpt-image-2.5-sunburst-high': '价格因用量而异',
  'gpt-image-2.5-sunburst-xhigh': '价格因用量而异',
  'gpt-image-2.5-sunburst-max': '价格因用量而异',
  'krea-2-medium': '$0.030（文本）/ $0.035（风格参考）/ $0.040（情绪板）',
  'krea-2-large': '$0.060（文本）/ $0.065（风格参考）/ $0.070（情绪板）',
  'krea-2-medium-turbo': '$0.015（文本）/ $0.0175（风格参考）',
  'muse-image-1.0': '$0.01/张图',
  'ltx-2.3': '经济',
  'pixverse-v6': '经济',
  'seedance-2.0-mini': '经济',
  'veo3.1': '高级',
  'seedance-2.0': '高级',
  'seedance-2.5': '高级',
  'minimax-h3': '高级',
  'minimax-h3-max': '高级',
  'flux-3': '高级',
  'grok-imagine-1.5': '高级',
  'gemini-omni-flash': '高级',
  'kling-v3-4k': '高级',
  'happy-horse': '高级',
  'grok-imagine-video': '详见 https://docs.x.ai/developers/models/grok-imagine-video',
  'grok-imagine-video-1.5': '详见 https://docs.x.ai/developers/pricing',
  'black-forest-labs/FLUX-1-schnell': '$0.0005/张图',
  'black-forest-labs/FLUX-2-klein-9b': '$0.0150/张图',
  'PrunaAI/p-image': '$0.0050/张图',
  'black-forest-labs/FLUX-1-dev': '$0.0090/张图',
  'black-forest-labs/FLUX-2-pro': '$0.0150/张图',
  'stabilityai/sdxl-turbo': '$0.0002/张图',
  'Qwen/Qwen-Image-Max': '$0.0750/张图',
  'Wan-AI/Wan2.6-T2I': '$0.0300/张图',
  'Bria/fibo_edit': '$0.0400/张图',
  'black-forest-labs/FLUX-2-klein-4b': '$0.0140/张图',
  'black-forest-labs/FLUX-2-max': '$0.1000/张图',
  'black-forest-labs/FLUX-2-dev': '$0.0100/张图',
  'Bria/fibo': '$0.0400/张图',
  'ByteDance/Seedream-4': '$0.0400/张图',
  'Bria/Bria-3.2-vector': '$0.0400/张图',
  'Bria/Bria-3.2': '$0.0400/张图',
  'Bria/blur_background': '$0.0400/张图',
  'Bria/erase_foreground': '$0.0400/张图',
  'Bria/remove_background': '$0.0180/张图',
  'Bria/expand': '$0.0400/张图',
  'Qwen/Qwen-Image-Edit': '$0.0250/张图',
  'black-forest-labs/FLUX.1-Kontext-dev': '$0.0100/张图',
  'black-forest-labs/FLUX-1-Redux-dev': '$0.0120/张图',
  'black-forest-labs/FLUX-1.1-pro': '$0.0400/张图',
  'fal-ai/kling-image/v3/text-to-image': '$0.028/张图',
  'meta/muse-image/text-to-image': '$0.01/张图',
  'Bria/remove_background_guided': '$0.0300/张图',
  'Bria/fibo_edit-1.5': '$0.0400/张图',
  'Bria/fibo-1.5': '$0.0400/张图',
  'ltx-2.5': '经济',
  'minimax-h3-max-turbo': '高级',
  'kling-v3': '高级',
  'kling-v3-pro': '高级',
  'kling-o3': '高级',
  'wan-3.0': '高级',
  'wan-3.0-prime': '高级',
  'openai/gpt-image-2.6/flare/text-to-image': '按 Token 计费',
  'openai/gpt-image-2.6/sunburst/text-to-image': '按 Token 计费',
  'krea-3': '$0.03（1K）/ $0.06（2K），每张参考图 +$0.02（1K）或 $0.07（2K），深度思考 +$0.02',
  'Bria/fibo-2.0': '$0.0400/张图',
  'wan-2.7': '高级'
}

export const zhModelStrengthTokens: ToolsetsCopy['modelStrengthTokens'] = {
  audio: '音频',
  i2v: '图生视频',
  t2v: '文生视频',
  secondsRange: '{a}–{b} 秒',
  separator: '，'
}
