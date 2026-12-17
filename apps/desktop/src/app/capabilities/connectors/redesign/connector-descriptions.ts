import type { BundledLocale } from '@/i18n/types'

import { bundledLocaleOf } from './connections-copy'

/**
 * The hosted connector catalog's row descriptions, in the user's language.
 *
 * The portal serves these lines in English only (`/api/v1/connectors/catalog`), so they are keyed
 * by their exact English text: a reworded or new line falls back to the portal's English until it
 * is added here. Apps without their own line come as `Use <App> through Hermes`, a template.
 */
export const CATALOG_DESCRIPTIONS = [
  'Create, read, and edit presentations',
  'Create, send, and track documents',
  'Find contacts and manage outreach',
  'Find, create, and edit designs',
  'Find, read, and manage files and folders',
  'Find, read, and organise files',
  'Investigate issues, events, and releases',
  'Investigate metrics, logs, incidents, and dashboards',
  'Investigate monitors, incidents, and logs',
  'Look up people and company records',
  'Manage people, campaigns, and broadcasts',
  'Manage Postgres projects and branches, and run SQL',
  'Manage products, orders, and customers',
  'Manage projects and deployments, and read logs',
  'Manage projects, databases, and functions',
  'Manage projects, services, and deployments',
  'Manage SQLite databases and groups',
  'Manage zones, DNS, Workers, and storage',
  'Post and moderate in a server as a bot',
  'Query ClickHouse Cloud data',
  'Query product analytics and feature flags',
  'Read and answer customer support threads',
  'Read and edit bases, tables, and records',
  'Read and edit spreadsheets',
  'Read and manage candidates, jobs, and interviews',
  'Read and manage customers, products, and payments',
  'Read and manage tasks and projects',
  'Read and manage to-do lists',
  'Read and post messages, and search channels',
  'Read bookings and manage scheduling links',
  'Read conversations, contacts, and help articles',
  'Read your schedule and create or change events',
  'Read, search, draft, and send email',
  'Read, write, and edit documents',
  'Research keywords, domains, and competitors',
  'Run questions and read dashboards',
  'Search and read product documentation',
  'Search meeting notes and transcripts',
  'Search, create, and update issues',
  'Search, create, and update issues and projects',
  'Search, read, and edit pages and databases',
  'Search, read, and write wiki pages',
  'Send and manage transactional email',
  'Send email and manage lists and templates'
] as const

export type CatalogDescription = (typeof CATALOG_DESCRIPTIONS)[number]

interface LocaleDescriptions {
  text: Readonly<Record<CatalogDescription, string>>
  throughHermes: (app: string) => string
}

const THROUGH_HERMES = /^Use (.+) through Hermes$/

const zh: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': '创建、读取和编辑演示文稿',
    'Create, send, and track documents': '创建、发送和跟踪文档',
    'Find contacts and manage outreach': '查找联系人，管理外联',
    'Find, create, and edit designs': '查找、创建和编辑设计',
    'Find, read, and manage files and folders': '查找、读取和管理文件与文件夹',
    'Find, read, and organise files': '查找、读取和整理文件',
    'Investigate issues, events, and releases': '排查问题、事件和版本',
    'Investigate metrics, logs, incidents, and dashboards': '排查指标、日志、故障和仪表板',
    'Investigate monitors, incidents, and logs': '排查监控、故障和日志',
    'Look up people and company records': '查询人员和公司资料',
    'Manage people, campaigns, and broadcasts': '管理用户、营销活动和群发',
    'Manage Postgres projects and branches, and run SQL': '管理 Postgres 项目和分支，运行 SQL',
    'Manage products, orders, and customers': '管理商品、订单和客户',
    'Manage projects and deployments, and read logs': '管理项目和部署，查看日志',
    'Manage projects, databases, and functions': '管理项目、数据库和函数',
    'Manage projects, services, and deployments': '管理项目、服务和部署',
    'Manage SQLite databases and groups': '管理 SQLite 数据库和数据库组',
    'Manage zones, DNS, Workers, and storage': '管理域名区域、DNS、Workers 和存储',
    'Post and moderate in a server as a bot': '以机器人身份在服务器中发帖和管理',
    'Query ClickHouse Cloud data': '查询 ClickHouse Cloud 数据',
    'Query product analytics and feature flags': '查询产品分析和功能开关',
    'Read and answer customer support threads': '读取和回复客户支持会话',
    'Read and edit bases, tables, and records': '读取和编辑 Base、数据表和记录',
    'Read and edit spreadsheets': '读取和编辑电子表格',
    'Read and manage candidates, jobs, and interviews': '查看和管理候选人、职位和面试',
    'Read and manage customers, products, and payments': '查看和管理客户、商品和付款',
    'Read and manage tasks and projects': '查看和管理任务与项目',
    'Read and manage to-do lists': '查看和管理待办清单',
    'Read and post messages, and search channels': '读取和发送消息，搜索频道',
    'Read bookings and manage scheduling links': '查看预约，管理预约链接',
    'Read conversations, contacts, and help articles': '读取对话、联系人和帮助文章',
    'Read your schedule and create or change events': '查看日程，创建或修改活动',
    'Read, search, draft, and send email': '读取、搜索、起草和发送邮件',
    'Read, write, and edit documents': '读取、撰写和编辑文档',
    'Research keywords, domains, and competitors': '研究关键词、域名和竞争对手',
    'Run questions and read dashboards': '运行查询，查看仪表板',
    'Search and read product documentation': '搜索和阅读产品文档',
    'Search meeting notes and transcripts': '搜索会议纪要和转录文本',
    'Search, create, and update issues': '搜索、创建和更新议题',
    'Search, create, and update issues and projects': '搜索、创建和更新议题与项目',
    'Search, read, and edit pages and databases': '搜索、读取和编辑页面与数据库',
    'Search, read, and write wiki pages': '搜索、读取和撰写 Wiki 页面',
    'Send and manage transactional email': '发送和管理事务邮件',
    'Send email and manage lists and templates': '发送邮件，管理列表和模板'
  },
  throughHermes: app => `通过 Hermes 使用 ${app}`
}

const zhHant: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': '建立、讀取及編輯簡報',
    'Create, send, and track documents': '建立、傳送及追蹤文件',
    'Find contacts and manage outreach': '尋找聯絡人，管理對外聯繫',
    'Find, create, and edit designs': '尋找、建立及編輯設計',
    'Find, read, and manage files and folders': '尋找、讀取及管理檔案與資料夾',
    'Find, read, and organise files': '尋找、讀取及整理檔案',
    'Investigate issues, events, and releases': '調查問題、事件及版本',
    'Investigate metrics, logs, incidents, and dashboards': '調查指標、記錄檔、事故及儀表板',
    'Investigate monitors, incidents, and logs': '調查監控、事故及記錄檔',
    'Look up people and company records': '查詢人員及公司資料',
    'Manage people, campaigns, and broadcasts': '管理聯絡人、行銷活動及廣播',
    'Manage Postgres projects and branches, and run SQL': '管理 Postgres 專案及分支，執行 SQL',
    'Manage products, orders, and customers': '管理商品、訂單及客戶',
    'Manage projects and deployments, and read logs': '管理專案及部署，查看記錄檔',
    'Manage projects, databases, and functions': '管理專案、資料庫及函式',
    'Manage projects, services, and deployments': '管理專案、服務及部署',
    'Manage SQLite databases and groups': '管理 SQLite 資料庫及群組',
    'Manage zones, DNS, Workers, and storage': '管理區域、DNS、Workers 及儲存空間',
    'Post and moderate in a server as a bot': '以機器人身分在伺服器中發文及管理',
    'Query ClickHouse Cloud data': '查詢 ClickHouse Cloud 資料',
    'Query product analytics and feature flags': '查詢產品分析及功能旗標',
    'Read and answer customer support threads': '讀取及回覆客戶支援對話',
    'Read and edit bases, tables, and records': '讀取及編輯 Base、資料表及記錄',
    'Read and edit spreadsheets': '讀取及編輯試算表',
    'Read and manage candidates, jobs, and interviews': '查看及管理應徵者、職缺及面試',
    'Read and manage customers, products, and payments': '查看及管理客戶、商品及付款',
    'Read and manage tasks and projects': '查看及管理任務與專案',
    'Read and manage to-do lists': '查看及管理待辦清單',
    'Read and post messages, and search channels': '讀取及發送訊息，搜尋頻道',
    'Read bookings and manage scheduling links': '查看預約，管理排程連結',
    'Read conversations, contacts, and help articles': '讀取對話、聯絡人及說明文章',
    'Read your schedule and create or change events': '查看行程，建立或變更活動',
    'Read, search, draft, and send email': '讀取、搜尋、撰寫草稿及傳送電子郵件',
    'Read, write, and edit documents': '讀取、撰寫及編輯文件',
    'Research keywords, domains, and competitors': '研究關鍵字、網域及競爭對手',
    'Run questions and read dashboards': '執行查詢，查看儀表板',
    'Search and read product documentation': '搜尋及閱讀產品文件',
    'Search meeting notes and transcripts': '搜尋會議筆記及逐字稿',
    'Search, create, and update issues': '搜尋、建立及更新議題',
    'Search, create, and update issues and projects': '搜尋、建立及更新議題與專案',
    'Search, read, and edit pages and databases': '搜尋、讀取及編輯頁面與資料庫',
    'Search, read, and write wiki pages': '搜尋、讀取及撰寫 Wiki 頁面',
    'Send and manage transactional email': '傳送及管理交易郵件',
    'Send email and manage lists and templates': '傳送電子郵件，管理名單及範本'
  },
  throughHermes: app => `透過 Hermes 使用 ${app}`
}

const ja: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'プレゼンテーションの作成、閲覧、編集',
    'Create, send, and track documents': 'ドキュメントの作成、送信、追跡',
    'Find contacts and manage outreach': '連絡先の検索とアウトリーチの管理',
    'Find, create, and edit designs': 'デザインの検索、作成、編集',
    'Find, read, and manage files and folders': 'ファイルとフォルダの検索、閲覧、管理',
    'Find, read, and organise files': 'ファイルの検索、閲覧、整理',
    'Investigate issues, events, and releases': 'Issue、イベント、リリースの調査',
    'Investigate metrics, logs, incidents, and dashboards': 'メトリクス、ログ、インシデント、ダッシュボードの調査',
    'Investigate monitors, incidents, and logs': 'モニター、インシデント、ログの調査',
    'Look up people and company records': '人物と企業の情報の検索',
    'Manage people, campaigns, and broadcasts': 'ユーザー、キャンペーン、一斉配信の管理',
    'Manage Postgres projects and branches, and run SQL': 'Postgres のプロジェクトとブランチの管理、SQL の実行',
    'Manage products, orders, and customers': '商品、注文、顧客の管理',
    'Manage projects and deployments, and read logs': 'プロジェクトとデプロイの管理、ログの閲覧',
    'Manage projects, databases, and functions': 'プロジェクト、データベース、関数の管理',
    'Manage projects, services, and deployments': 'プロジェクト、サービス、デプロイの管理',
    'Manage SQLite databases and groups': 'SQLite データベースとグループの管理',
    'Manage zones, DNS, Workers, and storage': 'ゾーン、DNS、Workers、ストレージの管理',
    'Post and moderate in a server as a bot': 'Bot としてサーバーに投稿・モデレート',
    'Query ClickHouse Cloud data': 'ClickHouse Cloud のデータのクエリ',
    'Query product analytics and feature flags': 'プロダクト分析と機能フラグのクエリ',
    'Read and answer customer support threads': 'カスタマーサポートのスレッドの閲覧と返信',
    'Read and edit bases, tables, and records': 'ベース、テーブル、レコードの閲覧と編集',
    'Read and edit spreadsheets': 'スプレッドシートの閲覧と編集',
    'Read and manage candidates, jobs, and interviews': '候補者、求人、面接の確認と管理',
    'Read and manage customers, products, and payments': '顧客、商品、支払いの確認と管理',
    'Read and manage tasks and projects': 'タスクとプロジェクトの確認と管理',
    'Read and manage to-do lists': 'ToDo リストの確認と管理',
    'Read and post messages, and search channels': 'メッセージの閲覧と投稿、チャンネルの検索',
    'Read bookings and manage scheduling links': '予約の確認と日程調整リンクの管理',
    'Read conversations, contacts, and help articles': '会話、連絡先、ヘルプ記事の閲覧',
    'Read your schedule and create or change events': '予定の確認と予定の作成・変更',
    'Read, search, draft, and send email': 'メールの閲覧、検索、下書き、送信',
    'Read, write, and edit documents': 'ドキュメントの閲覧、作成、編集',
    'Research keywords, domains, and competitors': 'キーワード、ドメイン、競合の調査',
    'Run questions and read dashboards': '質問の実行とダッシュボードの閲覧',
    'Search and read product documentation': '製品ドキュメントの検索と閲覧',
    'Search meeting notes and transcripts': '会議メモと文字起こしの検索',
    'Search, create, and update issues': '課題の検索、作成、更新',
    'Search, create, and update issues and projects': 'Issue とプロジェクトの検索、作成、更新',
    'Search, read, and edit pages and databases': 'ページとデータベースの検索、閲覧、編集',
    'Search, read, and write wiki pages': 'Wiki ページの検索、閲覧、作成',
    'Send and manage transactional email': 'トランザクションメールの送信と管理',
    'Send email and manage lists and templates': 'メールの送信、リストとテンプレートの管理'
  },
  throughHermes: app => `Hermes 経由で ${app} を使用`
}

const ru: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'Создание, просмотр и редактирование презентаций',
    'Create, send, and track documents': 'Создание, отправка и отслеживание документов',
    'Find contacts and manage outreach': 'Поиск контактов и управление аутричем',
    'Find, create, and edit designs': 'Поиск, создание и редактирование дизайнов',
    'Find, read, and manage files and folders': 'Поиск, чтение и управление файлами и папками',
    'Find, read, and organise files': 'Поиск, чтение и упорядочивание файлов',
    'Investigate issues, events, and releases': 'Разбор ошибок, событий и релизов',
    'Investigate metrics, logs, incidents, and dashboards': 'Разбор метрик, логов, инцидентов и дашбордов',
    'Investigate monitors, incidents, and logs': 'Разбор мониторов, инцидентов и логов',
    'Look up people and company records': 'Поиск данных о людях и компаниях',
    'Manage people, campaigns, and broadcasts': 'Управление людьми, кампаниями и рассылками',
    'Manage Postgres projects and branches, and run SQL': 'Управление проектами и ветками Postgres, выполнение SQL',
    'Manage products, orders, and customers': 'Управление товарами, заказами и клиентами',
    'Manage projects and deployments, and read logs': 'Управление проектами и развёртываниями, чтение логов',
    'Manage projects, databases, and functions': 'Управление проектами, базами данных и функциями',
    'Manage projects, services, and deployments': 'Управление проектами, сервисами и развёртываниями',
    'Manage SQLite databases and groups': 'Управление базами данных SQLite и группами',
    'Manage zones, DNS, Workers, and storage': 'Управление зонами, DNS, Workers и хранилищем',
    'Post and moderate in a server as a bot': 'Публикация и модерация на сервере от имени бота',
    'Query ClickHouse Cloud data': 'Запросы к данным ClickHouse Cloud',
    'Query product analytics and feature flags': 'Запросы к продуктовой аналитике и флагам функций',
    'Read and answer customer support threads': 'Чтение обращений в поддержку и ответы на них',
    'Read and edit bases, tables, and records': 'Чтение и редактирование баз, таблиц и записей',
    'Read and edit spreadsheets': 'Чтение и редактирование таблиц',
    'Read and manage candidates, jobs, and interviews':
      'Просмотр кандидатов, вакансий и собеседований и управление ими',
    'Read and manage customers, products, and payments': 'Просмотр клиентов, товаров и платежей и управление ими',
    'Read and manage tasks and projects': 'Просмотр задач и проектов и управление ими',
    'Read and manage to-do lists': 'Просмотр списков дел и управление ими',
    'Read and post messages, and search channels': 'Чтение и отправка сообщений, поиск по каналам',
    'Read bookings and manage scheduling links': 'Просмотр бронирований и управление ссылками для записи',
    'Read conversations, contacts, and help articles': 'Чтение диалогов, контактов и справочных статей',
    'Read your schedule and create or change events': 'Просмотр расписания, создание и изменение событий',
    'Read, search, draft, and send email': 'Чтение, поиск, черновики и отправка писем',
    'Read, write, and edit documents': 'Чтение, написание и редактирование документов',
    'Research keywords, domains, and competitors': 'Исследование ключевых слов, доменов и конкурентов',
    'Run questions and read dashboards': 'Выполнение запросов и просмотр дашбордов',
    'Search and read product documentation': 'Поиск и чтение документации продукта',
    'Search meeting notes and transcripts': 'Поиск по заметкам и расшифровкам встреч',
    'Search, create, and update issues': 'Поиск, создание и обновление задач',
    'Search, create, and update issues and projects': 'Поиск, создание и обновление задач и проектов',
    'Search, read, and edit pages and databases': 'Поиск, чтение и редактирование страниц и баз данных',
    'Search, read, and write wiki pages': 'Поиск, чтение и написание вики-страниц',
    'Send and manage transactional email': 'Отправка транзакционных писем и управление ими',
    'Send email and manage lists and templates': 'Отправка писем, управление списками и шаблонами'
  },
  throughHermes: app => `Работа с ${app} через Hermes`
}

const ar: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'إنشاء العروض التقديمية وقراءتها وتحريرها',
    'Create, send, and track documents': 'إنشاء المستندات وإرسالها وتتبعها',
    'Find contacts and manage outreach': 'العثور على جهات الاتصال وإدارة التواصل',
    'Find, create, and edit designs': 'العثور على التصاميم وإنشاؤها وتحريرها',
    'Find, read, and manage files and folders': 'العثور على الملفات والمجلدات وقراءتها وإدارتها',
    'Find, read, and organise files': 'العثور على الملفات وقراءتها وتنظيمها',
    'Investigate issues, events, and releases': 'التحقيق في المشكلات والأحداث والإصدارات',
    'Investigate metrics, logs, incidents, and dashboards': 'التحقيق في المقاييس والسجلات والحوادث ولوحات المعلومات',
    'Investigate monitors, incidents, and logs': 'التحقيق في المراقبات والحوادث والسجلات',
    'Look up people and company records': 'البحث في سجلات الأشخاص والشركات',
    'Manage people, campaigns, and broadcasts': 'إدارة الأشخاص والحملات والبث',
    'Manage Postgres projects and branches, and run SQL': 'إدارة مشاريع Postgres وفروعها وتشغيل SQL',
    'Manage products, orders, and customers': 'إدارة المنتجات والطلبات والعملاء',
    'Manage projects and deployments, and read logs': 'إدارة المشاريع وعمليات النشر وقراءة السجلات',
    'Manage projects, databases, and functions': 'إدارة المشاريع وقواعد البيانات والدوال',
    'Manage projects, services, and deployments': 'إدارة المشاريع والخدمات وعمليات النشر',
    'Manage SQLite databases and groups': 'إدارة قواعد بيانات SQLite ومجموعاتها',
    'Manage zones, DNS, Workers, and storage': 'إدارة المناطق وDNS وWorkers والتخزين',
    'Post and moderate in a server as a bot': 'النشر والإشراف في خادم بصفة بوت',
    'Query ClickHouse Cloud data': 'الاستعلام عن بيانات ClickHouse Cloud',
    'Query product analytics and feature flags': 'الاستعلام عن تحليلات المنتج وعلامات الميزات',
    'Read and answer customer support threads': 'قراءة محادثات دعم العملاء والرد عليها',
    'Read and edit bases, tables, and records': 'قراءة القواعد والجداول والسجلات وتحريرها',
    'Read and edit spreadsheets': 'قراءة جداول البيانات وتحريرها',
    'Read and manage candidates, jobs, and interviews': 'الاطلاع على المرشحين والوظائف والمقابلات وإدارتها',
    'Read and manage customers, products, and payments': 'الاطلاع على العملاء والمنتجات والمدفوعات وإدارتها',
    'Read and manage tasks and projects': 'الاطلاع على المهام والمشاريع وإدارتها',
    'Read and manage to-do lists': 'الاطلاع على قوائم المهام وإدارتها',
    'Read and post messages, and search channels': 'قراءة الرسائل ونشرها والبحث في القنوات',
    'Read bookings and manage scheduling links': 'الاطلاع على الحجوزات وإدارة روابط الجدولة',
    'Read conversations, contacts, and help articles': 'قراءة المحادثات وجهات الاتصال ومقالات المساعدة',
    'Read your schedule and create or change events': 'الاطلاع على جدولك وإنشاء الأحداث أو تغييرها',
    'Read, search, draft, and send email': 'قراءة البريد الإلكتروني والبحث فيه وكتابة المسودات وإرسالها',
    'Read, write, and edit documents': 'قراءة المستندات وكتابتها وتحريرها',
    'Research keywords, domains, and competitors': 'البحث في الكلمات المفتاحية والنطاقات والمنافسين',
    'Run questions and read dashboards': 'تشغيل الاستعلامات وقراءة لوحات المعلومات',
    'Search and read product documentation': 'البحث في وثائق المنتج وقراءتها',
    'Search meeting notes and transcripts': 'البحث في ملاحظات الاجتماعات ونصوصها المكتوبة',
    'Search, create, and update issues': 'البحث عن المشكلات وإنشاؤها وتحديثها',
    'Search, create, and update issues and projects': 'البحث عن المشكلات والمشاريع وإنشاؤها وتحديثها',
    'Search, read, and edit pages and databases': 'البحث في الصفحات وقواعد البيانات وقراءتها وتحريرها',
    'Search, read, and write wiki pages': 'البحث في صفحات الويكي وقراءتها وكتابتها',
    'Send and manage transactional email': 'إرسال رسائل البريد الإلكتروني المعاملاتية وإدارتها',
    'Send email and manage lists and templates': 'إرسال البريد الإلكتروني وإدارة القوائم والقوالب'
  },
  throughHermes: app => `استخدام ${app} عبر Hermes`
}

const fr: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'Créer, lire et modifier des présentations',
    'Create, send, and track documents': 'Créer, envoyer et suivre des documents',
    'Find contacts and manage outreach': 'Trouver des contacts et gérer la prospection',
    'Find, create, and edit designs': 'Trouver, créer et modifier des designs',
    'Find, read, and manage files and folders': 'Trouver, lire et gérer des fichiers et des dossiers',
    'Find, read, and organise files': 'Trouver, lire et organiser des fichiers',
    'Investigate issues, events, and releases': 'Analyser les problèmes, les événements et les versions',
    'Investigate metrics, logs, incidents, and dashboards':
      'Analyser les métriques, les journaux, les incidents et les tableaux de bord',
    'Investigate monitors, incidents, and logs': 'Analyser les moniteurs, les incidents et les journaux',
    'Look up people and company records': "Rechercher des fiches de personnes et d'entreprises",
    'Manage people, campaigns, and broadcasts': 'Gérer les contacts, les campagnes et les diffusions',
    'Manage Postgres projects and branches, and run SQL': 'Gérer les projets et branches Postgres, et exécuter du SQL',
    'Manage products, orders, and customers': 'Gérer les produits, les commandes et les clients',
    'Manage projects and deployments, and read logs': 'Gérer les projets et les déploiements, et lire les journaux',
    'Manage projects, databases, and functions': 'Gérer les projets, les bases de données et les fonctions',
    'Manage projects, services, and deployments': 'Gérer les projets, les services et les déploiements',
    'Manage SQLite databases and groups': 'Gérer les bases de données SQLite et les groupes',
    'Manage zones, DNS, Workers, and storage': 'Gérer les zones, le DNS, les Workers et le stockage',
    'Post and moderate in a server as a bot': 'Publier et modérer sur un serveur en tant que bot',
    'Query ClickHouse Cloud data': 'Interroger les données ClickHouse Cloud',
    'Query product analytics and feature flags': "Interroger l'analytique produit et les feature flags",
    'Read and answer customer support threads': 'Lire les fils du support client et y répondre',
    'Read and edit bases, tables, and records': 'Lire et modifier des bases, des tables et des enregistrements',
    'Read and edit spreadsheets': 'Lire et modifier des feuilles de calcul',
    'Read and manage candidates, jobs, and interviews':
      'Consulter et gérer les candidats, les postes et les entretiens',
    'Read and manage customers, products, and payments':
      'Consulter et gérer les clients, les produits et les paiements',
    'Read and manage tasks and projects': 'Consulter et gérer des tâches et des projets',
    'Read and manage to-do lists': 'Consulter et gérer des listes de tâches',
    'Read and post messages, and search channels': 'Lire et publier des messages, et rechercher dans les canaux',
    'Read bookings and manage scheduling links': 'Consulter les réservations et gérer les liens de planification',
    'Read conversations, contacts, and help articles': "Lire les conversations, les contacts et les articles d'aide",
    'Read your schedule and create or change events': 'Consulter votre agenda, créer ou modifier des événements',
    'Read, search, draft, and send email': 'Lire, rechercher, rédiger et envoyer des e-mails',
    'Read, write, and edit documents': 'Lire, rédiger et modifier des documents',
    'Research keywords, domains, and competitors': 'Étudier les mots-clés, les domaines et les concurrents',
    'Run questions and read dashboards': 'Exécuter des questions et lire des tableaux de bord',
    'Search and read product documentation': 'Rechercher et lire la documentation produit',
    'Search meeting notes and transcripts': 'Rechercher dans les notes et transcriptions de réunion',
    'Search, create, and update issues': 'Rechercher, créer et mettre à jour des tickets',
    'Search, create, and update issues and projects': 'Rechercher, créer et mettre à jour des tickets et des projets',
    'Search, read, and edit pages and databases': 'Rechercher, lire et modifier des pages et des bases de données',
    'Search, read, and write wiki pages': 'Rechercher, lire et rédiger des pages wiki',
    'Send and manage transactional email': 'Envoyer et gérer des e-mails transactionnels',
    'Send email and manage lists and templates': 'Envoyer des e-mails et gérer les listes et les modèles'
  },
  throughHermes: app => `Utiliser ${app} via Hermes`
}

const de: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'Präsentationen erstellen, lesen und bearbeiten',
    'Create, send, and track documents': 'Dokumente erstellen, senden und nachverfolgen',
    'Find contacts and manage outreach': 'Kontakte finden und Outreach verwalten',
    'Find, create, and edit designs': 'Designs finden, erstellen und bearbeiten',
    'Find, read, and manage files and folders': 'Dateien und Ordner finden, lesen und verwalten',
    'Find, read, and organise files': 'Dateien finden, lesen und organisieren',
    'Investigate issues, events, and releases': 'Issues, Events und Releases untersuchen',
    'Investigate metrics, logs, incidents, and dashboards': 'Metriken, Logs, Incidents und Dashboards untersuchen',
    'Investigate monitors, incidents, and logs': 'Monitore, Incidents und Logs untersuchen',
    'Look up people and company records': 'Personen- und Unternehmensdaten nachschlagen',
    'Manage people, campaigns, and broadcasts': 'Personen, Kampagnen und Broadcasts verwalten',
    'Manage Postgres projects and branches, and run SQL': 'Postgres-Projekte und -Branches verwalten und SQL ausführen',
    'Manage products, orders, and customers': 'Produkte, Bestellungen und Kunden verwalten',
    'Manage projects and deployments, and read logs': 'Projekte und Deployments verwalten und Logs lesen',
    'Manage projects, databases, and functions': 'Projekte, Datenbanken und Funktionen verwalten',
    'Manage projects, services, and deployments': 'Projekte, Dienste und Deployments verwalten',
    'Manage SQLite databases and groups': 'SQLite-Datenbanken und -Gruppen verwalten',
    'Manage zones, DNS, Workers, and storage': 'Zonen, DNS, Workers und Speicher verwalten',
    'Post and moderate in a server as a bot': 'Als Bot auf einem Server posten und moderieren',
    'Query ClickHouse Cloud data': 'ClickHouse-Cloud-Daten abfragen',
    'Query product analytics and feature flags': 'Produktanalysen und Feature-Flags abfragen',
    'Read and answer customer support threads': 'Kundensupport-Threads lesen und beantworten',
    'Read and edit bases, tables, and records': 'Bases, Tabellen und Datensätze lesen und bearbeiten',
    'Read and edit spreadsheets': 'Tabellenkalkulationen lesen und bearbeiten',
    'Read and manage candidates, jobs, and interviews': 'Kandidaten, Stellen und Interviews ansehen und verwalten',
    'Read and manage customers, products, and payments': 'Kunden, Produkte und Zahlungen ansehen und verwalten',
    'Read and manage tasks and projects': 'Aufgaben und Projekte ansehen und verwalten',
    'Read and manage to-do lists': 'To-do-Listen ansehen und verwalten',
    'Read and post messages, and search channels': 'Nachrichten lesen und posten und Kanäle durchsuchen',
    'Read bookings and manage scheduling links': 'Buchungen ansehen und Terminlinks verwalten',
    'Read conversations, contacts, and help articles': 'Unterhaltungen, Kontakte und Hilfeartikel lesen',
    'Read your schedule and create or change events': 'Ihren Kalender ansehen und Termine erstellen oder ändern',
    'Read, search, draft, and send email': 'E-Mails lesen, suchen, entwerfen und senden',
    'Read, write, and edit documents': 'Dokumente lesen, schreiben und bearbeiten',
    'Research keywords, domains, and competitors': 'Keywords, Domains und Wettbewerber recherchieren',
    'Run questions and read dashboards': 'Fragen ausführen und Dashboards lesen',
    'Search and read product documentation': 'Produktdokumentation durchsuchen und lesen',
    'Search meeting notes and transcripts': 'Besprechungsnotizen und Transkripte durchsuchen',
    'Search, create, and update issues': 'Vorgänge suchen, erstellen und aktualisieren',
    'Search, create, and update issues and projects': 'Issues und Projekte suchen, erstellen und aktualisieren',
    'Search, read, and edit pages and databases': 'Seiten und Datenbanken durchsuchen, lesen und bearbeiten',
    'Search, read, and write wiki pages': 'Wiki-Seiten durchsuchen, lesen und schreiben',
    'Send and manage transactional email': 'Transaktions-E-Mails senden und verwalten',
    'Send email and manage lists and templates': 'E-Mails senden und Listen und Vorlagen verwalten'
  },
  throughHermes: app => `${app} über Hermes nutzen`
}

const es: LocaleDescriptions = {
  text: {
    'Create, read, and edit presentations': 'Crear, leer y editar presentaciones',
    'Create, send, and track documents': 'Crear, enviar y hacer seguimiento de documentos',
    'Find contacts and manage outreach': 'Buscar contactos y gestionar la prospección',
    'Find, create, and edit designs': 'Buscar, crear y editar diseños',
    'Find, read, and manage files and folders': 'Buscar, leer y gestionar archivos y carpetas',
    'Find, read, and organise files': 'Buscar, leer y organizar archivos',
    'Investigate issues, events, and releases': 'Investigar incidencias, eventos y versiones',
    'Investigate metrics, logs, incidents, and dashboards': 'Investigar métricas, registros, incidentes y paneles',
    'Investigate monitors, incidents, and logs': 'Investigar monitores, incidentes y registros',
    'Look up people and company records': 'Consultar registros de personas y empresas',
    'Manage people, campaigns, and broadcasts': 'Gestionar personas, campañas y difusiones',
    'Manage Postgres projects and branches, and run SQL': 'Gestionar proyectos y ramas de Postgres, y ejecutar SQL',
    'Manage products, orders, and customers': 'Gestionar productos, pedidos y clientes',
    'Manage projects and deployments, and read logs': 'Gestionar proyectos y despliegues, y leer registros',
    'Manage projects, databases, and functions': 'Gestionar proyectos, bases de datos y funciones',
    'Manage projects, services, and deployments': 'Gestionar proyectos, servicios y despliegues',
    'Manage SQLite databases and groups': 'Gestionar bases de datos y grupos de SQLite',
    'Manage zones, DNS, Workers, and storage': 'Gestionar zonas, DNS, Workers y almacenamiento',
    'Post and moderate in a server as a bot': 'Publicar y moderar en un servidor como bot',
    'Query ClickHouse Cloud data': 'Consultar datos de ClickHouse Cloud',
    'Query product analytics and feature flags': 'Consultar analítica de producto y feature flags',
    'Read and answer customer support threads': 'Leer y responder conversaciones de soporte al cliente',
    'Read and edit bases, tables, and records': 'Leer y editar bases, tablas y registros',
    'Read and edit spreadsheets': 'Leer y editar hojas de cálculo',
    'Read and manage candidates, jobs, and interviews': 'Consultar y gestionar candidatos, empleos y entrevistas',
    'Read and manage customers, products, and payments': 'Consultar y gestionar clientes, productos y pagos',
    'Read and manage tasks and projects': 'Consultar y gestionar tareas y proyectos',
    'Read and manage to-do lists': 'Consultar y gestionar listas de tareas',
    'Read and post messages, and search channels': 'Leer y publicar mensajes, y buscar en canales',
    'Read bookings and manage scheduling links': 'Consultar reservas y gestionar enlaces de programación',
    'Read conversations, contacts, and help articles': 'Leer conversaciones, contactos y artículos de ayuda',
    'Read your schedule and create or change events': 'Consultar tu agenda y crear o cambiar eventos',
    'Read, search, draft, and send email': 'Leer, buscar, redactar y enviar correos',
    'Read, write, and edit documents': 'Leer, escribir y editar documentos',
    'Research keywords, domains, and competitors': 'Investigar palabras clave, dominios y competidores',
    'Run questions and read dashboards': 'Ejecutar preguntas y leer paneles',
    'Search and read product documentation': 'Buscar y leer documentación de producto',
    'Search meeting notes and transcripts': 'Buscar notas y transcripciones de reuniones',
    'Search, create, and update issues': 'Buscar, crear y actualizar incidencias',
    'Search, create, and update issues and projects': 'Buscar, crear y actualizar incidencias y proyectos',
    'Search, read, and edit pages and databases': 'Buscar, leer y editar páginas y bases de datos',
    'Search, read, and write wiki pages': 'Buscar, leer y escribir páginas wiki',
    'Send and manage transactional email': 'Enviar y gestionar correo transaccional',
    'Send email and manage lists and templates': 'Enviar correos y gestionar listas y plantillas'
  },
  throughHermes: app => `Usar ${app} a través de Hermes`
}

const DESCRIPTIONS: Readonly<Partial<Record<BundledLocale, LocaleDescriptions>>> = {
  ar,
  de,
  es,
  fr,
  ja,
  ru,
  zh,
  'zh-hant': zhHant
}

function isCatalogDescription(text: string): text is CatalogDescription {
  return (CATALOG_DESCRIPTIONS as readonly string[]).includes(text)
}

/** A catalog description in `locale`; anything not in the table stays as the portal sent it. */
export function localizeConnectorDescription(text: string, locale: string): string {
  const table = DESCRIPTIONS[bundledLocaleOf(locale)]

  if (!table) {
    return text
  }

  const trimmed = text.trim()

  if (isCatalogDescription(trimmed)) {
    return table.text[trimmed]
  }

  const app = THROUGH_HERMES.exec(trimmed)?.[1]

  return app ? table.throughHermes(app) : text
}
