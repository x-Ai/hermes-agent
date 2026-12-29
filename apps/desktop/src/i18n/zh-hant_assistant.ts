import type { TranslationOverrides } from './define-locale'
import { zhHantThemePicker } from './zh-hant_theme_picker'
import { TOOL_COUNT_UNITS } from './zh-hant_tool_count_units'

export const zhHantAssistant = {
  assistant: {
    media: {
      gatewayFetchFailed: name => `無法從閘道取得 ${name}（檔案可能不存在、無法讀取或過大）。`,
      openMediaFile: kind => `開啟${kind === 'audio' ? '音訊' : '影片'}檔案`,
      openNamed: name => `開啟 ${name}`,
      loadingNamed: name => `正在載入 ${name}…`,
      couldNotLoad: name => `無法載入 ${name}。`,
      openImage: '開啟圖片',
      imageFallbackName: '圖片'
    },
    embeds: {
      load: label => `載入 ${label}`,
      alwaysAllow: label => `一律允許 ${label}`,
      holdToZoom: '按住 Ctrl/⌘ 進行縮放',
      failedToLoad: label => `無法載入 ${label} 嵌入內容`,
      openDiagram: '開啟圖表',
      embedTitle: label => `${label} 嵌入內容`
    },
    catalogInstall: {
      preparing: '正在準備安裝…',
      install: '安裝',
      advanced: '進階',
      skip: '略過',
      installing: '正在安裝…',
      installed: '已安裝',
      notInstalled: '未安裝',
      failed: '失敗',
      showNames: '顯示名稱',
      hideNames: '隱藏名稱',
      skill: name => `技能 ${name}`,
      kind: { plugin: '外掛程式', skill: '技能' },
      tier: { official: '官方', verified: '已驗證', community: '社群' },
      targetProfile: profile => `將安裝到你的 ${profile} 設定檔`,
      sendFailed: '無法傳送你的回覆，請重試',
      commitLabel: '提交',
      subdirLabel: '資料夾',
      securityHeading: '安全性',
      scan: { passed: '掃描通過', warnings: '掃描發現警告', failed: '掃描失敗' },
      requirementsLabel: '需求',
      credentialsHeading: '憑證',
      requiresHermes: range => `Hermes ${range}`,
      envVar: name => `${name} 環境變數`,
      serverNotConnected: (server, reason) => `MCP 伺服器 ${server} 未連線${reason ? `：${reason}` : ''}`,
      notEnabled: '已安裝但未啟用',
      missingEnv: names => `設定 ${names} 以完成設定`,
      alreadyInstalled: '已安裝，維持原狀',
      phase: { downloading: '正在下載…', python_packages: '正在安裝 Python 套件…', loading_tools: '正在載入其工具…' }
    },
    thread: {
      loadingSession: '正在載入工作階段',
      openSessionFailed: '無法開啟此工作階段',
      showEarlier: '顯示較早的訊息',
      showNewer: '顯示較新的訊息',
      loadingResponse: 'Hermes 正在載入回覆',
      steered: '已引導',
      asyncDelegationFailure: detail => `（失敗：${detail}）`,
      asyncDelegationPartialOutput: '部分輸出：',
      messagingAgent: name => `正在向 ${name} 傳送訊息…`,
      messagedAgent: name => `已向 ${name} 傳送訊息`,
      messageFrom: name => `來自 ${name} 的訊息`,
      showMessage: '檢視訊息',
      repliedTo: name => `已回覆 ${name}`,
      showReply: '檢視回覆',
      processOutput: '輸出',
      cronDelivery: title => `排程工作投遞：${title}`,
      emojiSearch: '搜尋…',
      emojiLoading: '正在載入表情符號…',
      emojiEmpty: '找不到表情符號。',
      moreEmoji: '更多表情符號',
      removeReaction: emoji => `移除 ${emoji} 表情回應`,
      reactedByHermes: 'Hermes 加上的表情回應',
      conversationTimeline: '對話時間軸',
      reviewSummary: {
        label: '自我改進回顧',
        memoryUpdated: '記憶已更新',
        memoryCreated: '記憶項目已建立',
        userProfileUpdated: '使用者資料已更新',
        skillCreated: '技能已建立',
        skillNamedCreated: (name, detail) => `技能「${name}」已建立${detail ? `：${detail}` : ''}`,
        skillNamedPatched: (name, detail) => `技能「${name}」已修補${detail ? `：${detail}` : ''}`,
        skillNamedRewritten: (name, detail) => `技能「${name}」已重寫${detail ? `：${detail}` : ''}`,
        memoryLabel: '記憶',
        userProfileLabel: '使用者資料'
      },
      failedTurnNotice: '你的請求未被處理。如果你仍希望我執行，請重新傳送。',
      failedTurnRestartNotice: '閘道正在重新啟動：此回合已中斷，不會再次執行。等 Hermes 重新連線後請重新傳送你的訊息。',
      failedTurnShutdownNotice: '閘道正在關閉：此回合已中斷，不會再次執行。等 Hermes 恢復後請重新傳送你的訊息。',
      emptyResponseNotice: '模型這次沒有產生回覆，重試後仍然如此。傳送 `continue` 再試一次，或用 /model 切換模型。',
      failedTurnAutomationNotice: '一次自動投遞已中斷，未再次執行。部分動作可能已經執行；請確認其影響。',
      failedTurnPartialNotice: '此回合未完成。部分動作可能已經執行；請先確認其影響再重新傳送。',
      operationInterrupted: '操作已中斷。',
      operationInterruptedDuringRetry: (reason, attempt, maxAttempts) =>
        `操作已中斷：重試過程中（${reason}，第 ${attempt}/${maxAttempts} 次嘗試）。`,
      operationInterruptedHandlingApiError: (errorType, detail) =>
        `操作已中斷：正在處理 API 錯誤（${errorType}：${detail}）。`,
      operationInterruptedRetryingApiCall: (retry, maxRetries) =>
        `操作已中斷：API 呼叫出錯後正在重試（第 ${retry}/${maxRetries} 次）。`,
      operationInterruptedRetryingEmptyResponse: (retry, maxRetries) =>
        `操作已中斷：正在重試模型的空回應（第 ${retry}/${maxRetries} 次）。`,
      operationInterruptedRetryReasons: {
        fastResponseLikelyRateLimited: durationSeconds => `回應較快（${durationSeconds} 秒）——可能受到限流`,
        rateLimited: '上游供應商限流（429）',
        responseTime: durationSeconds => `回應耗時 ${durationSeconds} 秒`,
        slowResponseLikelyUpstreamTimeout: durationSeconds => `回應較慢（${durationSeconds} 秒）——可能是上游逾時`,
        upstreamError: (code, durationSeconds) => `上游錯誤（代碼 ${code}，${durationSeconds} 秒）`,
        upstreamGatewayTimedOut: durationSeconds => `上游閘道逾時（504，${durationSeconds} 秒）`,
        upstreamProviderOverloaded: code => `上游供應商過載（${code}）`,
        upstreamProviderTimedOut: durationSeconds => `上游供應商逾時（Cloudflare 524，${durationSeconds} 秒）`,
        upstreamServerError: (code, durationSeconds) => `上游伺服器錯誤（${code}，${durationSeconds} 秒）`
      },
      operationInterruptedWaitingForModel: elapsedSeconds =>
        `操作已中斷：正在等待模型回應（已等待 ${elapsedSeconds} 秒）。`,
      modelContinuing: (attempt, maxAttempts) =>
        `模型僅傳回了思考內容，未提供最終回答，正在請求繼續（第 ${attempt}/${maxAttempts} 次）`,
      providerReconnecting: (elapsedSeconds, kind) =>
        `供應商持續 ${elapsedSeconds} 秒未傳回${kind === 'output' ? '輸出' : '回應'}，正在重新連線…`,
      providerRetrying: (retrySeconds, attempt, maxAttempts) =>
        `正在等待供應商，${retrySeconds} 秒後重試（第 ${attempt}/${maxAttempts} 次）`,
      providerWaitPhases: {
        first_event: seconds => `等待首個供應商事件已 ${seconds} 秒`,
        reconnect: seconds => `重新連線後等待首個供應商事件已 ${seconds} 秒`,
        pre_progress: seconds => `供應商串流已開啟，${seconds} 秒內沒有實質的模型進展`,
        post_event: seconds => `供應商串流運作中，${seconds} 秒內沒有串流事件`,
        first_chunk: seconds => `等待首個串流資料區塊已 ${seconds} 秒`,
        post_chunk: seconds => `串流已開啟，${seconds} 秒內沒有串流輸出`
      },
      providerWaitNotice: (model, phaseText, watchdog, stillWaiting) =>
        `${stillWaiting ? '仍在等待' : '正在等待'} ${model}——${phaseText}${
          watchdog ? `（自動重新連線：${watchdog.label} 看門狗將在 ${watchdog.seconds} 秒後觸發）` : ''
        }`,
      providerRetryReasons: {
        rate_limited: '已觸發限流',
        overloaded: '供應商過載',
        free_model_busy: '免費模型忙碌中'
      },
      providerRetryingAfter: (reason, resetWindow, retrySeconds, attempt, maxAttempts) =>
        `${reason}，${resetWindow ? `${resetWindow} 後重設，` : ''}${retrySeconds} 秒後重試（第 ${attempt}/${maxAttempts} 次）`,
      providerAutoRecovering: (retrySeconds, cycle, total, stopHint) =>
        `供應商暫時無法使用，${retrySeconds} 秒後自動重試（第 ${cycle}/${total} 輪）${stopHint ? `，${stopHint}` : ''}`,
      providerStopHints: {
        esc: '按 Esc 可停止',
        cancelRequest: '取消請求即可停止',
        stopCommand: '傳送 /stop 可取消'
      },
      summarizingThread: '正在總結對話',
      moaAggregating: 'MoA 正在彙整…',
      moaReference: (label, index, count) =>
        `參考模型${index && count ? ` ${index}/${count}` : ''}${label ? ` — ${label}` : ''}`,
      moaReferencesProgress: (done, total, label) => `MoA 參考進度 ${done}/${total}${label ? ` — ${label}` : ''}`,
      loadingLocalModel: model => `正在將 ${model} 載入記憶體`,
      processingPrompt: '正在處理提示',
      waitingForModel: model => `正在等待 ${model}`,
      waitingForResponse: '正在等待回覆',
      waitingFirstToken: model => `正在等待 ${model} · 第一個權杖`,
      waitingSlowModel: model => `正在等待 ${model} · 耗時較平時更長`,
      waitingSlowResponse: '耗時較平時更長',
      stillThinking: '仍在思考',
      reviewingToolOutput: '正在檢視工具輸出',
      continuingWithModel: model => `正在使用 ${model} 繼續`,
      resumeWhenBackgroundDone: count =>
        count === 1 ? '背景工作完成後將自動繼續' : `${count} 個背景工作完成後將自動繼續`,
      thinking: '思考中',
      thought: '已思考',
      thoughtBriefly: '思考了片刻',
      thoughtFor: duration => `思考了 ${duration}`,
      activityWorking: '工作中',
      activityWorked: '已工作',
      activityWorkedFor: duration => `工作了 ${duration}`,
      worked: '已工作',
      workedFor: duration => `工作了 ${duration}`,
      work: {
        authorized: name => `已授權 ${name}`,
        checkedConnections: '已檢查連線',
        checking: '檢查中',
        complete: '已完成',
        connected: name => (name ? `已連接 ${name}` : '已連接'),
        couldNotConnect: name => (name ? `無法連接 ${name}` : '無法連接'),
        disabled: name => `已停用 ${name}`,
        dispatched: '已派送',
        enabled: name => `已啟用 ${name}`,
        failed: '失敗',
        installed: name => `已安裝 ${name}`,
        openTask: goal => `在新視窗中開啟 ${goal}`,
        reconnected: name => `已重新連接 ${name}`,
        removed: name => `已移除 ${name}`,
        renamed: name => `已重新命名 ${name}`,
        skipped: name => (name ? `已略過 ${name}` : '已略過'),
        tasksComplete: count => `${count} 個任務已完成`,
        tasksFinished: (done, total) => `已完成 ${done}/${total} 個任務`
      },
      turnDuration: duration => `此回合耗時 ${duration}`,
      reviewGroup: count => `${count} 次自我改進回顧`,
      today: time => `今天，${time}`,
      yesterday: time => `昨天，${time}`,
      copy: '複製',
      refresh: '重新整理',
      moreActions: '更多動作',
      branchNewChat: '在新聊天中分支',
      react: '加上表情回應',
      reply: '回覆',
      replyingTo: author => `正在回覆 ${author}`,
      replyTargetUser: '你',
      replyTargetAgent: 'Hermes',
      cancelReply: '取消回覆',
      dismissError: '關閉錯誤',
      responseContinuing: '正在繼續…',
      responseStopped: '回應已停止',
      errorGenericProvider: 'AI 服務',
      errorRateLimitQuotaTitle: provider => `已達到 ${provider} 使用上限`,
      errorRateLimitQuotaResetBody: provider =>
        `你的 ${provider} 使用上限已重設，重試即可再次傳送`,
      errorResolvedNote: title => `${title} · 已解決，後續回覆已成功送達`,
      errorLayerBodies: {
        auth: 'AI 服務拒絕了你的登入。請檢查此供應商的憑證，然後重新傳送訊息。',
        billing: '此供應商帳戶的額度已用盡。請儲值或切換供應商，然後重新傳送。',
        disk: '磁碟空間已滿，Hermes 無法儲存此對話。請釋放空間後重試。',
        generic: 'Hermes 回覆時發生問題。請重試；若問題持續，請複製錯誤詳細資訊。',
        provider: 'AI 服務無法完成此請求。請稍後重試或切換供應商。',
        endpoint: 'Hermes 無法連線至你的自訂模型伺服器。請確認它正在執行，然後重新傳送訊息。',
        gateway: 'Hermes 在開始回覆時遇到內部問題。請重新傳送訊息；若問題持續，請傳送診斷資訊。',
        runtime: 'Hermes 在開始回覆時遇到內部問題。請重新傳送訊息；若問題持續，請傳送診斷資訊。',
        streaming: '回覆完成前連線已中斷。請重試以重新傳送。'
      },
      errorCodes: {
        auth: {
          title: provider => `${provider} 拒絕了你的 API 金鑰`,
          body: () => '已儲存的金鑰無效或已被撤銷。請更新金鑰，然後重新傳送訊息。'
        },
        auth_permanent: {
          title: provider => `${provider} 拒絕了你的 API 金鑰`,
          body: () => '已儲存的金鑰無效或已被撤銷。請更新金鑰，然後重新傳送訊息。'
        },
        billing: {
          title: provider => `${provider} 額度已用完`,
          body: provider => `請新增額度，以繼續在 ${provider} 上使用付費模型。`
        },
        rate_limit: {
          title: provider => `${provider} 目前忙碌中`,
          body: provider => `你已達到 ${provider} 的速率限制。請稍候片刻後重試。`
        },
        upstream_rate_limit: {
          title: (_provider, model) => `${model || '此模型'}目前忙碌中`,
          body: (provider, model) =>
            `${model || '此模型'}在 ${provider} 的上游受到速率限制，並非你的帳戶問題。請稍後重試。`
        },
        overloaded: {
          title: provider => `${provider} 目前忙碌中`,
          body: provider => `${provider} 負載過高，無法處理此請求。請稍後重試。`
        },
        server_error: {
          title: provider => `${provider} 發生問題`,
          body: provider => `${provider} 傳回了伺服器錯誤。請稍後重試。`
        },
        timeout: {
          title: provider => `無法連線到 ${provider}`,
          body: provider => `Hermes 無法連線到 ${provider}。請檢查網路連線後重試。`
        },
        stream_drop: {
          title: '回覆被中斷',
          body: '回覆完成前連線已中斷。請重試以重新傳送。'
        },
        no_reply: {
          title: '未收到回覆',
          body: 'Hermes 已完成此回合，但回覆沒有送達此視窗。請重試以重新傳送。'
        },
        upstream_blocked: {
          title: provider => `${provider} 封鎖了此請求`,
          body: provider =>
            `位於 ${provider} 前方的防火牆在請求送達模型前就拒絕了它。請切換供應商，或為其設定自訂 User-Agent。`
        },
        ssl_cert_verification: {
          title: provider => `無法驗證 ${provider} 的連線`,
          body: provider => `代理伺服器或過時的憑證存放區阻擋了與 ${provider} 的安全連線。設定指南會說明修正方法。`
        },
        context_overflow: {
          title: '此聊天過長',
          body: (_provider, model) => `對話已超出${model ? ` ${model} ` : '模型'}的上下文視窗。請壓縮對話以繼續。`
        },
        payload_too_large: {
          title: '此訊息過大',
          body: provider => `此請求（含附件）超出 ${provider} 的大小上限。請壓縮對話或移除附件。`
        },
        model_not_found: {
          title: (_provider, model) => `${model || '此模型'}無法使用`,
          body: (provider, model) => `${provider} 未在你的帳戶上提供${model ? ` ${model}` : '此模型'}。請選擇其他模型。`
        },
        data_policy_denied: {
          title: '此聊天需要不使用你的資料訓練的模型',
          body: (provider, model) =>
            `此聊天包含來自已連接應用程式的結果。${provider} 上的${model ? ` ${model}` : '此模型'}可能會用你的資料進行訓練，因此 Hermes 沒有傳送。請選擇不訓練的模型，或開始新的聊天。`
        },
        provider_policy_blocked: {
          title: (provider, model) => `${provider} 設定封鎖了${model ? ` ${model}` : '此模型'}`,
          body: provider =>
            `你的 ${provider} 隱私設定排除了此模型的所有端點。請在 ${provider} 上變更設定，或選擇其他模型。`
        },
        content_policy_blocked: {
          title: provider => `${provider} 拒絕了這則訊息`,
          body: provider => `${provider} 的安全篩選器拒絕了它。請修改訊息後重新傳送。`
        },
        format_error: {
          title: provider => `${provider} 拒絕了此請求`,
          body: provider => `${provider} 無法接受此對話的結構。請切換供應商；若問題持續，請開始新的聊天。`
        },
        truncated: {
          title: '回覆被截斷',
          body: (_provider, model) => `${model || '模型'}的回覆在完成前中斷了。按「繼續」即可從中斷處接續。`
        },
        invalid_response: {
          title: '無法讀取回覆',
          body: provider => `${provider} 傳回了空白或損壞的回覆。請稍後重試。`
        },
        empty_response: {
          title: '未取得回覆',
          body: provider => `${provider} 沒有為此訊息傳回內容。請稍後重試。`
        },
        loop_error: {
          title: 'Hermes 無法完成此步驟',
          body: '處理回覆時發生問題。請重試；若再次發生，請從詳細資訊中傳送診斷資訊。'
        },
        agent_init_failed: {
          title: '無法開始此聊天',
          body: provider => `Hermes 無法為此聊天連線到 ${provider}。請重試；若持續失敗，請在設定中檢查供應商。`
        },
        SESSION_NOT_OWNED: {
          title: '聊天已在別處開啟',
          body: '此聊天已在另一個 Hermes 視窗或終端機中開啟。請在這裡開始新的聊天，或先在那裡關閉它。'
        },
        disk_full: {
          title: '你的磁碟已滿',
          body: 'Hermes 無法儲存此對話。請釋放空間後重試。'
        },
        free_tier_disabled: {
          title: '登入以繼續聊天',
          body: '使用 Nous 帳戶登入即可繼續聊天，完全免費。'
        },
        free_tier_rate_limited: {
          title: '免費額度已用完',
          body: '登入或註冊 Nous Portal 以繼續，或連接其他供應商。'
        },
        free_tier_at_capacity: {
          title: '免費方案忙碌中',
          body: '登入即可免排隊，完全免費；或稍後再試。'
        },
        free_tier_model_not_free: {
          title: '此模型需要登入',
          body: 'Hermes 目前改用免費模型。使用 Nous 帳戶登入即可使用更多模型，完全免費。'
        },
        free_tier_route: {
          title: '無法連線到免費模型',
          body: '請使用 Nous 帳戶登入（完全免費），或檢查 NOUS_INFERENCE_BASE_URL 設定。'
        },
        free_tier_outage: {
          title: '免費模型發生問題',
          body: '請稍候一分鐘再重新傳送訊息。'
        },
        free_tier_refused: {
          title: '登入以繼續聊天',
          body: '使用 Nous 帳戶登入完全免費。'
        },
        cron_session_read_only: {
          title: '此聊天屬於一個排程工作',
          body: '它只會執行該工作，因此你的訊息未被執行。請開始新的聊天後再傳送。'
        },
        session_read_only: {
          title: '此聊天為唯讀',
          body: '它是 Hermes 只能顯示、無法繼續的已儲存歷史記錄，因此你的訊息未被執行。請開始新的聊天後再傳送。'
        },
        usage_window: {
          title: '包含用量已用完',
          body: '你的方案包含的用量已用完，將在重設後恢復。在 /billing topup 中新增額度即可繼續。'
        },
        workspace_unavailable: {
          title: '此聊天的資料夾已不存在',
          body: '此聊天使用的資料夾已被移動或刪除，因此你的訊息未被執行。請重新建立該資料夾，或使用「移至專案」為聊天指定其他資料夾，然後重試。'
        },
        launch_credentials_unavailable: {
          title: '此聊天的 API 金鑰已變更',
          body: '此聊天開始時使用的 API 金鑰後來已被變更或刪除，因此你的訊息未送出。開啟中的聊天不會自行切換到其他金鑰。請使用「開始新工作階段」以使用目前的金鑰。'
        },
        local_runtime_unavailable: {
          title: '無法連線到本機模型伺服器',
          body: '本機模型伺服器尚未執行：它可能仍在啟動中。請稍後重試，或切換到其他模型。',
          bodyNoRetry:
            '在 Hermes 桌面應用程式中選擇「安裝執行環境」，若已安裝，請選擇「開啟」。也可以在終端機中執行 `hermes model` 或切換模型。'
        },
        SESSION_OWNER_BUSY: {
          title: 'Hermes 正在此對話中忙碌',
          body: '這裡正在執行另一個回合，你的訊息無法加入其佇列。未傳送任何內容。請在該回合結束後再重試。'
        },
        SESSION_OWNER_UNCONFIRMED: {
          title: '你的訊息可能已在佇列中',
          body: '閘道未及時確認你的訊息。如果它已排入佇列，會在前一個回合結束或得到處理後執行。再次傳送前請先查看對話。'
        }
      },
      errorLayers: {
        auth: '登入問題',
        billing: '額度已用完',
        disk: '磁碟已滿',
        endpoint: '無法連線至你的模型伺服器',
        gateway: '無法傳送你的訊息',
        generic: 'Hermes 無法完成此回覆',
        provider: 'AI 服務傳回了錯誤',
        runtime: 'Hermes 遇到問題',
        streaming: '回覆被中斷'
      },
      errorRetry: '重試',
      errorSwitchToModel: (model, note) => (note ? `切換到 ${model}（${note}）` : `切換到 ${model}`),
      errorSwitchModelFailed: '無法切換模型',
      errorUseCredits: '開啟「用額度繼續」',
      errorUseCreditsFailed: '無法開啟「用額度繼續」',
      errorAddCredits: '新增額度',
      errorOpenBillingSettings: '開啟帳單設定',
      errorStartNewSession: '開始新工作階段',
      errorSwitchProvider: '切換供應商',
      errorUpgradePlan: '升級方案',
      errorChooseCompressionModel: '選擇壓縮模型',
      errorDataPolicyFreeModel: {
        title: '免費模型無法讀取此聊天',
        body: '此聊天包含來自已連接應用程式的結果，而免費模型可能會用你的資料進行訓練。升級方案後即可使用不訓練的模型，或開始一個不含該結果的新聊天。'
      },
      errorConnectProvider: '使用其他供應商',
      errorSignInAgain: provider => `重新登入 ${provider}`,
      errorOauthExpired: provider => `你的 ${provider} 登入已過期或被撤銷。請重新登入以繼續聊天。`,
      errorOpenLogs: '開啟日誌',
      errorOpenLogsFailed: '無法開啟日誌資料夾',
      errorOpenDesktopLogs: '開啟桌面版日誌',
      errorCopyDiagnostics: '複製錯誤詳細資訊',
      errorSendDiagnostics: '傳送診斷資訊',
      filesChanged: count => `${count} 個檔案已變更`,
      reviewChanges: '檢視',
      readAloudFailed: '朗讀失敗',
      saidAloud: '語音說出',
      youSaid: '你說：',
      preparingAudio: '正在準備音訊…',
      stopReading: '停止朗讀',
      readAloud: '朗讀',
      copyFullResponse: '複製完整回覆',
      readAloudFullResponseHint: '按住 Shift 點擊：朗讀完整回覆',
      contentRefusedNotice: '此訊息遭模型的安全篩選器拒絕——請換個問題再試。',
      failedTurnRetry: {
        before: '你的請求未被處理。如果你仍希望我執行，請',
        action: '重新傳送',
        after: '。'
      },
      editMessage: '編輯訊息',
      expandMessage: '展開訊息',
      scrollToBottom: '捲動到底部',
      pinPrompts: '固定提示',
      unpinPrompts: '取消固定提示',
      stop: '停止',
      restorePrevious: '還原至上一個檢查點',
      restoreCheckpoint: '還原檢查點',
      restoreFromHere: '還原檢查點——從此提示重新執行',
      restoreFailed: '還原失敗',
      restoreTitle: '還原至此檢查點？',
      restoreBody: '此提示之後的所有訊息將從對話中移除，並從此處重新執行該提示。',
      restoreConfirm: '還原並重新執行',
      restoreNext: '還原至下一個檢查點',
      goForward: '前進',
      sendEdited: '傳送編輯後的訊息',
      attachingFile: '正在附加…',
      errorAuthKinds: {
        api_key: {
          title: provider => `${provider} 拒絕了你的 API 金鑰`,
          body: provider => `為 ${provider} 儲存的 API 金鑰無效或已被撤銷。請更新後再試一次。`
        },
        oauth: {
          title: provider => `你的 ${provider} 登入已過期`
        }
      },
      errorDetails: '檢視錯誤詳細資訊',
      errorToastTitle: 'Hermes 無法完成回覆',
      errorLimitResets: time => `限額將於 ${time} 重設`,
      errorRetryAtReset: time => `限額重設後重試（${time}）`,
      errorRetryScheduled: (time, wait) => `將於 ${time} 重試——還剩 ${wait}`,
      errorRetryScheduledCancel: '取消',
      errorChooseModel: '選擇模型',
      errorCompressConversation: '壓縮對話',
      errorCompressFailed: '無法壓縮對話',
      errorOpenHermesFolder: '開啟 Hermes 資料夾',
      errorOpenHermesFolderFailed: '無法開啟 Hermes 資料夾',
      errorUpdateApiKey: '更新 API 金鑰',
      errorSignInFreeTier: '登入或註冊 Nous Portal',
      errorRateLimitResetBody: (provider, time) => `你已達到 ${provider} 的速率限制，將於 ${time} 重設。`,
      errorRetryAtResetShort: time => `於 ${time} 重試`,
      errorChooseModelLink: '選擇其他模型',
      errorStartNewChatLink: '開始新的聊天',
      errorOpenModelSettings: '開啟模型設定',
      errorSetupGuideLink: '設定指南',
      errorOpenSetupGuide: '開啟設定指南',
      errorOpenProviderSettings: provider => `開啟 ${provider} 設定`,
      errorContinue: '繼續',
      errorCopyRaw: '複製錯誤',
      errorDetailsCopy: '複製詳細資訊',
      errorHideDetails: '隱藏錯誤詳細資訊'
    },
    approval: {
      gatewayDisconnected: 'Hermes 閘道未連線',
      sendFailed: '無法傳送核准回應',
      run: '執行',
      command: '指令',
      moreOptions: '更多核准選項',
      allowSession: '允許本工作階段',
      alwaysAllowMenu: '一律允許…',
      jumpToApproval: '需要核准',
      reject: '拒絕',
      alwaysTitle: '一律允許此指令？',
      alwaysDescription: pattern =>
        `這會將「${pattern}」模式加入永久允許清單（~/.hermes/config.yaml）。Hermes 對類似指令將不再詢問，包括目前工作階段和未來工作階段。`,
      alwaysAllow: '一律允許',
      reconnect: '重新連線',
      timedOutSystemLine:
        '批准已逾時——指令未執行。請要求 Hermes 再試一次，或在「設定 → 安全性 → 批准逾時」中延長等待時間。',
      openSafetySettings: '開啟安全設定',
      commandDetails: '命令詳細資訊',
      deny: '拒絕',
      allow: '允許',
      allowHint: '直到關閉沙箱',
      denyReason: '拒絕原因',
      denyReasonPlaceholder: '告訴 Hermes 原因（選填）',
      access: {
        title: '資料夾存取',
        readOnly: '唯讀',
        readWrite: '讀寫',
        timedOut: folder => `要求已逾時 — 未授予資料夾 ${folder} 的存取權。請讓 Hermes 重試。`,
        alwaysTitle: '一律允許此資料夾？',
        alwaysDescription: '此資料夾將加入此設定檔的沙箱。Hermes 在任何對話中都不會再詢問。'
      },
      network: {
        title: '網站存取',
        timedOut: site => `要求已逾時 — 未授予 ${site} 的存取權。請讓 Hermes 重試。`,
        alwaysTitle: '一律允許此網站？',
        alwaysDescription: '此網站將加入此設定檔的允許網站。Hermes 在任何對話中都不會再詢問。'
      },
      effect: {
        sendsTo: '傳送給',
        draftFor: '草稿收件者',
        draftNotSent: '僅儲存為草稿，不會傳送。',
        deletesIn: '刪除位置',
        actsAs: '操作身分',
        accountUnknown: '已登入的帳號（在此應用程式上執行一次呼叫前無法得知）',
        undoable: '可以復原。',
        notUndoable: '無法復原。',
        recipientsUnread: 'Hermes 未讀取收件者',
        undoUnknown: 'Hermes 無法判斷能否復原。',
        unread: 'Hermes 未讀取'
      },
      device: {
        badge: '你的電腦',
        badgeHint: '此操作在你的電腦上執行，而不是在代理的機器上。',
        askTitle: (agent, machine) => `允許 ${machine} 上的 ${agent} 使用這台電腦嗎？`,
        askBody:
          '它可以在這裡執行命令、編輯檔案和使用應用程式，仍需經過你平常的命令核准。選擇「不允許」會為該代理關閉此功能；之後可在它的頁面重新開啟。',
        allow: '允許',
        deny: '不允許',
        askFailed: '無法儲存你的選擇'
      },
      fileEdit: {
        title: '允許此檔案變更？',
        partial: '此變更過長，無法完整顯示：中間部分已省略。'
      },
      schedule: {
        title: '排定此工作？',
        allowSession: '在此對話中允許',
        alwaysAllowMenu: '一律允許新工作…',
        alwaysTitle: '一律允許新的排程工作？',
        alwaysDescription:
          'Hermes 建議、只會傳訊息給你的工作將不經詢問直接儲存；會發布到其他地方的工作，以及對工作的任何變更，仍會詢問。若要重新開啟詢問，請從 config.yaml 的 command_allowlist 移除 cron_create。',
        timedOutSystemLine:
          '批准已逾時——工作未建立。請要求 Hermes 再試一次，或在「設定 → 安全性 → 批准逾時」中提高上限。',
        editTitle: '修改此工作？',
        editTimedOutSystemLine:
          '批准已逾時——工作未修改。請要求 Hermes 再試一次，或在「設定 → 安全性 → 批准逾時」中提高上限。',
        batchTitle: '排定這些工作？',
        batchSelected: (kept: number, total: number) => `已選 ${kept}/${total}`,
        batchNone: '至少選擇一個工作才能允許',
        savedJob: (name: string) => `已儲存「${name}」`,
        undo: '復原',
        undone: '已刪除',
        undoFailed: '無法刪除'
      },
      runsOn: {
        device: '在你的電腦上執行',
        deviceHint: '透過此應用程式執行，在代理自己的機器或沙盒之外。只核准你希望在這台電腦上執行的操作。',
        ssh: '在代理的 SSH 主機上執行',
        docker: '在代理的 Docker 容器中執行',
        sandbox: '在代理的雲端沙盒中執行',
        other: name => `在代理的 ${name} 環境中執行`,
        agentHint: '可能影響掛載的檔案。'
      },
      boundary: {
        hostLabel: '位置',
        toolHost: '代理的工具主機',
        device: '你的電腦',
        availabilityLabel: '可用性',
        availability: { verified: '剛剛已驗證', configured: '已設定，尚未檢查', unavailable: '無法使用', unknown: '未知' },
        unavailableNotice: '目前無法使用。此命令不會執行，Hermes 也不會改在其他地方執行它。',
        filesLabel: '檔案',
        files: { host: '那台機器的全部', device: '你的整台電腦', unknown: '未回報' },
        filesNone: '未掛載資料夾',
        filesMore: count => `另有 ${count} 個`,
        hostAccess: '已啟用主機存取',
        networkLabel: '網路',
        network: { unrestricted: '無沙盒限制', on: '開啟', off: '關閉', unknown: '未回報' },
        source: { verified: '已驗證', configured: '已設定', unknown: '未知' }
      }
    },
    clarify: {
      notReady: '澄清請求尚未就緒',
      gatewayDisconnected: 'Hermes 閘道未連線',
      sendFailed: '無法傳送澄清回應',
      loadingQuestion: '正在載入問題…',
      other: '其他（輸入你的答案）',
      placeholder: '輸入你的答案…',
      skip: '略過',
      skipped: '已略過',
      noAnswer: '未回答',
      confirmAndContinueLabel: '確認並繼續',
      singleSelectHint: '選一個',
      oneQuestion: '1 個問題',
      multiSelectHint: '可多選',
      recommendedSuffix: '（推薦）',
      questionProgress: (answered, total) => `已回答 ${answered}/${total}`,
      notDelivered: '此問題未送達應用程式，無法在此回答。請按停止結束本輪，然後在聊天中回覆。'
    },
    themePicker: zhHantThemePicker,
    mcpSetup: {
      installTitle: '新增 MCP 伺服器',
      updateTitle: '更新 MCP 伺服器',
      enableTitle: '啟用 MCP 伺服器',
      disableTitle: '停用 MCP 伺服器',
      removeTitle: '移除 MCP 伺服器',
      authorizeTitle: '授權 MCP 伺服器',
      installAction: '安裝',
      updateAction: '更新',
      enableAction: '啟用',
      disableAction: '停用',
      removeAction: '移除',
      authorizeAction: '授權',
      installed: server => `已安裝 ${server}`,
      updated: server => `已更新 ${server}`,
      enabled: server => `已啟用 ${server}`,
      disabled: server => `已停用 ${server}`,
      removed: server => `已移除 ${server}`,
      authorized: server => `已授權 ${server}`,
      failed: server => `${server} 設定失敗`,
      toolCount: count => `${count} 個工具`,
      launchCommand: target => `將執行：${target}`,
      launchRemote: target => `將連線至：${target}`,
      launchPrevious: target => `先前：${target}`,
      launchEnv: keys => `環境變數：${keys}`,
      launchCwd: dir => `工作目錄：${dir}`,
      envRequired: '請先填寫必要的憑證',
      sendFailed: '無法傳送 MCP 設定回應',
      reloadFailed: '伺服器已儲存，但重新載入 MCP 工具失敗——這些工具會在下一個工作階段載入',
      gatewayDisconnected: 'Hermes 目前離線。請重新連線，然後再傳送一次。'
    },
    tool: {
      copyCode: '複製程式碼',
      renderingImage: '正在渲染圖片',
      copyOutput: '複製輸出',
      copyCommand: '複製指令',
      copyContent: '複製內容',
      copyUrl: '複製 URL',
      copyResults: '複製結果',
      copyQuery: '複製查詢',
      copyFile: '複製檔案',
      copyPath: '複製路徑',
      notRecordedCalls: (count: number) => `另有 ${count} 次工具呼叫未記錄`,
      outputAlt: '工具輸出',
      rawResponse: '原始回應',
      copyActivity: '複製活動',
      toolPayload: '工具承載資料',
      searchResults: '搜尋結果',
      recoveredOne: '在 1 個失敗步驟後已復原',
      recoveredMany: count => `在 ${count} 個失敗步驟後已復原`,
      failedOne: '1 個步驟失敗',
      failedMany: count => `${count} 個步驟失敗`,
      statusRunning: '執行中',
      delegateDone: (done, total) => `已完成 ${done}/${total}`,
      delegateRunning: count => `${count} 個執行中`,
      delegateWaiting: count => `${count} 個等待中`,
      delegateCancelled: count => `${count} 個已取消`,
      statusError: '錯誤',
      statusRecovered: '已復原',
      statusDone: '完成',
      memoryWriteNoted: '已記下記憶寫入',
      memoryOperationsApplied: count => `已執行 ${count} 項操作`,
      failedToWriteFile: detail => `寫入檔案失敗：${detail}`,
      sensitiveSystemPathWriteRefused: path =>
        `拒絕寫入敏感系統路徑：${path}\n如需修改系統檔案，請使用終端機工具並透過 sudo 執行。`,
      returnedError: '工具傳回錯誤',
      returnedSuccessFalse: '工具傳回 success=false',
      returnedStatus: status => `工具傳回「${status}」狀態`,
      commandFailedWithExitCode: exitCode => `指令執行失敗，結束碼為 ${exitCode}`,
      sessionKernelTimedOut: (timeoutSeconds, remote) =>
        `執行單元在 ${timeoutSeconds} 秒後逾時；${remote ? '遠端' : ''}工作階段核心已被終止，其狀態已遺失。下一次 execute_code 呼叫將啟動全新的核心。`,
      clarifyErrors: {
        questionsMustBeArray: 'questions 參數必須是由問題物件組成的陣列',
        questionsLimit: limit => `questions 參數最多支援 ${limit} 項`,
        questionMustBeObject: index => `questions[${index}] 必須是包含 question 欄位的物件`,
        questionMustNotBeEmpty: index => `questions[${index}].question 必須是非空白文字`,
        choicesMustBeArray: field => `${field} 必須是陣列`,
        choicesMustBeStringArray: 'choices 參數必須是字串陣列',
        noQuestion:
          '未提供問題。請在 questions 陣列中至少傳入一個物件並填寫 question；choices 和 multi_select 為選填欄位',
        unavailable: '目前環境無法使用澄清問題工具',
        inputFailed: detail => `取得使用者輸入失敗：${detail}`
      },
      countLabel: (count, noun, displayNoun) => `${count} ${TOOL_COUNT_UNITS[noun] ?? displayNoun}`,
      runSummary: {
        analyze: {
          count: (count, live) => `${live ? '正在分析' : '分析了'} ${count} 張圖片`,
          present: '正在分析',
          target: (target, live) => `${live ? '正在分析' : '分析了'} ${target}`
        },
        browse: {
          count: (count, live) => `${live ? '正在開啟' : '開啟了'} ${count} 個頁面`,
          present: '正在開啟',
          target: (target, live) => `${live ? '正在開啟' : '開啟了'} ${target}`
        },
        delegate: {
          count: (count, live) => `${live ? '正在委派' : '委派了'} ${count} 個任務`,
          present: '正在委派',
          target: (target, live) => `${live ? '正在委派' : '委派了'} ${target}`
        },
        edit: {
          count: (count, live) => `${live ? '正在編輯' : '編輯了'} ${count} 個檔案`,
          present: '正在編輯',
          target: (target, live) => `${live ? '正在編輯' : '編輯了'} ${target}`
        },
        explore: {
          count: (count, live) => `${live ? '正在探索' : '探索了'} ${count} 個檔案`,
          present: '正在探索',
          target: (target, live) => `${live ? '正在探索' : '探索了'} ${target}`
        },
        interact: {
          count: (count, live) => `${live ? '正在執行' : '執行了'} ${count} 個瀏覽器操作`,
          present: '正在執行',
          target: (target, live) => `${live ? '正在執行' : '執行了'} ${target}`
        },
        other: {
          count: (count, live) => `${live ? '正在使用' : '使用了'} ${count} 個工具`,
          present: '正在使用',
          target: (target, live) => `${live ? '正在使用' : '使用了'} ${target}`
        },
        read: {
          count: (count, live) => `${live ? '正在閱讀' : '閱讀了'} ${count} 個頁面`,
          present: '正在閱讀',
          target: (target, live) => `${live ? '正在閱讀' : '閱讀了'} ${target}`
        },
        run: {
          count: (count, live) => `${live ? '正在執行' : '執行了'} ${count} 條命令`,
          present: '正在執行',
          target: (target, live) => `${live ? '正在執行' : '執行了'} ${target}`
        },
        search: {
          count: (count, live) => `${live ? '正在搜尋' : '搜尋了'} ${count} 個查詢`,
          present: '正在搜尋',
          target: (target, live) => `${live ? '正在搜尋' : '搜尋了'} ${target}`
        },
        separator: '，'
      },
      previewSummary: size => `目前為預覽（共 ${size}）`,
      previewSummaryUnknown: '目前為預覽',
      showAllOutput: '顯示全部',
      loadingFullOutput: '載入中…',
      loadFullOutputFailed: '無法載入完整輸出',
      retryLoadFullOutput: '重試',
      actions: {
        read: '已讀取',
        reading: '正在讀取',
        opened: '已開啟',
        opening: '正在開啟',
        failedToOpen: '開啟失敗',
        searched: '已搜尋',
        searching: '正在搜尋',
        ran: '已執行',
        running: '正在執行',
        ranCode: '已執行程式碼',
        runningCode: '正在撰寫腳本'
      },
      prefixes: {
        browser: '瀏覽器',
        web: '網頁'
      },
      titleTemplates: {
        actionCommand: (action, command) => `${action} ${command}`,
        actionQuoted: (action, value) => `${action}「${value}」`,
        actionTarget: (action, target) => `${action} ${target}`,
        completedTool: action => `已執行 ${action}`,
        prefixedDone: (prefix, action) => `已執行 ${prefix} ${action}`,
        runningPrefixedTool: (prefix, action) => `正在執行 ${prefix} ${action}`,
        runningTool: action => `正在執行 ${action}`
      },
      cronRow: {
        savedNotScheduled: '已儲存，但未排程',
        running: '正在安排工作',
        leftOut: name => `未選取「${name}」`,
        leftOutUnnamed: '未選取工作',
        proposed: name => `已提議「${name}」`,
        proposedUnnamed: '已提議工作',
        done: {
          create: name => `已安排「${name}」`,
          update: name => `已更新「${name}」`,
          remove: name => `已移除「${name}」`,
          pause: name => `已暫停「${name}」`,
          resume: name => `已恢復「${name}」`
        },
        unnamed: {
          create: '已安排工作',
          update: '已更新工作',
          remove: '已移除工作',
          pause: '已暫停工作',
          resume: '已恢復工作'
        }
      },
      titles: {
        browser_click: {
          done: '已點擊頁面元素',
          pending: '正在點擊頁面元素',
          pendingAction: '正在點擊'
        },
        browser_fill: {
          done: '已填寫表單欄位',
          pending: '正在填寫表單欄位',
          pendingAction: '正在填寫'
        },
        browser_navigate: {
          done: '已開啟頁面',
          pending: '正在開啟頁面',
          pendingAction: '正在開啟'
        },
        browser_snapshot: {
          done: '已擷取頁面快照',
          pending: '正在擷取頁面快照',
          pendingAction: '正在擷取'
        },
        browser_take_screenshot: {
          done: '已擷取截圖',
          pending: '正在擷取截圖',
          pendingAction: '正在擷取'
        },
        browser_type: {
          done: '已在頁面輸入',
          pending: '正在頁面輸入',
          pendingAction: '正在輸入'
        },
        clarify: {
          done: '已提問',
          pending: '正在提問',
          pendingAction: '正在提問'
        },
        cronjob: {
          done: 'Cron 工作',
          pending: '正在安排 Cron 工作',
          pendingAction: '正在安排'
        },
        edit_file: {
          done: '已編輯檔案',
          pending: '正在編輯檔案',
          pendingAction: '正在編輯'
        },
        execute_code: {
          done: '已執行程式碼',
          pending: '正在撰寫腳本',
          pendingAction: '正在撰寫腳本'
        },
        image_generate: {
          done: '已生成圖片',
          pending: '正在生成圖片',
          pendingAction: '正在生成'
        },
        list_files: {
          done: '已列出檔案',
          pending: '正在列出檔案',
          pendingAction: '正在列出'
        },
        manage_catalog: {
          done: '已管理目錄',
          pending: '正在管理目錄',
          pendingAction: '正在管理'
        },
        manage_connections: {
          done: '已管理連線',
          pending: '正在管理連線',
          pendingAction: '正在管理'
        },
        memory: {
          done: '已儲存至記憶',
          pending: '正在儲存至記憶',
          pendingAction: '正在儲存'
        },
        patch: {
          done: '已修補檔案',
          pending: '正在修補檔案',
          pendingAction: '正在修補'
        },
        process_manage: {
          done: '已管理處理程序',
          pending: '正在管理處理程序',
          pendingAction: '正在管理'
        },
        read_file: {
          done: '已讀取檔案',
          pending: '正在讀取檔案',
          pendingAction: '正在讀取'
        },
        search_files: {
          done: '已搜尋檔案',
          pending: '正在搜尋檔案',
          pendingAction: '正在搜尋'
        },
        session_search: {
          done: '已搜尋工作階段歷史',
          pending: '正在搜尋工作階段歷史',
          pendingAction: '正在搜尋'
        },
        skill_manage: {
          done: '已管理技能',
          pending: '正在管理技能',
          pendingAction: '正在管理'
        },
        skill_view: {
          done: '已載入技能',
          pending: '正在載入技能',
          pendingAction: '正在載入'
        },
        terminal: {
          done: '已執行指令',
          pending: '正在執行指令',
          pendingAction: '正在執行'
        },
        todo: {
          done: '已更新待辦',
          pending: '正在更新待辦',
          pendingAction: '正在更新'
        },
        tool_describe: {
          done: '已讀取工具詳情',
          pending: '正在讀取工具詳情',
          pendingAction: '正在讀取'
        },
        tool_search: {
          done: '已搜尋工具',
          pending: '正在搜尋工具',
          pendingAction: '正在搜尋'
        },
        vision_analyze: {
          done: '已分析圖片',
          pending: '正在分析圖片',
          pendingAction: '正在分析'
        },
        web_extract: {
          done: '已讀取網頁',
          pending: '正在讀取網頁',
          pendingAction: '正在讀取'
        },
        web_search: {
          done: '已搜尋網頁',
          pending: '正在搜尋網頁',
          pendingAction: '正在搜尋'
        },
        write_file: {
          done: '已編輯檔案',
          pending: '正在編輯檔案',
          pendingAction: '正在編輯'
        }
      },
      failedCalls: (count: number) => `${count} 次工具呼叫失敗`,
      skillActivity: {
        loading: '正在載入技能',
        loaded: '已載入技能',
        loadFailed: '技能載入失敗',
        readingResource: '正在讀取技能資源',
        readResource: '已讀取技能資源',
        resourceFailed: '技能資源讀取失敗',
        listing: '正在列出技能',
        listed: '已列出技能',
        listFailed: '技能清單取得失敗',
        unavailable: '技能結果無法使用'
      },
      resultUnavailable: '結果無法使用',
      resultInterrupted: '已中斷',
      connectorOutcome: {
        unknown: '結果不明',
        unknownDetail:
          '沒有收到回應，因此此動作可能已在應用程式中完成。如果它會變更應用程式中的內容，請先在應用程式中確認，再重試。'
      }
    }
  }
} satisfies Pick<TranslationOverrides, 'assistant'>
