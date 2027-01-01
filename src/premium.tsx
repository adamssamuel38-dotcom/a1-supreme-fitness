import {useEffect,useState} from 'react';
import {exampleForecast,pilot,priceCents,rate} from '../lib/premium';
const usd=(n:number)=>'$'+(n/100).toFixed(2);

export default function Premium({signedIn}:{signedIn:boolean}){
  const inspect=new URLSearchParams(location.search).has('checkPlan');
  const [diagnostic,setDiagnostic]=useState('');
  const checkout='https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-82A993661R953534BNM3M3EA';
  useEffect(()=>{
    if(location.hash==='#premium')document.getElementById('premium')?.scrollIntoView();
    if(!signedIn||!inspect)return;
    fetch('/api/earnfit/billing?check=1',{cache:'no-store'}).then(async res=>{
      if(!res.ok)throw Error();
      const info=await res.json();
      if(typeof info.configured==='boolean')setDiagnostic(!info.configured?'Automatic payment matching is unavailable. Live PayPal credentials are missing. Hosted checkout uses manual matching.':info.valid?'PayPal confirms the active $19.99 monthly plan. Hosted payments still require manual matching.':'Check the PayPal price, billing interval, taxes and missed payment settings.');
    }).catch(()=>setDiagnostic('The automatic plan check is unavailable. Review subscriptions in PayPal.'));
  },[signedIn,inspect]);
  return <section id="premium" className="panel" style={{background:'#10271f',color:'white',borderRadius:20}}>
    <strong style={{color:'#c1f658',letterSpacing:2}}>A1SF PREMIUM · MEMBERSHIP</strong>
    <h2 style={{fontSize:'clamp(36px,7vw,62px)',lineHeight:1.1,marginTop:14,color:'white'}}>EarnFit</h2>
    <p style={{color:'white'}}>For adults 18+ · {pilot.seats} pilot spots · {pilot.days} days. Earn $1 per verified pound to start, up to $10 per billing month. Rewards never cover the full fee.</p>
    <div style={{padding:20,background:'#203f34',borderRadius:14}}>
      <strong style={{fontSize:26,color:'#c1f658'}}>{usd(priceCents(1))}/month</strong>
      <p style={{color:'white'}}>Billed today and every month until you cancel in PayPal, including after the pilot. Cancel before your next billing date to avoid renewal.</p>
      <a className="button" style={{display:'flex',background:'#c1f658',color:'#10271f',margin:'18px 0 10px',textAlign:'center',fontSize:17}} href={checkout} rel="noreferrer" referrerPolicy="no-referrer">Subscribe with PayPal · $19.99/month</a>
      <div style={{fontSize:14,lineHeight:1.55}}>No A1SF login required to pay. By continuing, you confirm you’re 18 or older. Review the amount and approve the subscription on PayPal.</div>
    </div>
    <div style={{lineHeight:1.55}}>
      <p style={{color:'white'}}><strong>Already paid?</strong> Don’t subscribe twice. Keep your PayPal receipt. A1SF matches payments manually using your PayPal email. Your app status won’t update automatically.</p>
      {signedIn?<a href="/app" style={{color:'#c1f658'}}>Open my A1SF account →</a>:<><p style={{color:'white'}}>After paying, use the same email for your A1SF account to log weigh-ins.</p><a style={{color:'#c1f658'}} href="/login?mode=signup">Create an account</a> · <a style={{color:'#c1f658'}} href="/login">Sign in</a></>}
      <p><a style={{color:'#c1f658'}} href="https://www.paypal.com/myaccount/autopay/" rel="noreferrer">Manage or cancel in PayPal</a></p>
    </div>
    <details style={{margin:'20px 0'}}>
      <summary style={{cursor:'pointer',fontWeight:700}}>How rewards work</summary>
      <ul>{[0,10,20,30,40].map(n=><li key={n}>{n===40?'41+':(n+1)+'–'+(n+10)} lb: ${rate(n)} per new whole pound</li>)}</ul>
      <p style={{color:'white'}}>Only new verified losses toward your approved goal count. Regained pounds cannot earn twice. Amounts above the monthly cap do not carry over.</p>
      <p style={{color:'white'}}>After 21 days without a verified weigh-in, your rate resets to $1. Earned balances stay yours. We’ll review rewards manually each month. Payouts start at $10. Smaller balances roll over or settle at cancellation.</p>
    </details>
    {inspect&&!signedIn&&<p style={{color:'white'}}>Sign in with your A1SF owner account, then open this plan check link again.</p>}
    {diagnostic&&<p role="status" style={{color:'white'}}>{diagnostic}</p>}
    <PilotPreview />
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
