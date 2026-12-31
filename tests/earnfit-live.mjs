import {billingCycles,validPlan,PAYPAL_PLAN_ID,paidThrough} from '../supabase/functions/earnfit-billing/payment-policy.ts';
import assert from 'node:assert/strict';
assert.equal(PAYPAL_PLAN_ID,'P-82A993661R953534BNM3M3EA');
const plan={id:PAYPAL_PLAN_ID,status:'ACTIVE',billing_cycles:billingCycles,payment_preferences:{auto_bill_outstanding:false,payment_failure_threshold:2}};
assert.ok(validPlan(plan));
assert.ok(!validPlan({...plan,billing_cycles:billingCycles.slice(1)}));
assert.ok(!validPlan({...plan,taxes:{percentage:'1'}}));
const binding={subscription_id:'I-test',request_id:'member-test'};
const time='2026-01-31T12:00:00Z';
const now=Date.parse(time)+1000;
function check(regular,value,status='COMPLETED',overrides={},currency_code='USD'){
 const amount={currency_code,value};
 const sub={id:'I-test',custom_id:'member-test',plan_id:PAYPAL_PLAN_ID,status:'ACTIVE',billing_info:{
  last_payment:{time,amount},cycle_executions:[{sequence:1,tenure_type:'REGULAR',cycles_completed:regular}]},...overrides};
 const tx={time,id:'sale',status,amount_with_breakdown:{gross_amount:amount}};
 return paidThrough(sub,[tx],binding,now);
}
const until=Date.parse('2026-02-28T12:00:00Z');
for(const i of [1,2,3,4,12])assert.equal(check(i,'19.99'),until);
assert.equal(check(1,'14.99'),null);
assert.equal(check(1,'19.99','PENDING'),null);
assert.equal(check(1,'19.99','REFUNDED'),null);
assert.equal(check(1,'19.99','COMPLETED',{custom_id:'wrong'}),null);
assert.equal(check(1,'19.99','COMPLETED',{plan_overridden:true}),null);
assert.equal(check(1,'19.99','COMPLETED',{},'EUR'),null);
assert.equal(check(0,'19.99'),null);
assert.ok(!validPlan({...plan,billing_cycles:[{...billingCycles[0],total_cycles:3}]}));
assert.ok(!validPlan({...plan,billing_cycles:[{...billingCycles[0],tenure_type:'TRIAL'}]}));

assert.ok(!validPlan({...plan,id:'old-plan'}));
assert.ok(!validPlan({...plan,payment_preferences:{auto_bill_outstanding:true,payment_failure_threshold:2}}));
assert.equal(check(1,'19.99','COMPLETED',{status:'APPROVAL_PENDING'}),null);
assert.equal(check(1,'19.99','COMPLETED',{plan_id:'old-plan'}),null);
