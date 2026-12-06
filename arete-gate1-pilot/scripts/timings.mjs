const [created,finished]=process.argv.slice(2);
const times={handoff:created,dispatch:process.env.ARETE_DISPATCHED_AT,queued:process.env.ARETE_QUEUED_AT,started:process.env.ARETE_RUNNER_STARTED,result:finished};
const seconds=(a,b)=>Math.round((Date.parse(times[b])-Date.parse(times[a]))/1000);
console.log(JSON.stringify({times,queueSeconds:seconds('queued','started'),turnaroundSeconds:seconds('handoff','result')}));
if(Object.values(times).some(t=>!Number.isFinite(Date.parse(t))))console.warn('Warning: partial timing data');
