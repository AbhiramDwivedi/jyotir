/**
 * Sign-level dignity for varga charts (D7, D9, D10), where only the varga sign is
 * known and degrees inside it mean nothing. Built from the engine's tables so
 * the D1 and varga readings share one source:
 * exaltation sign -> exalted; its 7th -> debilitated; moolatrikona sign ->
 * moolatrikona; a sign the graha rules -> own; otherwise the natural
 * relationship to the sign lord. The degree ranges that split a D1 sign
 * (Moon in Taurus, Mercury in Virgo, the moolatrikona spans) do not apply:
 * the exaltation reading wins where a sign is both. Nodes: exalted,
 * debilitated or 'none', per the profile's node exaltation.
 */
import {
  MOOLATRIKONA,
  NORTH_INDIAN_V1,
  SIGN_LORDS,
  exaltationSign,
  isNode,
  relationship,
} from '@jyotir/engine';
import type { ConventionProfile, DignityState, Graha, SignIndex } from '@jyotir/engine';

export function signDignity(
  g: Graha,
  sign: SignIndex,
  profile: ConventionProfile = NORTH_INDIAN_V1,
): DignityState {
  const ex = exaltationSign(g, profile);
  if (sign === ex) return 'exalted';
  if (sign === (ex + 6) % 12) return 'debilitated';
  if (isNode(g)) return 'none';
  if (MOOLATRIKONA[g].sign === sign) return 'moolatrikona';
  const lord = SIGN_LORDS[sign] ?? g;
  if (lord === g) return 'own';
  return relationship(g, lord);
}
