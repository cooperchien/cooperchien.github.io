import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const page = new URL('../fixtures/gate2/addition.html', import.meta.url);
export const additionCases = 'Test 2 + 3, 0 + 0 and -2 + 3. Record each input, expected sum (5, 0, 1 respectively) and actual output. A FIXED verdict requires all three matches on the submitted revision.';

export function isAddition(labels, comment) {
  return labels.includes('qa-pilot') && /^Addition offset:/m.test(comment.body.replace(/<[^>]+>/g, '\n'));
}

export function revision(comment) {
  const matches = [...comment.body.replace(/<[^>]+>/g, '\n').matchAll(/^Addition offset: (-?\d{1,3})[ \t]*\r?$/gm)];
  if (matches.length !== 1) throw Error('Expected one Addition offset line in Jira revision '+comment.id);
  const url = new URL(page);
  url.searchParams.set('offset', matches[0][1]);
  const hash = createHash('sha256').update(readFileSync(page,'utf8').replace(/\r\n/g,'\n')).update('\n'+matches[0][0].trim()).digest('hex');
  return {url:url.href, id:String(comment.id), hash};
}

export function additionDeployment(submission, comments, reporter, verifier) {
  const ids = [...submission.body.replace(/<[^>]+>/g,'\n').matchAll(/^Original handoff: (\d+)[ \t]*\r?$/gm)];
  if (ids.length !== 1) throw Error('Supply one original Gate 1 discovery comment ID');
  const source = comments.find(c => String(c.id) === ids[0][1] && c.author?.accountId === reporter);
  if (!source || !/^Discovery complete\b/.test(source.body.replace(/<[^>]+>/g,'').trim())) throw Error('Original attributable handoff missing');
  const original = revision(source), target = revision(submission);
  const marker = 'AreteForge Gate 1 CONFIRMED '+original.id+' sha256='+original.hash+' result=';
  if (!comments.some(c => c.author?.accountId === verifier && c.body.replace(/<[^>]+>/g,'').trim().startsWith(marker))) {
    throw Error('Original revision does not match independently confirmed Gate 1 evidence');
  }
  if (submission.updated && submission.created && Date.parse(submission.updated) !== Date.parse(submission.created)) {
    throw Error('Engineering submission edited; supply the new revision in a new comment');
  }
  return {original:original.url,target:target.url,instructions:additionCases+' Original Jira revision '+original.id+' SHA256 '+original.hash+'; submitted revision '+target.id+' SHA256 '+target.hash+'.'};
}
