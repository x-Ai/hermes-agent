import '@/app/redesign/tokens/index.css'
import '@/styles.css'
import '@/components/assistant-ui/thread/redesign.css'

import { createRoot } from 'react-dom/client'

import { MessageTextContent } from '@/components/assistant-ui/markdown-text'
import { RoomMessage } from '@/plugins/hermes-bots/group-room-ui'

// A Bot Mode group room reply holding the kind of table a coding bot writes: a short ID column, file
// citations (two cells hold a single link), and long Chinese prose with inline code. The room body
// wraps anywhere, which the table must not inherit (room-markdown-table.spec.ts).
document.documentElement.dataset.shell = 'portal'

const TABLE = `| 编号 | 位置 | 机制 / 静默归零点 | 线上 DB / 日志可观测判据 |
| --- | --- | --- | --- |
| S1-1 | [scheduler.go:196-300](/repo/internal/task/scheduler.go)、[engine_status.go:9-57](/repo/internal/task/engine_status.go) | 内置卡在 \`queued\` 被外置引擎状态遮蔽：节点离线 / 槽位满 / \`llm_not_configured\` / 标签不匹配时，内置一直停在 \`queued\`（\`queue_reason\` 非空），但 \`engine_job\` 独立启动；\`OverallStatus(queued, running/done)\` 对外返回 \`running\`，表面看任务在跑、外置出洞，实则 Agent 从未起跑 | 查 \`task\`：\`builtin_status='queued'\`、\`queue_reason\`、\`client_id IS NULL\`、\`session_id IS NULL\`、\`dispatch_attempts\`；查 \`task_binding\` 无主会话行 |
| S1-2 | [scheduler.go:300-360](/repo/internal/task/scheduler.go) | 派发连续失败 4 次直接判 \`failed\`（\`OpenSession\` / \`RunTurn\` 失败或节点断连），而外部 \`engine_job\` 已触发并继续产出外部漏洞 | \`task.builtin_status='failed'\`、\`dispatch_attempts ≥ 4\`、\`last_error\` 非空，同时 \`engine_job.status='done'\` |
| S1-3 | [prompt.go:40-90](/repo/internal/task/prompt.go) | Prompt / 凭据注入变化：\`3f9111c1\`（12-08）追加登录凭据段，\`218cea18\`（12-09 17:20）升级 \`task.brief\` 至 v9 | 查 \`task.prompt_snapshot\` 与 \`prompt_template(key='task.brief')\` 的 \`version\` / \`updated_at\` |
| S2-2 | [guardrail/runtime.go:136-153](/repo/internal/guardrail/runtime.go)、[guardrail/tier.go:14-48](/repo/internal/guardrail/tier.go) | Guardrail Fail-Closed 阻断 \`subagent\` / \`scan\`：\`tier.go:35-48\` 的只读直通白名单含 \`report_finding\` / \`plan\` / \`finish\` 与常规 \`bash\` | 查 \`tenant_setting\` 的 guardrail 配置；查 \`task_event\` 里 \`tool.result\` 含 \`Guardrail policy unavailable\` |
`

function FixtureApp() {
  return (
    <div data-room-surface="">
      <div className="px-4" data-room-transcript="">
        <div className="mx-auto w-full max-w-[var(--portal-conversation-column,48rem)]" data-room-transcript-column="">
          <RoomMessage author="scout" avatar={<span className="block size-7 rounded-full bg-muted" />} handle="scout">
            <div className="min-w-0" data-selectable-text="true" data-slot="group-chat-message-content">
              <MessageTextContent text={TABLE} />
            </div>
          </RoomMessage>
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<FixtureApp />)
