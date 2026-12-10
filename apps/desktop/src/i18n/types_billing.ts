// In-thread billing notices and the out-of-credits overlay.
export interface BillingTranslations {
  freePlanLimit: {
    title: string
    body: (time: string | null) => string
    status: (time: string | null) => string
    viewPlans: string
    sendWhenResets: string
    sendsAt: (time: string) => string
    welcomeBack: string
    sendPrompt: string
  }
  billingBlock: {
    titleNous: string
    titleProvider: (provider: string) => string
    fallbackMessage: string
    /** Title label for the bare `custom` route, which the backend title-cases from its slug. */
    customProvider: string
    /** Stands in for the model when the failed route reported none. */
    selectedModel: string
    /** agent/conversation_loop.py::_billing_or_entitlement_message first lines, re-worded from the block's fields. */
    providerExhausted: (provider: string, model: string) => string
    subscriptionExhausted: (provider: string, model: string) => string
    subscriptionMaybeExhausted: (provider: string, model: string) => string
    openBilling: string
    addCredits: string
    dismiss: string
  }
}
