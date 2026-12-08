/**
 * The gateway client's transport errors ("Hermes gateway connection closed", with a relay close detail
 * such as "(code 4514: gateway_lost)", and "Hermes gateway is not connected") keep main's English:
 * retry paths match that text (isGatewayTransportError, the project-tree read). A surface that shows
 * one to the user, a toast or a refused send's error card, reads the offline sentence in the UI language.
 * Each arrives bare or after a caller's "…: " prefix.
 */
const TRANSPORT_LOSS = /(?:^|:\s+)Hermes gateway (?:connection closed|is not connected)\b/

export function isGatewayTransportLoss(text: string): boolean {
  return TRANSPORT_LOSS.test(text.trim())
}
