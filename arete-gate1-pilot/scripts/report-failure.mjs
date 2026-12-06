import {withJira} from './jira-read.mjs';
import {eligible} from './admission.mjs';
import {independentResult} from './result.mjs';
const [exe,cwd]=process.argv.slice(2);
const issue=process.env.ARETE_ISSUE_KEY;
const run=process.env.GITHUB_RUN_ID;
const attempt=process.env.GITHUB_RUN_ATTEMPT;
const handoff=process.env.ARETE_HANDOFF_ID;
if(!/^[1-9]\d*$/.test(handoff) || !/^KAN-[1-9]\d*$/.test(issue)||!/^\d+$/.test(run)||!/^\d+$/.test(attempt))throw Error('Invalid failure identity');
const marker='Gate 1 execution failure '+run+'/'+attempt;
await withJira(exe,cwd,async(read,post)=>{
  const args={issueIdOrKey:issue,maxResults:20,orderBy:'-created',view:'full'};
  const comments=async()=>(await read('listJiraIssueComments',args)).comments;
  const ticket=await read('getJiraIssue',{issueIdOrKey:issue,fields:['labels','status','attachment'],view:'full'});
  const recent=await comments();
  if(recent.some(c=>c.body.includes(marker)))return;
  const fields=ticket.fields;
  if(!eligible(fields) && !fields.labels.includes('NewIssue') && !fields.labels.includes('QABlocked') &&
     recent.some(c=>independentResult(c,process.env.ARETE_HANDOFF_ID,run) ||
       (new RegExp('/runs/'+run+'\\b').test(c.body) && /verdict|confirmed|false positive|inconclusive/i.test(c.body) &&
         (fields.attachment ?? []).some(a=>a.author?.accountId===c.author?.accountId && a.size>0)))){
    console.warn('Jira already records a disposition and verifier evidence; review the failed step.');
    return;
  }
  const detail=process.env.ARETE_FAILURE_DETAIL || 'The GitHub job failed before successful completion was recorded.';
  await post(issue,marker+' for handoff '+handoff+' — '+new Date().toISOString()+'. '+detail+' See the failed step in https://github.com/cooperchien/arete-gate1-pilot/actions/runs/'+run+'/attempts/'+attempt+'.');
  if(!(await comments()).some(c=>c.body.includes(marker)))throw Error('Failure comment readback missing');
});
