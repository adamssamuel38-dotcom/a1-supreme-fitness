import {useEffect,useState} from 'react';
import {exampleForecast,pilot,priceCents,rate} from '../lib/premium';
const usd=(n:number)=>'$'+(n/100).toFixed(2);

export default function Premium({signedIn}:{signedIn:boolean}){
  const inspect=new URLSearchParams(location.search).has('checkPlan');
  const [diagnostic,setDiagnostic]=useState('');
  const [billing,setBilling]=useState<{canStart?:boolean;linked?:boolean;paid?:boolean;status?:string}>({});
  const [billingError,setBillingError]=useState('');
  const [consent,setConsent]=useState(false);
  async function checkBilling(start=false){
    setBusy(true);setBillingError('');
    try{
      const res=await fetch('/api/earnfit/billing'+(inspect&&!start?'?check=1':''),{cache:'no-store',method:start?'POST':'GET',
        headers:{'Content-Type':'application/json'},
        body:start?JSON.stringify({adult:consent,monthlyUSD:pilot.regular}):undefined});
      const info=await res.json();
      if(!res.ok)throw Error();
      if(inspect&&!start&&typeof info.configured==='boolean'){
        setDiagnostic(!info.configured?'Live PayPal credentials are missing.':info.valid?'PayPal confirms the active $19.99 monthly plan and billing settings. This check did not charge anyone.':'PayPal plan settings do not match. Check the price, billing interval, taxes and missed payments.');
        return;
      }
      if(start){
        const link=new URL(info.approvalUrl);
        if(link.origin!=='https://www.paypal.com')throw Error();
        location.assign(link.href);
      }else setBilling(info);
    }catch{setBillingError(inspect?'Unable to check the plan. Verify the PayPal live app credentials and plan ownership.':'Could not verify payment status. Check PayPal before trying again.')}
    finally{setBusy(false)}
  }
  const [joined,setJoined]=useState<boolean|null>(null);
  const [busy,setBusy]=useState(false);
  const [adult,setAdult]=useState(false);
  const [error,setError]=useState(false);
  async function interest(method='GET'){
    setBusy(true);setError(false);
    try{
      const res=await fetch('/api/earnfit/interest',{method,cache:'no-store',
        headers:{'Content-Type':'application/json'},body:method==='POST'?JSON.stringify({adult}):undefined});
      const data=await res.json();
      if(!res.ok||typeof data.joined!=='boolean')throw Error();
      setJoined(data.joined);setAdult(false);
    }catch{setError(true)}finally{setBusy(false)}
  }
  useEffect(()=>{
    if(location.hash==='#premium')document.getElementById('premium')?.scrollIntoView();
    if(signedIn)void interest().then(()=>checkBilling());
  },[signedIn]);
  return <section id="premium" className="panel" style={{background:'#10271f',color:'white',borderRadius:20}}>
    <strong style={{color:'#c1f658',letterSpacing:2}}>A1SF PREMIUM · {billing.linked||billing.canStart?"PILOT":"MEMBERSHIP"}</strong>
    <h2 style={{fontSize:'clamp(36px,7vw,62px)',lineHeight:1.1,marginTop:14,color:'white'}}>EarnFit</h2>
    <p style={{color:'white'}}>A {pilot.days}-day pilot for {pilot.seats} adults. Earn $1 per verified pound to start, up to $10 per billing month. Rewards never cover the full fee.</p>
    <div style={{padding:20,background:'#203f34',borderRadius:14}}>
      <strong style={{fontSize:26,color:'#c1f658'}}>{usd(priceCents(1))}/month</strong>
      <p style={{color:'white'}}>Same price from the first payment. Renews monthly until canceled. Planned benefits include 10% off eligible shop items.</p>
      <span>Use your own scale. Log a display photo in the app’s EarnFit tab. No new scale required. Photo logs are not verified rewards.</span>
    </div>
    <details style={{margin:'20px 0'}}>
      <summary style={{cursor:'pointer',fontWeight:700}}>How rewards would work</summary>
      <ul>{[0,10,20,30,40].map(n=><li key={n}>{n===40?'41+':(n+1)+'–'+(n+10)} lb: ${rate(n)} per new whole pound</li>)}</ul>
      <p style={{color:'white'}}>Only new verified losses toward your approved goal count. Regained pounds cannot earn twice. Amounts above the monthly cap do not carry over.</p>
      <p style={{color:'white'}}>After 21 days without a verified weigh-in, your rate resets to $1. Earned balances stay yours. We’ll review rewards manually each month. Payouts start at $10. Smaller balances roll over or settle at cancellation.</p>
    </details>
    {inspect&&!signedIn&&<p style={{color:'white'}}>Sign in with your A1SF owner account, then open this plan check link again.</p>}
    {diagnostic&&<p role="status" style={{color:'white'}}>{diagnostic}</p>}
    <PilotPreview />
    {billingError&&<p role="alert" style={{color:'white'}}>{billingError}</p>}
    {signedIn&&(billing.linked||billing.canStart)?<>
      {billing.linked&&<><p role="status" style={{color:'white'}}>{billing.paid?'Payment verified for the current period.':'No current payment verified.'} {billing.status}</p>
        <button className="button" disabled={busy} onClick={()=>checkBilling()}>Check payment again</button>
        <a style={{color:'white'}} href="https://www.paypal.com/myaccount/autopay/">Manage in PayPal</a></>}
      {billing.canStart&&!billing.paid&&<>
        <label style={{display:'block',color:'white'}}><input type="checkbox" style={{width:'auto'}} checked={consent} onChange={e=>setConsent(e.target.checked)}/>
         I’m 18 or older and agree to {usd(pilot.regular)} today and monthly until canceled. Cancel in PayPal before renewal. Rewards require verification and are capped at $10 per billing month.</label>
        <button className="button primary" disabled={busy||!consent||!!billingError} onClick={()=>checkBilling(true)}>Continue to PayPal</button>
      </>}
    </>:<>
    <p style={{color:'white'}}>{signedIn ? 'If checkout is unavailable, you can join the free waitlist. Joining does not start a subscription or reserve a spot.' : 'Sign in to check availability and continue to PayPal. Workouts and meal plans remain free.'}</p>
    {!signedIn?<><a className="button primary" href="/login?earnfit=1">Sign in to join</a><a style={{color:'white'}} href="/login?mode=signup&earnfit=1">Create a free account</a></>:
    error?<><span role="alert">Couldn’t confirm your waitlist status. </span><button disabled={busy} onClick={()=>interest()}>Check again</button></>:
    joined===null?<span role="status">Checking waitlist…</span>:joined?
    <><strong role="status">You’re on the EarnFit waitlist.</strong> <button className="button" disabled={busy} onClick={()=>interest('DELETE')}>Leave waitlist</button></>:
    <><label style={{color:'white',display:'block'}}><input type="checkbox" style={{width:'auto'}} checked={adult} onChange={e=>setAdult(e.target.checked)}/> I’m 18 or older.</label>
    <button className="button primary" disabled={busy||!adult} onClick={()=>interest('POST')}>Join the free waitlist</button></>}
    </>}
  </section>;
}

const scenarios = {
  weekly: 'Weekly check-ins · 12 lb total',
  gap: 'Same loss · 21-day gap before last reading',
  small: '4 lb total · then steady',
  flat: 'No change in weight'
} as const;

function PilotPreview() {
  const [choice, setChoice] = useState<keyof typeof scenarios>('small');
  const [end, setEnd] = useState(false);
  const demo = exampleForecast(choice, end);
  return <details style={{margin:'20px 0'}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>See a 90-day cost and payout example</summary>
    <div style={{background:'#203f34',padding:16,borderRadius:14,marginTop:12}}>
      <p style={{color:'white'}}>Fictional examples, not targets. No personal data, payments or changes to your account.</p>
      <label style={{color:'white'}}>Choose an example
        <select value={choice} style={{width:'100%',padding:10,color:'#10271f',background:'white'}}
          onChange={e=>setChoice(e.target.value as keyof typeof scenarios)}>
          {Object.entries(scenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label style={{display:'block',color:'white',margin:'14px 0'}}>
        <input type="checkbox" style={{width:'auto'}} checked={end} onChange={e=>setEnd(e.target.checked)}/>
        {' '}Model cancellation after month 3
      </label>
      <div aria-live="polite" aria-atomic="true">
        {choice==='gap' && <p style={{color:'white'}}>The 21-day gap resets the rate to $1. The first two months’ rewards stay intact.</p>}
        {demo.months.map(m=><div key={m.period} style={{borderTop:'1px solid #618977',padding:'10px 0'}}>
          <strong>Month {m.period} · {usd(m.fee)} fee</strong>
          <div>Earned {usd(m.credit)} · Payout {usd(m.due)} · Left {usd(m.balance)}</div>
        </div>)}
        <p style={{color:'white'}}>Fees {usd(demo.fees)} − payouts {usd(demo.paid)}</p>
        <strong style={{color:'#c1f658',fontSize:22}}>Estimated net cost: {usd(demo.cost)}</strong>
        <p style={{color:'white'}}>{end?'Cancellation settles any remaining rewards.':'Unpaid rewards roll over. Continuing would cost '+usd(priceCents(4))+' per month.'}</p>
      </div>
      <small>Assumes three 30-day billing cycles and manual settlement of eligible balances. Excludes taxes and shop discounts.</small>
    </div>
  </details>;
}
