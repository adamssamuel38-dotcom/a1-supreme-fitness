import {useState,useMemo,useEffect} from 'react'
import {packs,week} from '../lib/budget'
import type {ClientProfile} from '../lib/training'
import './budget.css'

type Settings={amount:string,zip:string,store:string,prices:Record<string,Record<string,string>>}
const empty:Settings={amount:'',zip:'',store:'',prices:{}}
const usd=(v:number)=>(v/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const valid=(n:string)=>/^\d{1,5}(\.\d{1,2})?$/.test(n)
const cents=(n:string)=>Math.round(Number(n)*100)
function Stores({zip,pick}:{zip:string,pick:(s:string)=>void}){
 const [results,set]=useState<string[]>([])
 const [msg,say]=useState('')
 useEffect(()=>{const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),8000)
 say('Looking for stores…')
 const params=new URLSearchParams({where:"Zip5='"+zip+"'",outFields:'Store_Name,Address',returnGeometry:'false',f:'json'})
 fetch('https://services.arcgis.com/HRPe58bUyBqyyiCt/ArcGIS/rest/services/USDA_SNAP_Store_Locations/FeatureServer/0/query?'+params,{signal:controller.signal,referrerPolicy:'no-referrer',credentials:'omit'})
 .then(r=>r.json()).then(data=>{
  const names:string[]=data.features.map(({attributes:a}:any)=>[a.Store_Name,a.Address].filter(Boolean).join(' · ')).filter(Boolean)
  set([...new Set(names)].sort());say(names.length?'':'No matches. Enter a store below.')
 }).catch(()=>say('Directory unavailable. Enter a store below.'))
 return ()=>{clearTimeout(timer);controller.abort()}
 },[zip])
 return <><span role="status">{msg}</span>{results.length>0&&<label>Stores in {zip}<select value="" onChange={e=>pick(e.target.value)}><option value="">Choose a store</option>{results.map(s=><option key={s}>{s}</option>)}</select></label>}
 <a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query=groceries+near+'+zip}>Check nearby stores on Maps ↗</a></>
}
export function Budget({profile,id}:{profile:ClientProfile,id:string}){
 const key='a1sf-week-v1:'+id
 const [s,update]=useState<Settings>(()=>{try{return JSON.parse(localStorage.getItem(key)||'null')||empty}catch{return empty}})
 const [search,find]=useState(''),[note,notify]=useState(''),[day,choose]=useState(0),[low,toggle]=useState(false)
 const edit=(change:Partial<Settings>)=>{update({...s,...change});notify('')}
 const location=s.zip+' / '+s.store.trim().toLowerCase()
 const custom=s.prices[location]||{}
 const limit=cents(s.amount)
 const ready=valid(s.amount)&&limit>0&&Object.values(custom).every(x=>!x||valid(x))
 const result=useMemo(()=>{
  if(!ready)return null
  try{return week(profile,limit,Object.fromEntries(Object.entries(custom).filter(([,x])=>x).map(([n,x])=>[n,cents(x)])))}catch{return null}
 },[s,profile])
 const plan=low?result?.cheapest:result
 const balance=limit-(plan?.cost||0)
 return <div className="bp">
 <section className="a1-card">
 <span className="a1-kicker">7 DAYS · 1 PERSON</span><h2>Weekly groceries</h2>
 <label>Weekly budget ($)<input type="text" inputMode="decimal" placeholder="75.00" value={s.amount} onChange={e=>edit({amount:e.target.value})}/></label>
 <label>US ZIP code (optional)<input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={s.zip} onChange={e=>{find('');edit({zip:e.target.value.replace(/\D/g,''),store:''})}}/></label>
 <button className="a1-button secondary" disabled={s.zip.length!==5} onClick={()=>find(s.zip)}>Find stores</button>
 <p>Search sends only your ZIP as a search term to the ArcGIS SNAP store directory. Listings may be incomplete or out of date.</p>
 {search&&<Stores key={search} zip={search} pick={store=>edit({store})}/>}
 <label>Store or branch<input placeholder="Enter a local store" maxLength={160} value={s.store} onChange={e=>edit({store:e.target.value})}/></label>
 <details><summary>Set store prices ({Object.values(custom).filter(Boolean).length} entered)</summary>
 <p>Prices per pack in dollars. Blank uses a sample price. Enter 0 if you have enough at home.</p>
 {Object.entries(packs).map(([n,[unit,,price]])=><label className="bp-line" key={n}><span>{n}<small>{unit}</small></span><input aria-label={n+' price'} inputMode="decimal" placeholder={(price/100).toFixed(2)} value={custom[n]||''} onChange={e=>edit({prices:{...s.prices,[location]:{...custom,[n]:e.target.value}}})}/></label>)}</details>
 <button className="a1-button" disabled={!result||!!s.zip&&s.zip.length!==5} onClick={()=>{try{localStorage.setItem(key,JSON.stringify(s));notify('Saved on this browser.')}catch{notify('Storage unavailable. You can still use this plan.')}}}>Save on this device</button>
 <button className="bp-reset" onClick={()=>{try{localStorage.removeItem(key)}catch{notify('Unable to clear saved settings.');return}update(empty);find('');toggle(false);notify('Cleared saved budget and prices.')}}>Clear saved settings</button>
 <span role="status">{note}</span></section>
 <div className="bp-results">
 {!plan||!result?<section className="a1-card"><h2>Plan your week</h2>
 <p role="status">{!s.amount?'Enter a budget to see seven days of meals and a shopping list based on your profile.':!ready?'Enter a positive budget and nonnegative prices with up to two decimal places.':'Check your profile and measurements before planning.'}</p></section>:<>
 <section className="bp-total" aria-live="polite">
 <span>ESTIMATED WEEKLY COST</span>
 <h2>{usd(plan.cost)} <small>of {usd(limit)}</small></h2>
 <progress value={Math.min(plan.cost,limit)} max={limit} aria-label="Budget used"/>
 <strong>{balance<0?usd(-balance)+' over budget':usd(balance)+' left'}</strong>
 <p>{balance<0?'None of the menus checked fit. This is the lowest estimate without reducing portions.':plan.index?'Swapped ingredients to reduce the grocery total.':'Your usual home menu fits.'}</p>
 {result.cheapest.cost<result.cost&&<button className="a1-button" onClick={()=>toggle(!low)}>{low?'Restore suggested week':'Try lowest cost · '+usd(result.cheapest.cost)}</button>}
 </section>
 <section className="a1-card"><h2>Shopping list</h2><b>{s.store||'My groceries'} {s.zip}</b>
 <p>Sample prices unless you enter your own. No live pricing or stock checks. Pack sizes and cooking yields are approximate. Excludes taxes and fees.</p>
 {plan.list.map(item=><div key={item.name} className="bp-line"><span>{item.name.replace(/^(cooked |baked )/,'')}<small>{item.count} × {item.unit} · {custom[item.name]?(item.subtotal?'your price':'on hand'):'estimate'}</small></span><b>{usd(item.subtotal)}</b></div>)}
 </section>
 <section className="a1-card"><h2>Seven days at home</h2><p>Uses your current profile and diet. Budget swaps may replace favorites. Your monthly plan stays as saved.</p>
 <div className="bp-days">{plan.days.map((_,i)=><button key={i} aria-label={'Day '+(i+1)} aria-pressed={i===day} onClick={()=>choose(i)}>{i+1}</button>)}</div>
 <h3>Day {day+1} · {plan.days[day].kcal} kcal</h3>
 {plan.days[day].meals.map((m,i)=><article key={i}><span className="a1-kicker">{['BREAKFAST','LUNCH','DINNER'][i]}</span><h4>{m.title}</h4>
 <p>{m.parts.map(x=>x.g+' g '+x.name).join(' · ')}</p></article>)}
 </section></>}
 </div></div>
}
