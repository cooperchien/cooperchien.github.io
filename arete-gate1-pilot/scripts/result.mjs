// The dedicated runner writes through the project's existing authenticated Jira account.
export const verifierAccount = '712020:bd34b80c-60b0-4a3b-b0ef-32f8e59ce600';

export function independentResult(comment, handoffId, runId, afterTime) {
  if (!comment || comment.author?.accountId !== verifierAccount || String(comment.id) === String(handoffId)) return '';
  const created = Date.parse(comment.created);
  if (!Number.isFinite(created) || (afterTime && !(created >= Date.parse(afterTime)))) return '';
  const body = String(comment.body).replace(/<br\s*\/?\s*>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/\*\*/g, '');
  const links = [...String(comment.body).matchAll(/https:\/\/github\.com\/cooperchien\/arete-gate1-pilot\/actions\/runs\/(\d+)\b/g)];
  if (!links.some(match => !runId || match[1] === String(runId))) return '';
  const marker = /^Gate 1 (CONFIRMED|FALSE_POSITIVE|INCONCLUSIVE|DUPLICATE) for handoff ([1-9]\d*)\.?[ \t]*$/im.exec(body);
  if (!marker || marker[2] !== String(handoffId)) return '';
  for (const field of ['Steps', 'Expected', 'Observed']) {
    if (!new RegExp('^' + field + ':[ \\t]*\\S[^\\r\\n]*', 'im').test(body)) return '';
  }
  return marker[1].toUpperCase();
}
