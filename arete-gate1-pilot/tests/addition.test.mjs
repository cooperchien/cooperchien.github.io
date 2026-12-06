import test from 'node:test';
import assert from 'node:assert/strict';
import {additionDeployment,isAddition,revision} from '../scripts/addition-simulation.mjs';
import {checkAddition} from '../scripts/check-addition.mjs';

const source = {id:'101',author:{accountId:'muse'},body:'Discovery complete.\nAddition offset: -1'};
const delivery = {id:'102',body:'Engineering fix submitted.\nOriginal handoff: 101\nAddition offset: 0'};
const attestation = {author:{accountId:'verifier'},body:'AreteForge Gate 1 CONFIRMED 101 sha256='+revision(source).hash+' result=108'};
test('selects only the addition simulation and binds two attributable revisions', () => {
  assert.equal(isAddition(['NewIssue','qa-pilot'],source),true);
  assert.equal(isAddition(['qa-pilot','simulation','addition-fixture'],source),true);
  assert.equal(isAddition(['qa-pilot'],{body:'Discovery complete.'}),false);
  assert.equal(isAddition(['NewIssue'],source),false);
  assert.throws(()=>additionDeployment(delivery,[source],'other'));
  assert.throws(()=>additionDeployment(delivery,[],'muse'));
  assert.throws(()=>revision({...source,body:source.body+'\nAddition offset: 0'}));
  assert.notEqual(revision(source).hash,revision(delivery).hash);
  assert.throws(()=>additionDeployment(delivery,[source],'muse','verifier'));
  assert.throws(()=>additionDeployment(delivery,[{...source,body:source.body.replace('-1','-2')},attestation],'muse','verifier'));
});
test('fresh Chromium independently executes the original and corrected revisions', async () => {
  const routes = additionDeployment(delivery,[source,attestation],'muse','verifier');
  for (const [url,expected] of [[routes.original,['4','-1','0']],[routes.target,['5','0','1']]]) {
    const observations = await checkAddition(url);
    console.log(JSON.stringify(observations));
    assert.deepEqual(observations.map(c=>c.actual),expected);
  }
});
