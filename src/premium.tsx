import {useState} from 'react';
import {estimate} from '../lib/premium';

export default function Premium({owner}:{owner:boolean}){
  const [lb,setLb]=useState(5);
  const reward=estimate([
    {id:'start',tenths:2000,day:0,verified:true},
    {id:'example',tenths:2000-10*lb,day:7,verified:true}
  ]);
  return <section id="premium" className="panel" style={{background:'#10271f',color:'white',borderRadius:20}}>
    <span style={{color:'#c1f658',fontWeight:800,letterSpacing:2}}>A1SF PREMIUM · PREVIEW</span>
    <h2 style={{fontSize:'clamp(26px,5vw,42px)',lineHeight:1.1,marginTop:14,color:'white'}}>$1 per verified pound</h2>
    <p style={{color:'#e5ede9'}}>Optional monthly membership. The proposed program uses a linked A1SF scale. Each new whole pound below your previous best counts once.</p>
    <div style={{padding:20,background:'#203f34',borderRadius:14}}>
      <label htmlFor="example-lb">Example: {lb} new {lb===1?'pound':'pounds'} lost</label>
      <input id="example-lb" type="range" min="0" max="20" value={lb}
        onChange={e=>setLb(Number(e.target.value))}
        style={{display:'block',width:'100%',accentColor:'#c1f658',margin:'18px 0'}}/>
      <output htmlFor="example-lb" style={{fontSize:26,color:'#c1f658',fontWeight:800}}>
        ${reward.earnedCents/100} estimated reward
      </output>
      <p style={{color:'#e5ede9',marginBottom:0}}>Before membership fees. This example is not a balance or a weight-loss goal.</p>
    </div>
    <p style={{color:'white'}}>Enrollment is closed. No payments are being collected and no rewards are accruing. Your workouts and meal plans stay free.</p>
    {owner && <a className="button primary" href="https://a1-supreme-fitness.adamssamuel38.workers.dev/sandbox.html">Owner: test PayPal with simulated funds</a>}
  </section>;
}
