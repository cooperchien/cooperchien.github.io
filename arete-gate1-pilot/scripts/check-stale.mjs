import {missingDelivery,priorHandoffResult} from './handoff-delivery.mjs';
import {withJira} from './jira-read.mjs';
import {admission,eligible} from './admission.mjs';

// The live site already contains historical pilot handoffs. Monitor the rollout forward.
const firstHandoff = Date.parse('2026-12-02T01:35:33Z');
const [exe,cwd,mode='inspect']=process.argv.slice(2);
const live=['report','reconcile'].includes(mode) && process.env.GITHUB_REF==='refs/heads/main';
const token=process.env.GH_JOB_TOKEN;
const repo='cooperchien/arete-gate1-pilot';
async function legacyRunMatches(run,key,id) {
  const response=await fetch('https://api.github.com/repos/'+repo+'/actions/runs/'+run,{
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}
  });
  if (response.status===404) {
    console.warn('::warning::'+key+' handoff '+id+' requires reconciliation of unavailable legacy run '+run);
    return true;
  }
  if (!response.ok) throw Error('Cannot reconcile legacy Gate 1 failure '+run+' (HTTP '+response.status+')');
  const record=await response.json();
  return record.display_title==='Gate 1 · '+key+' · handoff '+id;
}
async function hasActiveHandoff(key,id) {
  for (const status of ['queued','in_progress','waiting','pending','requested']) {
    for(let page=1;;page++) {
      const url=new URL('https://api.github.com/repos/'+repo+'/actions/workflows/gate1.yml/runs');
      url.search=new URLSearchParams({branch:'main',status,page:String(page),per_page:'100'});
      const response=await fetch(url,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
      if (!response.ok) throw Error('GitHub run lookup HTTP '+response.status);
      const {workflow_runs:runs}=await response.json();
      if (runs.some(r=>r.display_title==='Gate 1 · '+key+' · handoff '+id)) return true;
      if (runs.length<100) break;
    }
  }
  return false;
}
await withJira(exe,cwd,async(read,post)=>{
  const missing=[];
  let nextPageToken, examined=0, stale=0;
  do {
    const page=await read('searchJiraIssuesUsingJql',{jql:'project = KAN AND labels = NewIssue AND labels != QABlocked AND updated >= "2026-12-01" ORDER BY key',fields:['labels','status','reporter'],view:'full',maxResults:100,...(nextPageToken?{nextPageToken}:{})});
    for (const issue of page.issues) {
      const fields=issue.fields;
      if (!eligible(fields)) continue;
      const comments=[];
      for(let startAt=0;;) {
        const cp=await read('listJiraIssueComments',{issueIdOrKey:issue.key,startAt,orderBy:'-created',view:'full'});
        comments.push(...cp.comments);
        startAt+=cp.comments.length;
        if (!cp.comments.length || cp.isLast || startAt>=cp.total || Date.parse(cp.comments.at(-1).created)<firstHandoff) break;
      }
      const handoff=comments.find(c=>/^Discovery complete\b/i.test(c.body.replace(/^<p>/i,'').trim()) && c.author?.accountId===fields.reporter?.accountId);
      if (!handoff || Date.parse(handoff.created)<firstHandoff || admission(fields,handoff)) continue;
      examined++;
      if (priorHandoffResult(comments,handoff)) continue;
      if (mode === 'reconcile' && await missingDelivery(comments,handoff,Date.now(),run=>legacyRunMatches(run,issue.key,handoff.id))) {
        if (!await hasActiveHandoff(issue.key,String(handoff.id))) {
          missing.push({issue:issue.key,handoff:String(handoff.id),request:''});
        }
        continue;
      }
      if (Date.now()-Date.parse(handoff.created)<90*60*1000) continue;
      const marker='Unsettled Gate 1 lifecycle for handoff '+handoff.id+'.';
      if (comments.some(c=>c.body.includes(marker) && c.author?.accountId==='712020:bd34b80c-60b0-4a3b-b0ef-32f8e59ce600')) continue;
      if (await hasActiveHandoff(issue.key,String(handoff.id))) continue;
      stale++;
      console.error(issue.key+' '+marker);
      if (live) {
        const current=await read('getJiraIssue',{issueIdOrKey:issue.key,fields:['status','labels'],view:'full'});
        if (!eligible(current.fields) || current.fields.labels.includes('QABlocked')) continue;
        await post(issue.key,'Gate 1 execution failure '+process.env.GITHUB_RUN_ID+'/'+process.env.GITHUB_RUN_ATTEMPT+' — '+marker+' Jira still shows NewIssue after 90 minutes and GitHub shows no active discovery job. Reconcile any partial evidence, then request recovery here. https://github.com/'+repo+'/actions/runs/'+process.env.GITHUB_RUN_ID);
      }
    }
    nextPageToken=page.nextPageToken;
  } while(nextPageToken);
  console.log(JSON.stringify(mode === 'reconcile' ? missing : {examined,stale,mode:live?'report':'inspect'}));
});
