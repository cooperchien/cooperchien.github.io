import test from 'node:test';
import assert from 'node:assert/strict';
import {missingDelivery,priorHandoffResult} from '../scripts/handoff-delivery.mjs';
import {verifierAccount} from '../scripts/result.mjs';

const handoff={id:'42',created:'2026-12-01T00:00:00Z'};
const due=Date.parse(handoff.created)+300000;
const comment=body=>({id:'53',created:'2026-12-01T00:01:00Z',author:{accountId:verifierAccount},body});

test('a missed handoff becomes due at five minutes, once for the same discovery',async()=>{
  assert.equal(await missingDelivery([],handoff,due-1),false);
  assert.equal(await missingDelivery([],handoff,due),true);
  const start=comment('Gate 1 testing started for handoff 42 (run 101/1).');
  assert.equal(await missingDelivery([start],handoff,due),false);
  assert.equal(await missingDelivery([{...start,author:{accountId:'other'}}],handoff,due),true);
  assert.equal(await missingDelivery([comment('Gate 1 recovery started for request 71, original handoff 42.')],handoff,due),false);
  assert.equal(await missingDelivery([comment('Gate 1 execution failure 101/1 for handoff 42 — failed')],handoff,due),false);
});

test('a bound independent result prevents replay even if NewIssue is retained',async()=>{
  const result=comment('Gate 1 CONFIRMED for handoff 42\nSteps: Added 2 and 3\nExpected: 5\nObserved: 6\nhttps://github.com/cooperchien/arete-gate1-pilot/actions/runs/101');
  assert.equal(priorHandoffResult([result],handoff),true);
  assert.equal(await missingDelivery([result],handoff,due),false);
  assert.equal(await missingDelivery([result],{...handoff,id:'43'},due),true);
});

test('only a failure bound to this handoff suppresses missing delivery', async()=>{
  const old=comment('Gate 1 execution failure 101/1 — Unsettled Gate 1 lifecycle for handoff 41.');
  assert.equal(await missingDelivery([old],handoff,due),true);
  const legacy=comment('Gate 1 execution failure 101/1 — stopped');
  assert.equal(await missingDelivery([legacy],handoff,due,async run=>run==='101'),false);
  assert.equal(await missingDelivery([legacy],handoff,due,async()=>false),true);
});
