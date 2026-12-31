import {billingCycles,validPlan,setPlan,paidThrough} from '../supabase/functions/payment-sandbox/payment-policy.ts';
import assert from 'node:assert/strict';
setPlan('P-test');
const plan={id:'P-test',status:'ACTIVE',billing_cycles:billingCycles,payment_preferences:{auto_bill_outstanding:false}};
assert.ok(validPlan(plan));
assert.ok(!validPlan({...plan,billing_cycles:billingCycles.slice(1)}));
assert.ok(!validPlan({...plan,taxes:{percentage:'1'}}));
const binding={subscription_id:'I-test',request_id:'member-test'};
const time='2026-01-31T12:00:00Z';
const now=Date.parse(time)+1000;
function check(intro,regular,value,status='COMPLETED',overrides={},currency_code='USD'){
 const amount={currency_code,value};
 const sub={id:'I-test',custom_id:'member-test',plan_id:'P-test',status:'ACTIVE',billing_info:{
  last_payment:{time,amount},cycle_executions:[{sequence:1,tenure_type:'TRIAL',cycles_completed:intro},{sequence:2,tenure_type:'REGULAR',cycles_completed:regular}]},...overrides};
 const tx={time,id:'sale',status,amount_with_breakdown:{gross_amount:amount}};
 return paidThrough(sub,[tx],binding,now);
}
const until=Date.parse('2026-02-28T12:00:00Z');
for(const i of [1,2,3])assert.equal(check(i,0,'14.99'),until);
assert.equal(check(3,1,'19.99'),until);
assert.equal(check(3,1,'14.99'),null);
assert.equal(check(1,0,'19.99'),null);
assert.equal(check(1,0,'14.99','PENDING'),null);
assert.equal(check(1,0,'14.99','REFUNDED'),null);
assert.equal(check(1,0,'14.99','COMPLETED',{custom_id:'wrong'}),null);
assert.equal(check(1,0,'14.99','COMPLETED',{plan_overridden:true}),null);
assert.equal(check(1,0,'14.99','COMPLETED',{},'EUR'),null);
assert.equal(check(0,0,'14.99'),null);
