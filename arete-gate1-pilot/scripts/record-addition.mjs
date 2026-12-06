import {withJira} from './jira-read.mjs';
const [exe,cwd,issue,handoff,hash,result,runUrl] = process.argv.slice(2);
const marker = 'AreteForge Gate 1 CONFIRMED '+handoff+' sha256='+hash+' result='+result;
await withJira(exe,cwd,async (read,post) => {
  const receipt = await post(issue, marker+'\nSimulation evidence. '+runUrl);
  if (!receipt.commentId || !receipt.body?.includes(marker)) throw Error('Missing saved AreteForge receipt');
});
