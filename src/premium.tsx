import {useEffect,useState} from 'react';
import {exampleForecast,pilot,priceCents,rate} from '../lib/premium';
const usd=(n:number)=>'$'+(n/100).toFixed(2);

function record(event:'landing'|'checkout_click'){
 const q=new URLSearchParams(location.search);
 const body=JSON.stringify({event,source:q.get('utm_source'),campaign:q.get('utm_campaign')});
 void fetch('/api/earnfit/event',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
}
export default function Premium({signedIn}:{signedIn:boolean}){
  useEffect(()=>{
    if(location.pathname!=='/membership'||document.documentElement.dataset.earnfitSeen)return;
    document.documentElement.dataset.earnfitSeen='1';record('landing');
  },[]);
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
    <p style={{color:'white'}}>For adults 18+ · {pilot.seats} pilot spots · {pilot.days} days. Earn $1 per verified pound to start, up to $10 per billing month. Rewards never cover the full fee.</p><p style={{color:"#c1f658"}}><strong>Cash payouts are on hold.</strong> Rewards build a balance and do not reduce your monthly charge.</p>
    <div style={{padding:20,background:'#203f34',borderRadius:14}}>
      <strong style={{fontSize:26,color:'#c1f658'}}>{usd(priceCents(1))}/month</strong>
      <p style={{color:'white'}}>Billed today and every month until you cancel in PayPal, including after the pilot. Cancel before your next billing date to avoid renewal.</p>
      <a className="button" style={{display:'flex',background:'#c1f658',color:'#10271f',margin:'18px 0 10px',textAlign:'center',fontSize:17}} onClick={()=>record('checkout_click')} href={checkout} rel="noreferrer" referrerPolicy="no-referrer">Subscribe with PayPal · $19.99/month</a>
      <div style={{fontSize:14,lineHeight:1.55}}>No A1SF login required to pay. By continuing, you confirm you’re 18 or older. Review the amount and approve the subscription on PayPal.</div>
    </div>
    <div style={{lineHeight:1.55}}>
      <p style={{color:'white'}}><strong>Already paid?</strong> Don’t subscribe twice. Keep your PayPal receipt. A1SF matches payments manually using your PayPal email. Your app status won’t update automatically.</p>
      {signedIn?<a href="/app" style={{color:'#c1f658'}}>Open my A1SF account →</a>:<><p style={{color:'white'}}>After paying, use the same email for your A1SF account to log weigh-ins.</p><a style={{color:'#c1f658'}} href="/login?mode=signup">Create an account</a> · <a style={{color:'#c1f658'}} href="/login">Sign in</a></>}
      <p><a style={{color:'#c1f658'}} href="https://www.paypal.com/myaccount/autopay/" rel="noreferrer">Manage or cancel in PayPal</a></p>
    </div>
    <details style={{margin:'20px 0'}}>
      <summary style={{cursor:'pointer',fontWeight:700}}>How rewards work</summary>
      <div style={{lineHeight:1.55,marginTop:16,color:'white'}}>
        <strong style={{color:'#c1f658',fontSize:19}}>How do I earn rewards?</strong>
        <ol style={{paddingLeft:22,listStyle:'decimal'}}>
          <li><strong>Join EarnFit.</strong> You must be 18 or older. Membership costs {usd(pilot.regular)} a month.</li>
          <li><strong>Show your starting weight.</strong> Upload a clear photo of the number on your scale in the EarnFit tab. We check your photo and use that weight as your starting point.</li>
          <li><strong>Keep checking in.</strong> Upload a new photo each time you weigh in. You start at $1 for each new whole pound we verify toward your approved goal.</li>
        </ol>
        <div style={{background:'#203f34',padding:16,borderRadius:14,margin:'20px 0'}}>
          <strong style={{color:'#c1f658',fontSize:19}}>How Alex earns $20</strong>
          <p style={{color:'white'}}>Alex starts at 220 lbs and checks in every week. Here’s one example.</p>
          {[[1,215,1,5],[2,210,1,5],[3,205,2,10]].map(([month,weight,dollars,earned])=>
            <div key={month} style={{borderTop:'1px solid #618977',padding:'10px 0'}}>
              <strong>Month {month} · {weight} lbs</strong>
              <div>5 lbs × ${dollars} per lb = <strong style={{color:'#c1f658'}}>${earned}</strong></div>
            </div>)}
          <div style={{borderTop:'1px solid #618977',paddingTop:12}}>Alex lost <strong>15 lbs</strong> and earned <strong>$20</strong>. After the first 10 lbs, each new pound was worth $2.</div>
        </div>
        <strong style={{color:'#c1f658',fontSize:19}}>What is each pound worth?</strong>
        <p style={{color:'white'}}>Every 10 new pounds, your rate goes up by $1, up to $5 per pound.</p>
        {[0,10,20,30,40].map(n=><div key={n} style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:6,padding:'9px 0',borderBottom:'1px solid #496258'}}>
          <span>{n===40?'Pound 41 and up':'Pounds '+(n+1)+'–'+(n+10)}</span><strong>${rate(n)} each</strong>
        </div>)}
        <div style={{marginTop:22}}><strong style={{color:'#c1f658',fontSize:19}}>When do I get paid?</strong></div>
        <p style={{color:'white'}}><strong>Cash payouts are currently on hold.</strong> Earning a reward adds it to your balance. A payout is when we send you the money.</p>
        <p style={{color:'white'}}>We review rewards each month. Once payouts begin, you qualify when your balance reaches <strong>$10</strong>. If you earn $5 one month and $5 the next, you have $10 ready for review. Smaller balances carry over. If you cancel, we’ll include any remaining balance in your final payout.</p>
        <strong style={{color:'#c1f658',fontSize:19}}>What else should I know?</strong>
        <ul style={{paddingLeft:20,listStyle:'disc'}}>
          <li><strong>You can earn up to $10 per billing month.</strong> Anything above that limit doesn’t carry over. Rewards are separate from your membership fee.</li>
          <li><strong>Each pound counts once.</strong> If you gain a pound back and lose it again, you don’t earn twice for it.</li>
          <li><strong>Keep checking in.</strong> After 21 days without a verified weigh-in, your rate goes back to $1 per pound. You keep what you already earned.</li>
        </ul>
      </div>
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
