import {useEffect,useState} from 'react';
import {exampleForecast,scaleCents,pilot,priceCents,rate} from '../lib/premium';
const usd=(n:number)=>'$'+(n/100).toFixed(2);

export default function Premium({signedIn}:{signedIn:boolean}){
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
    if(signedIn)void interest();
  },[signedIn]);
  return <section id="premium" className="panel" style={{background:'#10271f',color:'white',borderRadius:20}}>
    <strong style={{color:'#c1f658',letterSpacing:2}}>A1SF PREMIUM · COMING SOON</strong>
    <h2 style={{fontSize:'clamp(36px,7vw,62px)',lineHeight:1.1,marginTop:14,color:'white'}}>EarnFit</h2>
    <p style={{color:'white'}}>A {pilot.days}-day pilot for {pilot.seats} adults. Earn $1 per verified pound to start, up to $10 per billing month. Rewards never cover the full fee.</p>
    <div style={{padding:20,background:'#203f34',borderRadius:14}}>
      <strong style={{fontSize:26,color:'#c1f658'}}>{usd(priceCents(1,true))}/month</strong>
      <p style={{color:'white'}}>Founding price for three payments. Then {usd(priceCents(4,true))}/month if you continue. Planned benefits include 10% off eligible shop items.</p>
      <span>A linked A1SF scale will be required. Estimated separate cost: {usd(scaleCents)}. No purchase today.</span>
    </div>
    <details style={{margin:'20px 0'}}>
      <summary style={{cursor:'pointer',fontWeight:700}}>How rewards would work</summary>
      <ul>{[0,10,20,30,40].map(n=><li key={n}>{n===40?'41+':(n+1)+'–'+(n+10)} lb: ${rate(n)} per new whole pound</li>)}</ul>
      <p style={{color:'white'}}>Only new verified losses toward your approved goal count. Regained pounds cannot earn twice. Amounts above the monthly cap do not carry over.</p>
      <p style={{color:'white'}}>After 21 days without a verified weigh-in, your rate resets to $1. Earned balances stay yours. Monthly payouts start at $10. Smaller balances roll over or settle at cancellation.</p>
    </details>
    <PilotPreview />
    <p style={{color:'white'}}>The waitlist is free. Joining records interest only, with no guaranteed spot, subscription or rewards. Workouts and meal plans remain free.</p>
    {!signedIn?<><a className="button primary" href="/login?earnfit=1">Sign in to join</a><a style={{color:'white'}} href="/login?mode=signup&earnfit=1">Create a free account</a></>:
    error?<><span role="alert">Couldn’t confirm your waitlist status. </span><button disabled={busy} onClick={()=>interest()}>Check again</button></>:
    joined===null?<span role="status">Checking waitlist…</span>:joined?
    <><strong role="status">You’re on the EarnFit waitlist.</strong> <button className="button" disabled={busy} onClick={()=>interest('DELETE')}>Leave waitlist</button></>:
    <><label style={{color:'white',display:'block'}}><input type="checkbox" style={{width:'auto'}} checked={adult} onChange={e=>setAdult(e.target.checked)}/> I’m 18 or older.</label>
    <button className="button primary" disabled={busy||!adult} onClick={()=>interest('POST')}>Join the free waitlist</button></>}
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
        <p style={{color:'white'}}>Fees {usd(demo.fees)} + estimated scale {usd(scaleCents)} − payouts {usd(demo.paid)}</p>
        <strong style={{color:'#c1f658',fontSize:22}}>Estimated net cost: {usd(demo.cost)}</strong>
        <p style={{color:'white'}}>{end?'Cancellation settles any remaining rewards.':'Unpaid rewards roll over. Continuing would cost '+usd(priceCents(4,true))+' per month.'}</p>
      </div>
      <small>Assumes three 30-day billing cycles and successful payouts. Excludes shipping, taxes and shop discounts.</small>
    </div>
  </details>;
}
