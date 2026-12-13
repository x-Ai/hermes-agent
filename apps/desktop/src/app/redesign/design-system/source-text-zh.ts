/** Simplified Chinese for the design system page's source prose (see `source-text.ts`), keyed by the
 *  exact English the code says. */
export const zhSourceText: Readonly<Record<string, string>> = {
  // Token files' leading comments.
  "Primitives: the only colour literals in the redesign (scripts/check_desktop_design_tokens.py flags a colour anywhere else). Theme-independent; the roles in color.css choose among them. An ink step is the skin's foreground (--ui-base) at an alpha, so it is right in both modes and every skin.":
    '原始值：全新界面中仅有的颜色字面量（颜色出现在其他任何位置都会被 scripts/check_desktop_design_tokens.py 标出），它们与主题无关，由 color.css 中的角色从中选取，墨色阶是皮肤前景色（--ui-base）加上一个透明度，因此在两种模式和每套皮肤下都正确',
  "Colour roles (LANGUAGE §1.2). Base = dark, `:not(.dark)` = light. A role reads primitives (raw.css) or the skin's seeds (--ui-base, --ui-bg-chrome, --ui-bg-elevated, --portal-skin-window); a skin never decides a role. Values are today's: where Figma's newest frames want another value, the \"Still to unify\" table in DESIGN.md says so, and the change is a one-line edit here.":
    '颜色角色（LANGUAGE §1.2），基础值 = 深色，`:not(.dark)` = 浅色，角色读取原始值（raw.css）或皮肤的种子色（--ui-base、--ui-bg-chrome、--ui-bg-elevated、--portal-skin-window），皮肤从不决定角色，这里是现行的值：Figma 最新画板想要别的值时，DESIGN.md 的「待统一」（Still to unify）表会写明，改动只需在这里改一行',
  "Type (LANGUAGE §2). Figma sets Rules Compressed and Aeonik Fono Pro (trial-licensed); the redesign ships the bundled SIL OFL stand-ins: Oswald for display, Mona Sans for everything else (licence texts: public/licenses/fonts/, copied into dist/). Sizes are rem, so the user's text-size preference scales them; each size belongs to one role.":
    '字体（LANGUAGE §2），Figma 使用 Rules Compressed 和 Aeonik Fono Pro（试用授权）；全新界面随附 SIL OFL 授权的替代字体：标题用 Oswald，其余都用 Mona Sans（授权文本见 public/licenses/fonts/，构建时复制到 dist/），字号以 rem 为单位，会随用户的文字大小偏好缩放；每个字号只属于一个角色',
  "Space and layout (LANGUAGE §3). Spacing itself is Tailwind's 4px scale (`gap-3` = 12px); these are the named geometry every page and the shell share. Root-scoped so route overlays and body-portalled dialogs, menus and popovers see the shell's geometry.":
    '间距与布局（LANGUAGE §3），间距本身用 Tailwind 的 4px 刻度（`gap-3` = 12px），这里是所有页面与外壳共用的具名几何尺寸，它们定义在根节点上，因此路由浮层以及挂载到 body 的对话框、菜单和弹出框也能读到外壳的几何尺寸',
  "Shape (LANGUAGE §4): the radius says what a thing is. Explicit px: the root's --radius-scalar would otherwise land Tailwind's rounded-* between Figma's steps. Elevation is flat: only floating things cast a shadow.":
    '形状（LANGUAGE §4）：圆角表明一个元素是什么，这里写明 px 值：否则根节点的 --radius-scalar 会让 Tailwind 的 rounded-* 落在 Figma 的两级之间，层次保持扁平：只有浮起的元素才投下阴影',
  'Motion (LANGUAGE §4): fast for hover returns and small state flips, base for disclosures, popovers and reveals, slow for drawers and decorative fades; one easing (a quick settle). Navigation, selection, panel folds and resizes never animate, hover enters instantly, and every transition stands down under prefers-reduced-motion.':
    '动效（LANGUAGE §4）：fast 用于悬停复原和细小的状态切换，base 用于展开收起、弹出框和显现，slow 用于抽屉和装饰性淡入淡出；只有一种缓动（快速落定），导航、选择、面板折叠和尺寸调整从不做动画，悬停即时进入，开启 prefers-reduced-motion 时所有过渡都会停用',
  "Layers (LANGUAGE §4), portal-local: stacking inside the stage and the composer. The app's overlay stack (styles.css --z-*) stays authoritative for menus, dialogs and toasts.":
    '层级（LANGUAGE §4），仅作用于全新界面内部：舞台区和输入框内的叠放顺序，菜单、对话框和通知仍以应用自身的浮层栈（styles.css --z-*）为准',
  "Bridge: the portal's roles under the names shared (classic) components already read. Components in components/ui and the chat stay single-sourced; under the gate these names resolve to portal roles.":
    '桥接：以共享（经典界面）组件已经在读的名称提供全新界面的角色，components/ui 和对话中的组件保持单一来源；启用全新界面时，这些名称会解析为全新界面的角色',
  'The chat sidebar (app/chat/sidebar/portal/**), matched to "Prod - Desktop" (Panel 16292:15497, 04 · Workspace/Agent; light 16292:25093). Where the sidebar draws a state differently from the pages (row hover, the open chat, captions, the count pill, keycaps, agent cards) it keeps its own named roles here instead of the page roles (DESIGN.md › The chat sidebar is a variant). Change these to change the sidebar alone.':
    '对话侧边栏（app/chat/sidebar/portal/**），对照 "Prod - Desktop"（Panel 16292:15497，04 · Workspace/Agent；浅色 16292:25093），侧边栏绘制某个状态的方式与页面不同时（行悬停、打开的对话、说明文字、计数胶囊、键帽、智能体卡片），会在这里保留自己的具名角色，而不用页面角色（DESIGN.md › The chat sidebar is a variant），只想改侧边栏时就改这些',
  "Tailwind utilities for the redesign's roles, under a `ds-` namespace (`text-ds-caption`, `rounded-ds-card`, `bg-ds-card`, `text-ds-text-3`). Imported by styles.css, the Tailwind entry, so the utilities compile with the rest; it holds no values of its own, only reads of the role tokens, which exist only under <html data-shell=\"portal\">. Use them in redesign-only markup; mixed markup keeps Tailwind's own scale on its classic branch. Tailwind's rounded-* and text-* are not remapped: classic primitives rendered inside the redesign depend on them.":
    '全新界面角色的 Tailwind 工具类，位于 `ds-` 命名空间（`text-ds-caption`、`rounded-ds-card`、`bg-ds-card`、`text-ds-text-3`），由 Tailwind 入口 styles.css 导入，因此与其余部分一同编译，它自身不含值，只读取角色令牌，而这些令牌只存在于 <html data-shell="portal"> 之下，请只在全新界面专用的标记中使用，混合标记的经典分支沿用 Tailwind 自己的刻度，Tailwind 的 rounded-* 和 text-* 不做重映射，因为在全新界面中渲染的经典基础组件依赖它们',

  // Each primitive's one-line use.
  'Every action. Pick a variant and a size; never restyle one with className.':
    '所有操作，选一个变体和尺寸，绝不用 className 重新定义样式',
  'Copy a value to the clipboard with its own copied / failed feedback.':
    '把一个值复制到剪贴板，并自带已复制 / 失败反馈',
  'A primary action with alternates behind a caret; picking one makes it the default.':
    '一个主操作，备选操作收在箭头后面；选中哪个，哪个就成为默认操作',
  'Start a generation and cancel it from the same place.': '在同一个位置开始生成，也在这里取消',
  'A compact "Label ▾" trigger for a menu that belongs to a title.': '紧凑的「标签 ▾」触发器，用于从属于标题的菜单',
  'One line of text; the control chrome every field shares (components/ui/control.ts).':
    '单行文本；所有字段共用的控件外观（components/ui/control.ts）',
  'An Input that rewrites what is typed as it is typed (names, slugs).': '边输入边改写输入内容的 Input（名称、slug）',
  'Several lines of text, with the Input chrome.': '多行文本，沿用 Input 的外观',
  'A label over a control, with an optional hint or error under it.': '控件上方的标签，下方可带提示或错误信息',
  'The fields a connector or channel asks for, from its own schema.': '连接器或频道按自身 schema 要求填写的字段',
  'One choice from a list too long for a segmented control.': '从对分段控件来说过长的列表中选择一项',
  'Two to four mutually exclusive choices that switch a view or a mode.': '两到四个互斥选项，用于切换视图或模式',
  'An independent yes / no in a list; CheckboxMark when the whole row is the toggle.':
    '列表中独立的是 / 否选项；整行都是开关时用 CheckboxMark',
  'A setting that takes effect at once.': '立即生效的设置',
  'A value on a continuous range (intensity, size).': '连续范围上的一个值（强度、大小）',
  'The one search box: filter a list or a page, Escape clears it.': '唯一的搜索框：筛选列表或页面，按 Escape 清空',
  'A pressable choice among several that can be on together.': '可点按的选项，多个可以同时开启',
  'Pick a colour for an agent or a project, or clear it.': '为智能体或项目选一种颜色，或清除颜色',
  'One accent colour as a round swatch, or the custom-colour well.': '以圆形色块表示的一种强调色，或自定义颜色取色框',
  'A short task that needs the whole attention: a title, a body and footer actions.':
    '需要全部注意力的简短任务：标题、正文和底部操作',
  'Ask before something that cannot be undone; destructive focuses the safe choice.':
    '在无法撤销的操作前先询问；破坏性操作会把焦点放在安全的选项上',
  'A panel from a window edge for a secondary task.': '从窗口边缘滑出的面板，用于次要任务',
  'Something small anchored to its trigger: a picker, a preview, a short form.':
    '锚定在触发器上的小内容：选择器、预览、简短表单',
  'Name an unlabelled control on hover or keyboard focus; never a native title.':
    '在悬停或键盘聚焦时为没有文字的控件命名；绝不使用原生 title',
  'Actions and options behind a trigger: labels, checks, shortcuts, separators.':
    '收在触发器后面的操作和选项：标签、勾选、快捷键、分隔线',
  "A row's ⋯ menu and its right-click menu from one item list, so they never drift.":
    '用同一份菜单项生成行的 ⋯ 菜单和右键菜单，两者永远一致',
  'A short status or count beside a label.': '标签旁简短的状态或计数',
  'The one uppercase status pill; its tone carries the meaning and every pair is AA in both modes.':
    '唯一的大写状态胶囊；色调表达含义，每一对颜色在两种模式下都达到 AA 对比度',
  'A notice inside a page about the page itself.': '页面内关于页面本身的通知',
  'A list or page with nothing in it yet, and the one action that starts it.':
    '还没有内容的列表或页面，以及开始使用它的那一个操作',
  'Something failed: say what, and offer the way forward. ErrorBanner for a line inside content.':
    '出错了：说明哪里出错，并给出下一步，内容中的单行错误用 ErrorBanner',
  'A placeholder shaped like the content that replaces it.': '形状与稍后替换它的内容一致的占位',
  'How far a known amount of work has got, or that it is underway.': '已知工作量完成了多少，或表明工作正在进行',
  'A page or panel waiting on something long; each curve is a named type.':
    '等待耗时操作的页面或面板；每条曲线都是一种具名类型',
  'Work in progress inside a line of text, matching the terminal spinner.':
    '一行文字中的进行中状态，与终端的加载动画一致',
  'A live status dot that pulses with a rest between plays, so an idle window can sleep.':
    '实时状态点，每次脉动之间有停顿，让空闲窗口可以休眠',
  'Portal live-activity mark shared by the chat sidebar and the transcript wait row.':
    'Portal 实时活动标记，对话侧边栏和对话记录中的等待行共用',
  "A button's label through idle, working and done.": '按钮文字在空闲、进行中和完成之间的变化',
  "Every routed page's H1, description, actions and tab bar, at one place on all of them.":
    '每个路由页面的 H1、描述、操作和标签栏，在所有页面上都在同一位置',
  'Grouped rows on one card under a section heading; a link row opens, an add row starts.':
    '分区标题下一张卡片中的分组行；链接行用于打开，添加行用于新建',
  'Switch between views of the same thing inside a panel.': '在面板内切换同一事物的不同视图',
  'A quiet text tab in a header row, with an optional count.': '标题行中低调的文字标签页，可带计数',
  'Text tabs on a wide header that fold into one dropdown when they no longer fit.':
    '宽标题上的文字标签页，放不下时折叠为一个下拉菜单',
  'Move through pages of a long table.': '在长表格的各页之间翻页',
  'One hairline between groups that space alone cannot separate.': '一条细线，分隔仅靠间距无法分开的分组',
  'A bounded region with the app scrollbar.': '带应用滚动条的限定区域',
  'A short scroller whose edges fade only while content is clipped behind them.':
    '较短的滚动区，只有内容被裁切在边缘之后时边缘才会淡出',
  'Selectable, wrapping monospace output (logs, a command result).': '可选择、自动换行的等宽输出（日志、命令结果）',
  'A sideways row of cards that snaps as it scrolls.': '横向排列的一行卡片，滚动时自动吸附',
  'Cards of uneven height in balanced columns, in source order.': '高度不一的卡片按源顺序排进均衡的列中',
  'A key or a shortcut, as a keycap; KbdCombo spells a keybind from its combo string.':
    '以键帽显示的按键或快捷键；KbdCombo 根据组合字符串拼出快捷键',
  'A filesystem path on one line: home-relative, the middle elided, the full path in a tip.':
    '单行显示的文件系统路径：相对主目录，中间省略，完整路径显示在提示中',
  'Mark where a search query matched inside a result.': '在结果中标出搜索词匹配的位置',
  'One line that fades out at its end instead of an ellipsis, only while it overflows.':
    '单行文字溢出时在末尾淡出，而不是显示省略号',
  'Text that resolves from scrambled glyphs, for a value that just arrived.':
    '从乱码字形逐渐解出的文字，用于刚到达的值',
  "A change's added and removed line counts.": '一次改动新增和删除的行数',
  "The redesign's icon set; every name in lib/pixel-icon-registry.ts.":
    '全新界面的图标集；lib/pixel-icon-registry.ts 中的每一个名称',
  'An icon by its codicon name; in the redesign it draws the pixel icon mapped to that name.':
    '按 codicon 名称显示的图标；在全新界面中绘制映射到该名称的像素图标',
  'The caret of a section that opens and closes.': '可展开收起的分区所用的箭头',
  'A file by its name or language.': '按文件名或语言显示的文件图标',
  'The glyph of a tool call in the transcript.': '对话记录中工具调用的图标',
  "An agent's circular cyanotype artwork orb tinted with one of Figma's 8 theme color masks (normal or inverted).":
    '智能体的圆形蓝晒艺术图像，用 Figma 的 8 种主题颜色蒙版之一着色（正常或反相）',
  "A profile's initial on a tint of its colour; the default profile is home.":
    '配置档案的首字母叠在其颜色的浅色底上；默认配置档案显示为主页图标',
  'A small square mark for a person, a provider or a service, with a monogram when it has no logo.':
    '代表个人、提供方或服务的小方形标记，没有标志时显示首字母',

  // Why a components/ui file is not shown.
  'Stacks, swipes and promotes a live queue of pending approvals; it needs that queue.':
    '堆叠、滑动并逐个提升待审批的实时队列；它需要那个队列',
  'The list behind ⌘K and the searchable pickers. It scrolls its selected row into view as it mounts, which would move this page; press ⌘K to see it.':
    '⌘K 和可搜索选择器背后的列表，它挂载时会把选中的行滚动到可见区域，这会让本页跟着移动；按 ⌘K 查看',
  'Renders a live connector record (status, accounts, actions); see Capabilities › Connectors.':
    '渲染一条实时连接器记录（状态、账户、操作）；请到 能力 › 连接器 查看',
  "Loads a service's icon from its website; this page makes no network requests.":
    '从服务的网站加载其图标；本页不发出任何网络请求',
  'Internal: tells popovers which container an open dialog portals into.':
    '内部用途：告诉弹出框打开的对话框挂载在哪个容器中',
  'Class names for the file-drop sheet, painted only while a file is dragged over a drop target.':
    '文件拖放面板的类名，只在文件被拖到放置目标上方时绘制',
  "Opens from the composer's attach button with its own gesture; see it there.":
    '从输入框的附件按钮以专属手势打开；请在那里查看',
  "Loads a site's favicon over the network; this page makes no network requests.":
    '通过网络加载网站的 favicon；本页不发出任何网络请求',
  'Hooks that tell keyboard focus from pointer focus; no UI of its own.': '区分键盘焦点与指针焦点的 Hook；自身没有界面',
  "The pane tree's tab chrome; selection, drag and close need a live zone.":
    '窗格树的标签页外观；选择、拖动和关闭都需要实时区域',
  'Hook: arrow-key movement across pane tabs; no UI of its own.': 'Hook：用方向键在窗格标签页之间移动；自身没有界面',
  'Hosts a previewed document in a sandboxed frame; it needs a real document.':
    '在沙盒框架中承载预览的文档；它需要真实的文档',
  'An unstyled full-row click target: its look is the row that uses it (PageSidebarRow, SettingsLinkRow).':
    '无样式的整行点击目标：外观由使用它的行决定（PageSidebarRow、SettingsLinkRow）',
  'Hosts untrusted content in a sandboxed iframe; it needs content to host.':
    '在沙盒 iframe 中承载不受信任的内容；它需要可承载的内容',
  'The setup dialog for a connector or channel, driven by its live schema and save path; its fields are SetupFieldList.':
    '连接器或频道的设置对话框，由其实时 schema 和保存路径驱动；字段由 SetupFieldList 提供',
  "The classic shell's sidebar frame; it needs the shell's provider and layout.":
    '经典界面的侧边栏框架；它需要外壳的 provider 和布局',
  'The placement table Tip reads; no UI of its own.': 'Tip 读取的位置表；自身没有界面',
  'The hook behind Zoomable; no UI of its own.': 'Zoomable 背后的 Hook；自身没有界面',
  'Zoom and pan over live media (an image, a diagram) in a preview pane.':
    '在预览窗格中缩放和平移实时媒体（图片、图表）'
}
