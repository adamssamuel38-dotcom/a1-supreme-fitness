import {createClient} from 'npm:@supabase/supabase-js@2.102.0';
import {configured,paypal,membershipStatus,createSubscription,PaymentError} from './payments.ts';
import {PAYPAL_PLAN_ID,validPlan} from './payment-policy.ts';
const OWNER='5da7c470-f0b9-44fc-9698-036e74621cd6';
const origin='https://a1supremefit.net';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
Deno.serve(async(req:Request)=>{
 try{
  if(!['GET','POST'].includes(req.method))return json({error:'Method not allowed.'},405);
  const token=req.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!token)return json({error:'Sign in first.'},401);
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    {auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.auth.getUser(token);
  if(error||!data.user)return json({error:'Sign in first.'},401);
  const user=data.user.id;
  if(req.method==='GET'&&user===OWNER&&new URL(req.url).searchParams.has('check')){
    if(!configured())return json({configured:false,valid:false});
    const plan=await paypal('/v1/billing/plans/'+PAYPAL_PLAN_ID);
    return json({configured:true,valid:validPlan(plan),status:plan.status});
  }
  const enabled=(Deno.env.get('EARNFIT_APPROVED_PLAN')??'P-82A993661R953534BNM3M3EA')===PAYPAL_PLAN_ID;
  const seat=await db.from('earnfit_billing').select('approved_at,subscription_id').eq('user_id',user).maybeSingle();
  if(seat.error)throw new PaymentError('Unable to verify enrollment.');
  let canStart=enabled&&configured()&&(!seat.data||!!seat.data.approved_at);
  if(canStart&&!seat.data?.subscription_id){
    const plan=await paypal('/v1/billing/plans/'+PAYPAL_PLAN_ID);
    canStart=validPlan(plan);
    if(canStart&&!seat.data){
      const slots=await db.from('earnfit_billing').select('seat');
      if(slots.error)throw new PaymentError('Could not check capacity.');
      canStart=slots.data.length<25;
    }
  }
  if(req.method==='GET'){
    if(!seat.data?.subscription_id)return json({canStart,paid:false});
    const result=await membershipStatus(db,user);
    return json({...result,canStart:canStart&&result.status==='APPROVAL_PENDING',linked:true});
  }
  if(!canStart)return json({error:'Enrollment is closed.'},403);
  const consent=await req.json().catch(()=>null);
  if(consent?.monthlyUSD!==1999||consent?.adult!==true)return json({error:'Confirm the monthly price and eligibility.'},400);
  // Claim a unique pilot seat only after explicit recurring price and adult consent.
  if(!seat.data){
    const occupied=await db.from('earnfit_billing').select('seat');
    if(occupied.error)throw new PaymentError('Could not check capacity.');
    const free=Array.from({length:25},(_,i)=>i+1).find(n=>!occupied.data.some(r=>r.seat===n));
    if(!free)throw new PaymentError('Pilot full.',409);
    const claim=await db.from('earnfit_billing').insert({seat:free,user_id:user,approved_at:new Date().toISOString()});
    if(claim.error)throw new PaymentError('Enrollment changed. Refresh to check availability.',409);
  }
  return json(await createSubscription(db,user,origin));
 }catch(e){return e instanceof PaymentError?json({error:e.message},e.status):json({error:'Unable to verify PayPal. Please check again.'},503)}
});
