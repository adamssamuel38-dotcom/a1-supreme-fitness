import {useEffect,useState} from 'react';

type Row={id:string;logged_at:string;pounds_tenths:number};
const endpoint='/api/earnfit/photos';
async function request(method='GET',id='',body?:unknown){
  const r=await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{
    method,cache:'no-store',headers:{'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined
  });
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'Please sign in again.');
  return result;
}

async function prepare(file:File){
  if(file.size>20*1024*1024)throw Error('Choose a photo smaller than 20 MB.');
  const img=new Image();
  const url=URL.createObjectURL(file);
  try{
    img.src=url;
    await img.decode();
    const canvas=document.createElement('canvas');
    // Re-encode only pixels, dropping EXIF location and camera information.
    for(const max of [1280,1024,800,640,480]){
      const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.round(img.naturalWidth*scale);
      canvas.height=Math.round(img.naturalHeight*scale);
      canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);
      const jpeg=canvas.toDataURL('image/jpeg',0.8).split(',')[1];
      if(!jpeg||jpeg.length>155000)continue;
      let suggestion='';
      try{
        type OCR=new()=>{detect:(image:HTMLCanvasElement)=>Promise<{rawValue:string}[]>};
        const Detector=(window as Window & {TextDetector?:OCR}).TextDetector;
        if(Detector){
          const lines=await new Detector().detect(canvas);
          const weights=lines.map(line=>line.rawValue.trim().match(/^(\d{2,3}(?:[.,]\d)?)\s*lbs?$/i)?.[1]).filter(Boolean);
          if(weights.length===1)suggestion=weights[0]!.replace(',','.');
        }
      }catch{/* Manual confirmation works without device OCR. */}
      return {jpeg,suggestion};
    }
    throw Error();
  }catch{throw Error('Try a clear JPEG or PNG of your scale.')}
  finally{URL.revokeObjectURL(url)}
}

function change(delta:number){
  return delta===0?'No change':(delta<0?'Down ':'Up ')+(Math.abs(delta)/10).toFixed(1)+' lb';
}

export default function PhotoLog(){
  const [rows,setRows]=useState<Row[]>([]);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState('');
  const [image,setImage]=useState('');
  const [weight,setWeight]=useState('');
  const [confirmed,confirmWeight]=useState(false);
  const [view,setView]=useState<{id:string;jpeg:string}|null>(null);
  async function refresh(){setRows((await request()).rows)}
  async function run(fn:()=>Promise<void>){
    setBusy(true);setMessage('');
    try{await fn()}catch(e){setMessage(e instanceof Error?e.message:'Please try again.')}
    finally{setBusy(false)}
  }
  useEffect(()=>{void run(refresh)},[]);
  const value=weight.trim().replace(',','.');
  const tenths=Math.round(Number(value)*10);
  const valid=/^\d{1,4}(\.\d)?$/.test(value)&&tenths>0&&tenths<=20000;
  const latest=rows[0];
  const first=rows[rows.length-1];
  const source=(jpeg:string)=>'data:image/jpeg;base64,'+jpeg;
  return <section className="a1-card">
    <span className="a1-kicker">EARNFIT · PRIVATE LOG</span>
    <h2>Photo weigh-in</h2>
    <p>Use any scale set to pounds. Show your feet on the scale and its display. Keep your face and other people out of the frame. One entry per UTC day.</p>
    <p>Only you can see these entries in the app. Photos and weights stay in your account until deleted. Self-reported logs do not trigger payments or rewards.</p>
    {latest&&<div style={{marginBlock:16}}>
      <strong>Latest: {(latest.pounds_tenths/10).toFixed(1)} lb</strong>
      <p>{rows[1]?change(latest.pounds_tenths-rows[1].pounds_tenths)+' since last entry · '+change(latest.pounds_tenths-first.pounds_tenths)+' since first entry':'Your first entry is the baseline.'}</p>
    </div>}
    <label>Take or choose a scale photo
      <input style={{display:'block',maxWidth:'100%'}} type="file" accept="image/*" disabled={busy} onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';
        if(file)void run(async()=>{
          setImage('');setWeight('');confirmWeight(false);setView(null);
          const photo=await prepare(file);
          setImage(photo.jpeg);setWeight(photo.suggestion);
        });
      }}/>
    </label>
    {image&&<>
      <img src={source(image)} alt="Check the scale display before saving" style={{display:'block',maxHeight:320,maxWidth:'100%',marginBlock:14}}/>
      <label>Confirm or enter the display in lb
        <input disabled={busy} inputMode="decimal" placeholder="e.g. 185.4" value={weight}
          onChange={e=>{setWeight(e.target.value);confirmWeight(false)}}/>
      </label>
      {valid&&latest&&<p>{change(tenths-latest.pounds_tenths)} from your last photo</p>}
      <label style={{display:'block',marginBlock:14}}><input style={{width:'auto'}} type="checkbox" checked={confirmed} disabled={busy}
        onChange={e=>confirmWeight(e.target.checked)}/> I’m 18 or older. This matches the display and I agree to store this photo and weight in my account.</label>
      <button className="a1-button" disabled={busy||!confirmed||!valid} onClick={()=>run(async()=>{
        await request('POST','',{jpeg:image,tenths,consent:confirmed});
        setImage('');setWeight('');confirmWeight(false);setMessage('Weigh-in saved.');
        await refresh();
      })}>Save weigh-in</button>
      <button className="a1-button secondary" disabled={busy} onClick={()=>{setImage('');setWeight('');confirmWeight(false)}}>Discard</button>
    </>}
    <p role="status">{busy?'Working…':message}</p>
    <h3>Photo history</h3>
    <button className="a1-button secondary" disabled={busy} onClick={()=>run(refresh)}>Refresh history</button>
    {rows.map((r,i)=><div key={r.id} style={{borderTop:'1px solid #8886',paddingBlock:16}}>
      <strong>{r.logged_at.slice(0,10)} UTC · {(r.pounds_tenths/10).toFixed(1)} lb</strong>
      <p>{rows[i+1]?change(r.pounds_tenths-rows[i+1].pounds_tenths)+' since previous':'Baseline'}</p>
      {view?.id===r.id&&<img style={{display:'block',maxWidth:'100%',maxHeight:400}} alt="Saved weigh-in" src={source(view.jpeg)}/>}
      <button className="a1-button secondary" disabled={busy} onClick={()=>run(async()=>{
        setView(view?.id===r.id?null:{id:r.id,jpeg:(await request('GET',r.id)).jpeg});
      })}>{view?.id===r.id?'Hide':'View photo'}</button>
      <button className="a1-button secondary" disabled={busy} onClick={()=>{
        if(window.confirm('Delete this photo and reading? Comparisons will update.'))void run(async()=>{
          await request('DELETE',r.id);setView(null);setRows(old=>old.filter(x=>x.id!==r.id));setMessage('Entry deleted.');
        });
      }}>Delete entry</button>
    </div>)}
  </section>;
}
