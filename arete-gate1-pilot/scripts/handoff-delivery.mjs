import {independentResult,verifierAccount} from './result.mjs';

export function priorHandoffResult(comments,handoff) {
  return comments.some(comment => independentResult(comment,handoff.id,null,handoff.created));
}

export async function missingDelivery(comments,handoff,now,legacyRunMatches) {
  if (!(now - Date.parse(handoff.created) >= 5 * 60_000) || priorHandoffResult(comments,handoff)) return false;
  const legacyRuns=new Set();
  for (const comment of comments) {
    if (comment.author?.accountId!==verifierAccount || Date.parse(comment.created)<Date.parse(handoff.created)) continue;
    const body=comment.body.replace(/<[^>]+>/g,'').trim();
    const start=/^Gate 1 testing started for handoff (\d+) \(/.exec(body);
    const recovery=/^Gate 1 recovery started for request \d+, original handoff (\d+)\./.exec(body);
    if ((start || recovery)?.[1]===String(handoff.id)) return false;
    const failure=/^Gate 1 execution failure (\d+)\/\d+\b/.exec(body);
    if (!failure) continue;
    const binding=/^Gate 1 execution failure \d+\/\d+ (?:for handoff |— Unsettled Gate 1 lifecycle for handoff )(\d+)\b/.exec(body);
    if (binding?.[1]===String(handoff.id)) return false;
    if (!binding) legacyRuns.add(failure[1]);
  }
  for (const run of legacyRuns) if (await legacyRunMatches(run)) return false;
  return true;
}
