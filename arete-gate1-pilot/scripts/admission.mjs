export const lifecycle = ['NewIssue','AIVerified','QAReady','QAReview','QAPassed','QAReopened','QAUnverified'];
export function eligible(fields) {
  return fields.labels.includes('NewIssue');
}
export function admission(fields, comment) {
  if (!eligible(fields)) return 'Ticket has already left Gate 1';
  if (!comment || !/^Discovery complete\b/i.test(comment.body.replace(/^<p>/i,'').trim()) ||
      !fields.reporter?.accountId || fields.reporter.accountId !== comment.author?.accountId)
    throw Error('Missing attributable discovery handoff');
  return '';
}
