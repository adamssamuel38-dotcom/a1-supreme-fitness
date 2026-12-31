export let PAYPAL_PLAN_ID='';
export const PAYPAL_CLIENT_ID=typeof Deno==='undefined'?'':Deno.env.get('PAYPAL_SANDBOX_CLIENT_ID')||'';
export function setPlan(id:string){PAYPAL_PLAN_ID=id;}
export const billingCycles=[
 {frequency:{interval_unit:'MONTH',interval_count:1},tenure_type:'TRIAL',sequence:1,total_cycles:3,pricing_scheme:{fixed_price:{value:'14.99',currency_code:'USD'}}},
 {frequency:{interval_unit:'MONTH',interval_count:1},tenure_type:'REGULAR',sequence:2,total_cycles:0,pricing_scheme:{fixed_price:{value:'19.99',currency_code:'USD'}}}
];
export function validPlan(plan:any){
 const cycles=plan.billing_cycles;
 return plan.id===PAYPAL_PLAN_ID && plan.status==='ACTIVE' && Array.isArray(cycles) &&
  cycles.length===2 && billingCycles.every(expected=>{
   const cycle=cycles.find(c=>c.sequence===expected.sequence);
   const amount=cycle?.pricing_scheme?.fixed_price;
   return cycle?.tenure_type===expected.tenure_type && cycle.total_cycles===expected.total_cycles &&
    cycle.frequency?.interval_unit==='MONTH' && cycle.frequency.interval_count===1 &&
    amount?.currency_code==='USD' && Number(amount.value)===Number(expected.pricing_scheme.fixed_price.value);
  }) && Number(plan.payment_preferences?.setup_fee?.value??0)===0 &&
  plan.payment_preferences?.auto_bill_outstanding===false && Number(plan.taxes?.percentage??0)===0;
}
function nextMonth(time:number){const d=new Date(time);const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.getTime();}
export function paidThrough(subscription:any,transactions:any[],binding:{subscription_id:string;request_id:string},now=Date.now()):number|null{
 if(subscription.id!==binding.subscription_id||subscription.custom_id!==binding.request_id||subscription.plan_id!==PAYPAL_PLAN_ID||subscription.plan_overridden===true||!['ACTIVE','CANCELLED','EXPIRED'].includes(subscription.status))return null;
 const last=Date.parse(subscription.billing_info?.last_payment?.time||'');
 if(!Number.isFinite(last)||last>now)return null;
 const executions=subscription.billing_info?.cycle_executions;
 if(!Array.isArray(executions))return null;
 const intro=executions.find(c=>c.tenure_type==='TRIAL'&&c.sequence===1)?.cycles_completed;
 const regular=executions.find(c=>c.tenure_type==='REGULAR'&&c.sequence===2)?.cycles_completed??0;
 if(!Number.isInteger(intro)||intro<1||intro>3||!Number.isInteger(regular)||regular<0||(regular>0&&intro!==3))return null;
 const expected=regular>0?19.99:14.99;
 const amount=subscription.billing_info.last_payment.amount;
 if(amount?.currency_code!=='USD'||Number(amount.value)!==expected)return null;
 const matching=transactions.find(t=>t.id&&t.status==='COMPLETED'&&Date.parse(t.time)===last&&t.amount_with_breakdown?.gross_amount?.currency_code==='USD'&&Number(t.amount_with_breakdown.gross_amount.value)===expected);
 if(!matching)return null;
 let end=nextMonth(last);
 const next=Date.parse(subscription.billing_info?.next_billing_time||'');
 if(Number.isFinite(next))end=Math.min(end,next);
 return end>now?end:null;
}
