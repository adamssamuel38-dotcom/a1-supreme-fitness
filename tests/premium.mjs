import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimate,reconcile} from '../lib/premium.ts';

const reading=(id,tenths,day,verified=true)=>({id,tenths,day,verified});
test('ignore repeats, regain, and manual readings; carry partial pounds',()=>{
 const r=estimate([reading('a',2000,0),reading('b',1985,7),reading('b',1985,7),
   reading('c',2000,10),reading('d',1985,15),reading('e',1900,17,false),reading('f',1980,20)]);
 assert.deepEqual(r,{pounds:2,earnedCents:200});
});
test('a tier reset changes only future rates, never earned rewards',()=>{
 const series=[reading('a',2000,0),reading('b',1950,14),reading('c',1900,28),reading('d',1890,35)];
 assert.equal(estimate(series).earnedCents,1100);
 assert.equal(estimate(series,true).earnedCents,1200);
 assert.equal(estimate([...series,reading('e',1880,56)],true).earnedCents,1300);
});
test('fees cannot back a hold; isolate member balances and replay safely',()=>{
 const fee={id:'1',member:'A',type:'fee',cents:1499};
 const funding={id:'2',member:'A1SF',type:'fund',cents:600};
 const hold={id:'3',member:'A',type:'reserve',cents:500};
 const payout={id:'4',member:'A',type:'pay',cents:400};
 assert.throws(()=>reconcile([fee,hold]),/funding/);
 assert.throws(()=>reconcile([funding,hold,{...payout,member:'B'}]),/balance/);
 assert.throws(()=>reconcile([funding,hold,{...hold,cents:400}]),/Conflicting/);
 const result=reconcile([fee,funding,hold,hold,payout,payout]);
 assert.equal(result.available,100);
 assert.equal(result.balances.get('A'),100);
 assert.equal(result.paid,400);
 assert.equal(result.fees,1499);
});