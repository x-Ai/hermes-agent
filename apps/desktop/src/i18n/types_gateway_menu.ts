/** The statusbar gateway menu (shell): connection states, inference readiness and its actions. */
export interface GatewayMenuTranslations {
  gateway: string
  connected: string
  connecting: string
  offline: string
  closed: string
  error: string
  inferenceReady: string
  inferenceNotReady: string
  checkingInference: string
  disconnected: string
  reconnectGateway: string
  openSystem: string
  connection: (label: string) => string
  recentActivity: string
  viewAllLogs: string
  messagingPlatforms: string
  connectionLabel: string
  inferenceLabel: string
  machineStatus: (machine: string, status: string) => string
  address: string
  /** The machine name's tooltip on a Hermes Cloud machine. */
  cloudMachine: string
  deviceActions: (device: string) => string
  expandAgentsFor: (device: string) => string
  collapseAgentsFor: (device: string) => string
  openInSettings: string
  ordering: string
  troubleshootConnection: string
  viewActivity: string
  reconnectDevice: string
  checkAgain: string
  switchToMachine: string
  machineSettings: string
  restartTitle: string
  restartBody: string
}
