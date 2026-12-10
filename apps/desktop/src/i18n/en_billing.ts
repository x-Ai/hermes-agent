import type { BillingTranslations } from './types_billing'

// Billing copy shared by the thread and composer, spread into en.ts.
export const enBilling: BillingTranslations = {
  freePlanLimit: {
    title: "You've reached the free limit",
    body: time =>
      (time ? `Your free usage resets at ${time}. ` : '') +
      'Plans start at $20/month with included usage on any model and Hermes in the cloud that keeps working when your computer is off.',
    status: time => (time ? `Free limit reached · Resets at ${time}` : 'Free limit reached'),
    viewPlans: 'View plans',
    sendWhenResets: 'Send when it resets',
    sendsAt: time => `Sends at ${time}`,
    welcomeBack: 'Welcome back! Would you like me to send your previous prompt?',
    sendPrompt: 'Send previous prompt'
  },
  billingBlock: {
    titleNous: 'Out of Nous credits',
    titleProvider: provider => `Out of credits — ${provider}`,
    fallbackMessage: 'Your account is out of credits. Add credits to keep going.',
    customProvider: 'Custom endpoint',
    selectedModel: 'the selected model',
    providerExhausted: (provider, model) =>
      `${provider} reported that billing, credits, or account entitlement is exhausted for ${model}.`,
    subscriptionExhausted: (provider, model) =>
      `${provider} reported that your Claude subscription usage is exhausted for ${model} (included quota + extra-usage credits).`,
    subscriptionMaybeExhausted: (provider, model) =>
      `${provider} reported that your Claude subscription usage may be exhausted for ${model} (included quota + extra-usage credits) — but this specific error is not proof of a billing problem.`,
    openBilling: 'Open billing',
    addCredits: 'Add credits',
    dismiss: 'Dismiss'
  }
}
