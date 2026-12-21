/**
 * Fee waterfall for the madgambit.io calculator.
 *
 * A line-for-line port of `splitFee` in verify/lib/gambit-game-math.ts (the code is the
 * implementation authority). verify/lib/site-fee-calc.test.ts runs both over a grid of inputs
 * and fails if they ever disagree, so the site cannot drift from the engine.
 *
 *   gross     = volume x 1.88%
 *   creator   = gross x creator rung            (creator-made markets only; 0 for platform-run)
 *   net       = gross - creator
 *   community = net x 28.8%
 *   protocol  = net - community
 */
export const FEE_BPS = 188;
export const COMMUNITY_SHARE_BPS = 2880;
/** Profit share, founder 2026-12-15: 28.8% for everyone, 40% for creators with a following of 25K+,
 *  60% for VIP seats and Triple 8 Golden Ticket holders (two separate grants). */
export const CREATOR_RUNGS = [
  { id: "platform", label: "Platform-run market", bps: 0 },
  { id: "user", label: "Creator-made, everyone (28.8%)", bps: 2880 },
  { id: "minor", label: "Creator-made, 25K+ following (40%)", bps: 4000 },
  { id: "vip", label: "Creator-made, VIP or Triple 8 (60%)", bps: 6000 },
];

const bpsToPct = (bps) => bps / 10_000;

export function splitFee(volume, creatorShareBps = 0) {
  const v = Number.isFinite(volume) && volume > 0 ? volume : 0;
  const grossFee = v * bpsToPct(FEE_BPS);
  const safeBps = Math.min(6000, Math.max(0, creatorShareBps));
  const creatorCut = grossFee * bpsToPct(safeBps);
  const platformNet = grossFee - creatorCut;
  const communityCut = platformNet * bpsToPct(COMMUNITY_SHARE_BPS);
  const protocolCut = platformNet - communityCut;
  return { grossFee, creatorCut, platformNet, communityCut, protocolCut };
}
