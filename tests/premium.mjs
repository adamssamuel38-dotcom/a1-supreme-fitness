import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forecast,exampleForecast,reservePerCycle,estimate,reconcile,priceCents,payoutCents,rate} from '../lib/premium.ts';
const reading=(id,tenths,day,period=1,verified=true)=>({id,tenths,day,period,verified});
test('do not pay twice, carry fractional losses, ignore manual entries and stop at goal',()=>{
 const r=estimate([reading('a',2000,0),reading('b',1985,7),reading('b',1985,7),
 reading('c',2000,10),reading('d',1985,15),reading('e',1900,17,1,false),reading('f',1970,20)],1980);
 assert.deepEqual(r,{pounds:2,earnedCents:200});
});
test('cap monthly awards without paying the excess in a later month',()=>{
 const series=[reading('a',2000,0),reading('b',1950,14),reading('c',1890,28),reading('d',1880,35,2)];
 assert.equal(estimate(series,1600).earnedCents,1200);
 assert.equal(estimate([...series,reading('e',1870,56,2)],1600).earnedCents,1300);
 assert.equal(rate(50),5);
});
test('flat price, renewal and final payout',()=>{
 assert.deepEqual([1,2,3,4].map(n=>priceCents(n)),[1999,1999,1999,1999]);
 assert.throws(()=>priceCents(0),/Invalid payment/);
 assert.equal(payoutCents(900),0);
 assert.equal(payoutCents(900,true),900);
 assert.equal(payoutCents(1100),1100);
});
test('fees cannot back a hold; isolate member balances and replay safely',()=>{
 const fee={id:'1',member:'A',type:'fee',cents:1999};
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
 assert.equal(result.fees,1999);
});

test('three monthly cycles: pay once after rollover and no scale purchase', () => {
  const demo = exampleForecast('weekly', false);
  assert.deepEqual(demo.months.map(m => m.credit), [400,400,600]);
  assert.deepEqual(demo.months.map(m => m.due), [0,0,1400]);
  assert.equal(demo.fees,5997);
  assert.equal(demo.cost,4597);
  assert.equal(exampleForecast('flat',false).cost,5997);
  assert.equal(reservePerCycle,25000);
});
test('gap resets only the tier; cancellation settles the remaining cents once', () => {
  assert.equal(exampleForecast('gap',false).paid,1200);
  const r = [reading('a',2000,0),reading('b',1960,14)];
  const open = forecast(r,1800,false);
  assert.equal(open.balance,400);
  assert.equal(exampleForecast("small",true).cost,5597);
  assert.equal(open.paid,0);
  const closed = forecast(r,1800,true);
  assert.equal(closed.balance,0);
  assert.deepEqual(closed.months.map(m => m.due),[0,0,400]);
  assert.throws(() => forecast([reading('a',2000,90,4)],1800,true), /Outside pilot/);
});
