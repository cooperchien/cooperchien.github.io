import {withJira} from './jira-read.mjs';
import {admission, eligible} from './admission.mjs';

const [exe, cwd, mode, issue, requestId] = process.argv.slice(2);
const owner = '712020:bd34b80c-60b0-4a3b-b0ef-32f8e59ce600';
async function inspect(read, key) {
  const {fields} = await read('getJiraIssue', {issueIdOrKey:key,fields:['reporter','labels','status'],view:'full'});
  if (!eligible(fields) || !fields.labels.includes('QABlocked')) return;
  const comments = [];
  for (let startAt=0;;) {
    const page=await read('listJiraIssueComments',{issueIdOrKey:key,startAt,orderBy:'-created',view:'full'});
    comments.push(...page.comments);
    startAt+=page.comments.length;
    if (!page.comments.length || page.isLast || startAt>=page.total) break;
  }
  const plain=c=>String(c.body).replace(/<[^>]+>/g,'').trim();
  const trusted=c=>[owner,fields.reporter.accountId].includes(c.author?.accountId);
  const retry=comments.find(c=>trusted(c) && /^QA retry requested\.?$/i.test(plain(c)));
  if (!retry) return;
  // One request per failure. Repeated request comments before pickup coalesce.
  const marker='Gate 1 recovery started';
  const last=comments.find(c=>c.author?.accountId===owner &&
    (plain(c).startsWith(marker) || plain(c).startsWith('Gate 1 execution failure')));
  if (last && Date.parse(last.created)>=Date.parse(retry.created)) return;
  const handoff=comments.find(c=>/^Discovery complete\b/i.test(plain(c)) && c.author?.accountId===fields.reporter.accountId);
  if (!handoff || admission(fields,handoff) || Date.parse(handoff.created)>Date.parse(retry.created)) return;
  return {issue:key,handoff:String(handoff.id),request:String(retry.id)};
}
const result=await withJira(exe,cwd,async(read,post)=>{
  if (mode==='start') {
    const run=process.env.GITHUB_RUN_ID;
    const attempt=process.env.GITHUB_RUN_ATTEMPT;
    if (!/^KAN-[1-9]\d*$/.test(issue) || !/^\d+$/.test(requestId) || !/^\d+$/.test(run) || !/^\d+$/.test(attempt)) throw Error('Invalid progress receipt');
    const marker='Gate 1 testing started for handoff '+requestId+' (run '+run+'/'+attempt+').';
    const recent=await read('listJiraIssueComments',{issueIdOrKey:issue,orderBy:'-created',maxResults:25,view:'full'});
    if (!recent.comments.some(c=>c.author?.accountId===owner && c.body.includes(marker))) {
      await post(issue,marker+' https://github.com/cooperchien/arete-gate1-pilot/actions/runs/'+run);
    }
    return true;
  }
  if (mode==='claim') {
    const found=await inspect(read,issue);
    if (!found || found.request!==requestId || found.handoff!==process.env.ARETE_HANDOFF_ID) return false;
    const run=process.env.GITHUB_RUN_ID;
    if (!/^\d+$/.test(run)) throw Error('Invalid run ID');
    const receipt='Gate 1 recovery started for request '+requestId+', original handoff '+found.handoff+
      '. https://github.com/cooperchien/arete-gate1-pilot/actions/runs/'+run;
    await post(issue,receipt);
    return true;
  }
  if (mode!=='scan') throw Error('Unknown recovery operation');
  const pending=[];
  let nextPageToken;
  do {
    const pilot=process.env.GITHUB_REF==='refs/heads/production-v1' ? ' AND labels = "qa-pilot"' : '';
    const page=await read('searchJiraIssuesUsingJql',{jql:'project = KAN AND labels = NewIssue AND labels = QABlocked'+pilot+' ORDER BY key',fields:['labels'],maxResults:100,...(nextPageToken?{nextPageToken}:{})});
    for (const t of page.issues) {
      const record=await inspect(read,t.key);
      if (record) pending.push(record);
    }
    nextPageToken=page.nextPageToken;
  } while(nextPageToken);
  return pending;
});
console.log(JSON.stringify(result));
