import {withJira} from './jira-read.mjs';
import {admission} from './admission.mjs';
import {isAddition, revision} from './addition-simulation.mjs';
import {independentResult} from './result.mjs';
const [exe,cwd,issue,id,resultId]=process.argv.slice(2);
const snapshot=await withJira(exe,cwd,async read=>{
  const ticket=await read('getJiraIssue',{issueIdOrKey:issue,fields:['status','labels','reporter','assignee','attachment','issuelinks','comment'],view:'full'});
  if(ticket.key!==issue)throw Error('Jira returned a different ticket');
  const comments=ticket.fields.comment.comments;
  const lookup=async commentId=>{
    const embedded=comments.find(c=>String(c.id)===commentId);
    if(embedded || comments.length>=ticket.fields.comment.total)return embedded;
    for(let startAt=0;;){
      const page=await read('listJiraIssueComments',{issueIdOrKey:issue,startAt,view:'full',orderBy:'-created'});
      const match=page.comments.find(c=>String(c.id)===commentId);
      startAt+=page.comments.length;
      if(match || !page.comments.length || page.isLast || startAt>=page.total)return match;
    }
  };
  const handoff=await lookup(id);
  const result=resultId ? await lookup(resultId) : null;
  const fields=ticket.fields;
  let skip=resultId?'':admission(fields,handoff);
  // Prior to KAN-38/12169 a completed duplicate retained NewIssue. Reusing its
  // original handoff must not create a second independent verdict.
  if (!resultId && !skip && fields.issuelinks?.some(l=>l.type?.name==='Duplicate' && l.outwardIssue?.key)) {
    for(let startAt=0;;) {
      const page=await read('listJiraIssueComments',{issueIdOrKey:issue,startAt,view:'full',orderBy:'-created'});
      const settled=page.comments.some(c=>independentResult(c,id,null,handoff.created)==='DUPLICATE' ||
        (c.author?.accountId !== fields.reporter?.accountId &&
        Date.parse(c.created)>=Date.parse(handoff.created) && /\bduplicate\b/i.test(c.body) &&
        c.body.includes('github.com/cooperchien/arete-gate1-pilot/actions/runs/') &&
        new RegExp('\\b'+id+'\\b').test(c.body) &&
        (fields.attachment ?? []).some(a=>a.size>0 && a.author?.accountId===c.author?.accountId &&
          Date.parse(a.created)>=Date.parse(handoff.created))));
      if(settled){skip='Existing evidence-backed duplicate receipt for this handoff';break;}
      startAt+=page.comments.length;
      if(!page.comments.length || page.isLast || startAt>=page.total)break;
    }
  }
  if (!resultId && !skip) {
    // Read every page before replaying a handoff, including results retained with NewIssue.
    for (let startAt=0;;) {
      const page=await read('listJiraIssueComments',{issueIdOrKey:issue,startAt,view:'full',orderBy:'-created'});
      if (page.comments.some(c=>independentResult(c,id,null,handoff.created))) {
        skip='Independent result already recorded for this handoff; reconcile its disposition before repeating QA';
        break;
      }
      startAt+=page.comments.length;
      if (!page.comments.length || page.isLast || startAt>=page.total) break;
    }
  }
  const addition = !skip && !resultId && isAddition(fields.labels, handoff) ? revision(handoff) : null;
  return {skip,addition,status:fields.status.name,labels:fields.labels,
    assignee:fields.assignee?.accountId||'',attachments:(fields.attachment ?? []).map(a=>({id:String(a.id),size:a.size,author:a.author?.accountId})),
    duplicate:fields.issuelinks?.some(l=>l.type?.name==='Duplicate' && /^KAN-[1-9]\d*$/.test(l.outwardIssue?.key) && l.outwardIssue.key !== issue),
    verifiedVerdict:independentResult(result,id,process.env.GITHUB_RUN_ID,handoff?.created),
    created:handoff?.created,result:result && {id:String(result.id),body:result.body,author:result.author?.accountId,created:result.created}};
});
console.log(JSON.stringify(snapshot));
