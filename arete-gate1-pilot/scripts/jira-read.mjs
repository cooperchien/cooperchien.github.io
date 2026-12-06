import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';

const site='agentichero.atlassian.net';
const reads=new Set(['getJiraIssue','listJiraIssueComments','searchJiraIssuesUsingJql']);

// Use the signed-in Codex connector. This adapter performs deterministic Jira operations and
// never answers an approval request on the user's behalf.
export async function withJira(executable,cwd,operation) {
    const keep=/^(PATH|SYSTEMROOT|WINDIR|COMSPEC|USERPROFILE|HOME|APPDATA|LOCALAPPDATA|TEMP|TMP|PATHEXT|PROGRAMFILES|PROGRAMFILES\(X86\)|PROGRAMDATA)$/i;
    const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>keep.test(name)));
    const child=spawn(executable,['app-server','--listen','stdio://'],{cwd,env,windowsHide:true,stdio:['pipe','pipe','ignore']});
    let next=0;
    const pending=new Map();
    function abort(reason) {
        for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}
        pending.clear();
    }
    child.on('error',()=>abort('Jira adapter unavailable'));
    child.on('exit',()=>abort('Jira adapter exited'));
    child.stdin.on('error',()=>abort('Jira adapter disconnected'));
    const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
    const lines=createInterface({input:child.stdout});
    lines.on('line',line=>{
        let x;try{x=JSON.parse(line);}catch{return;}
        if(x.method && x.id!=null) {
            send({id:x.id,error:{code:-32601,message:'Unattended approvals are not accepted'}});
            abort('Native platform interaction required');return;
        }
        const p=pending.get(x.id);if(!p)return;
        clearTimeout(p.timer);pending.delete(x.id);
        if(x.error)p.reject(Error('Native method '+p.method+' rejected ('+x.error.code+'): '+String(x.error.message).slice(0,180)));
        else p.resolve(x.result);
    });
    function rpc(method,params) {
        const id=++next;
        return new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>{pending.delete(id);reject(Error('Timed out: '+method));},45000);
            pending.set(id,{resolve,reject,timer,method});send({method,id,params});
        });
    }
    try {
        await rpc('initialize',{clientInfo:{name:'arete_gate1',title:'Arete Gate 1 readback',version:'1.1'},capabilities:{experimentalApi:true}});
        send({method:'initialized'});
        const result=await rpc('thread/start',{cwd,ephemeral:true,sandbox:'read-only',approvalPolicy:'on-request'});
        const threadId=result.thread.id;
        const direct=async(tool,args)=>{
            const ans=await rpc('mcpServer/tool/call',{threadId,server:'codex_apps',tool:'atlassian.'+tool,arguments:{...args,cloudId:site}});
            if(ans.isError)throw Error('Authenticated Jira read unavailable: '+tool);
            const block=ans.content.find(b=>b.type==='text' && b.text.startsWith('{'));
            if(!block)throw Error('Missing Jira data');
            const data=JSON.parse(block.text).data;
            if(!data)throw Error('Invalid Jira read');
            return data;
        };
        const read=(tool,args)=>{
            if(!reads.has(tool))throw Error('Unsupported registration read');
            return direct(tool,args);
        };
        const reportFailure=(issueIdOrKey,commentBody)=>direct('addOrEditJiraIssueComment',{issueIdOrKey,commentBody});
        return await operation(read,reportFailure);
    } finally {lines.close();child.stdin.end();child.kill();}
}


