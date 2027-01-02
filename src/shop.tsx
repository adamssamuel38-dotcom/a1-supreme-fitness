import {useState} from 'react';
import {Dumbbell,Shirt,StretchHorizontal,Footprints,ArrowRight,Leaf,Pill,Droplets} from 'lucide-react';
import './shop.css';
const categories=['All','Strength','Mobility & recovery','Apparel','Supplements'];
const collection=[
 {name:'Push-up bars',category:'Strength',icon:Dumbbell,description:'Ask about a pair of handles for floor push-ups. We’ll confirm the grip, base and load rating.'},
 {name:'Dumbbells',category:'Strength',icon:Dumbbell,description:'Choose a weight for rows, presses or curls. We’ll confirm available weights and quote shipping before you decide.'},
 {name:'Resistance bands',category:'Strength',icon:StretchHorizontal,description:'Request a set of fabric loops for warm-ups and lower-body training. Check resistance levels and latex content before buying.'},
 {name:'Yoga mats',category:'Mobility & recovery',icon:Footprints,description:'Ask about a 6 mm mat for floor exercises and mobility work. We’ll confirm dimensions and material.'},
 {name:'Foam rollers',category:'Mobility & recovery',icon:StretchHorizontal,description:'Compare length, surface texture and firmness for your recovery routine.'},
 {name:'Fitness apparel',category:'Apparel',icon:Shirt,description:'Training wear for your workouts and everyday movement.'},
 {name:'Protein powder',category:'Supplements',icon:Pill,description:'Ask for available flavors, protein source, grams per serving and allergen information.'},
 {name:'Sea moss tablets',category:'Supplements',icon:Leaf,description:'Request tablet count, ingredient list, origin and testing details.'},
 {name:'Vitamins',category:'Supplements',icon:Pill,description:'Compare formulas, serving sizes and daily values.'},
 {name:'Minerals',category:'Supplements',icon:Pill,description:'Ask about mineral forms, amounts per serving and package sizes.'},
 {name:'Tongkat Ali',category:'Supplements',icon:Leaf,description:'Review botanical identity, strength and any additional ingredients.'},
 {name:'Ashwagandha',category:'Supplements',icon:Leaf,description:'Compare plant parts, preparation and amounts per serving.'},
 {name:'Ginseng',category:'Supplements',icon:Leaf,description:'Ask about ginseng species, preparation and capsule count.'},
 {name:'Electrolytes',category:'Supplements',icon:Droplets,description:'Compare sodium, potassium, flavors and mixing instructions.'}
];
function RequestItem({product}:{product:string}){
 const [state,set]=useState<'ready'|'sending'|'done'|'error'>('ready');
 return <details style={{marginTop:16}}>
  <summary style={{cursor:'pointer',fontWeight:750,color:'#264b34',padding:'12px 0'}}>Request price & availability</summary>
  {state==='done'?<p role="status">Request received for {product}. No order has been placed or payment taken.</p>:
  <form onSubmit={async e=>{
   e.preventDefault(); if(state==='sending')return;
   const values=new FormData(e.currentTarget);set('sending');
   try{
    const res=await fetch('/api/shop/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product,email:values.get('email'),quantity:Number(values.get('quantity'))})});
    set(res.ok&&(await res.json()).received?'done':'error');
   }catch{set('error')}
  }}>
   <label className="field">Email for this request<input type="email" required maxLength={254} autoComplete="email" name="email"/></label>
   <label className="field">Quantity<input type="number" min={1} max={10} required name="quantity" defaultValue={1}/></label>
   <p className="fine">A1SF will use your email to respond about this item. Contiguous U.S. only. No charge or reservation.</p>
   <button className="button primary" type="submit" disabled={state==='sending'}>{state==='sending'?'Sending…':'Request a quote'}</button>
   {state==='error'&&<p role="alert">Request not saved. Check your email address and try again.</p>}
  </form>}
 </details>
}
export default function Shop(){const [category,setCategory]=useState('All');return <div className="shop-page"><header className="header"><a className="brand" href="/"><span className="brand-mark">A1</span><span>SUPREME<span className="brand-sub">FITNESS</span></span></a><nav aria-label="Main navigation"><a href="/">Home</a><a href="/athletes">Athletes</a><a href="/shop" aria-current="page">Fitness shop</a></nav><a className="header-cta" href="/app">Free app</a></header><main className="shop-main"><section className="shop-hero"><div><span className="eyebrow">THE A1SF FITNESS SHOP</span><h1>Gear for your<br/><em>next workout.</em></h1><p>Shop apparel now or request a quote for equipment and supplements. A1SF plans to pack and ship these items within the contiguous U.S.</p><a className="button primary" href="https://a1sf-shop.fourthwall.com/">Shop apparel now <ArrowRight size={18}/></a></div><aside className="shop-message"><span className="eyebrow">TRAIN WITHOUT A SUBSCRIPTION</span><h2>Your goals.<br/>Your pace.<br/>Zero app fees.</h2><p>Start your workouts, meal plans and progress journal today. You don’t need to buy gear to use the app.</p><a href="/app">Open the free app →</a></aside></section><section className="shop-featured" aria-labelledby="sweatshirt-title"><img src="https://imgproxy.fourthwall.dev/q0p7lszUUGmPV0WyAxnu1w8WCrB3_2iFiiEtX0_j2Mc/w:1920/sm:1/enc/B67RWiXEg9eEW6SG/DVn7RaKMQXzBsPkf/EoEKyJiQ1guXMOQB/DM9kpHF7KvPT6HrI/Ao-hmJnLM8fX0w0y/SJx5oczQYnevbh1k/GXI2VaoHIrpMssNr/_Y40az8C2oZkCmi0/yD6hsjiQwtBcu0f2/fhmZxbdMlYVWLCyt/FAguYkxjyERbno0S/MrJ_8WP1FKRSEwfY/t-Tplnj-ILkKvREw/MWBK-buN8qNqLH_4/u3WiIi5_Muw.webp" alt="Black A1SF sweatshirt with centered chest logo"/><div><span className="eyebrow muted">A1SF APPAREL</span><h2 id="sweatshirt-title">A1SF Sweatshirt</h2><p>Designed to hide the beast within! Your A1SF logo sweatshirt for everyday wear.</p><p>Choose your size and see current pricing, shipping and availability on Fourthwall.</p><a className="button primary" href="https://a1sf-shop.fourthwall.com/products/a1sf-sweatshirt">Shop sweatshirt <ArrowRight size={18}/></a><p><a href="https://a1sf-shop.fourthwall.com/">Browse all available merch →</a></p><p className="fine">Purchase and checkout take place on our Fourthwall store. Your fitness app remains free.</p></div></section><section className="shop-message" aria-labelledby="supplements-title" style={{marginBottom:40}}><span className="eyebrow">SUPPLEMENTS · BY REQUEST</span><h2 id="supplements-title">Check the label first.</h2><p>Request pricing and label details below. We’re reviewing suppliers. Supplements are unavailable for checkout until product and supplier checks are complete.</p><a href="#collection" onClick={()=>setCategory('Supplements')}>View supplements →</a></section><section id="collection"><div className="section-heading"><div><span className="eyebrow muted">THE A1SF COLLECTION</span><h2>Find your training essentials.</h2></div><p>Select an item to ask about price, availability and shipping.</p></div><div className="shop-filters" role="group" aria-label="Filter collection">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="shop-grid">{collection.filter(p=>category==='All'||p.category===category).map(p=><article className="shop-card" key={p.name}><div className="shop-art" aria-hidden="true"><p.icon size={72} strokeWidth={1.2}/></div><div className="shop-card-copy"><span className="eyebrow muted">{p.category}</span><h3>{p.name}</h3><p>{p.description}</p>{p.category==='Apparel'?<a className="button primary" href="https://a1sf-shop.fourthwall.com/">Shop apparel now</a>:<RequestItem product={p.name}/>}</div></article>)}</div><p className="fine">Product icons illustrate categories. A quote request is free. Review the exact product, price and shipping window before paying. Apparel orders use Fourthwall checkout.</p></section><section className="shop-bottom panel"><h2>Start with what you have.</h2><p>Choose bodyweight training in your free app, or build a routine around equipment you already own.</p><a className="button primary" href="/login?mode=signup">Create my free account</a><a className="button outline" href="/app">Open my app</a></section></main><footer><span>A1 SUPREME FITNESS</span><a href="/">Website & macro calculator</a><a href="/app">Free app</a></footer></div>}
