import test from 'node:test';
import assert from 'node:assert/strict';
import {admission} from '../scripts/admission.mjs';
import {independentResult,verifierAccount} from '../scripts/result.mjs';
const fields={status:{name:'To Do'},labels:['NewIssue','QABlocked'],reporter:{accountId:'a'}};
const handoff={body:'Discovery complete.',author:{accountId:'a'}};
test('eligible recovery',()=>assert.equal(admission(fields,handoff),''));
test('an attributable handoff with no attachments is eligible',()=>{
  assert.equal(admission({...fields,attachment:[]},handoff),'');
});
test('settled lifecycle skips',()=>assert.ok(admission({...fields,labels:['AIVerified']},handoff)));
test('different author and recursive comment rejected',()=>{
  assert.throws(()=>admission(fields,{...handoff,author:{accountId:'b'}}));
  assert.throws(()=>admission(fields,{...handoff,body:'Gate 1 execution failure'}));
});
test('text-only completion must be attributable and bind the verdict, observations, handoff and exact run',()=>{
  const result={id:'303',author:{accountId:verifierAccount},created:'2026-12-02T20:08:00Z',
    body:'Gate 1 CONFIRMED for handoff 278\nSteps: Pressed Add.\nExpected: 5\nObserved: 4\nhttps://github.com/cooperchien/arete-gate1-pilot/actions/runs/991'};
  const validate=(comment)=>independentResult(comment,'278','991','2026-12-02T20:05:00Z');
  assert.equal(validate(result),'CONFIRMED');
  for (const record of [
    {...result,id:'278'}, {...result,author:{accountId:'someone-else'}}, {...result,created:'2026-12-02T20:04:00Z'},
    {...result,body:result.body.replace('Observed: 4','Observed: ')},
    {...result,body:result.body.replace('handoff 278','handoff 2781')},
    {...result,body:result.body.replace('/runs/991','/runs/9910')},
    {...result,body:'Gate 1 testing started for handoff 278'}]) {
    assert.equal(validate(record),'');
  }
});

test('NewIssue in another status with existing lifecycle labels is eligible', () => {
  assert.equal(admission({...fields,status:{name:'In Review'},labels:['QAReady','NewIssue']},handoff),'');
});
