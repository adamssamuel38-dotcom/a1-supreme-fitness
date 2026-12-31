// Preview only. Never use browser-entered readings as evidence for a payout.
type Reading = {id:string; tenths:number; day:number; verified:boolean};
export function estimate(readings:Reading[], tiered=false) {
  let low=0, baseline=0, previous=-1, tierPounds=0, earnedCents=0;
  const seen = new Set<string>();
  for (const {id,tenths,day,verified} of readings) {
    if (!verified || seen.has(id)) continue;
    if (!id || !Number.isSafeInteger(tenths) || tenths<=0 || tenths>20000 ||
        !Number.isSafeInteger(day) || day<0 || day<previous) throw Error('Invalid measurement');
    seen.add(id);
    if (previous<0) baseline=low=tenths;
    if (day-previous>=21) tierPounds=0;
    previous=day;
    const old=Math.floor((baseline-low)/10);
    low=Math.min(low,tenths);
    const current=Math.floor((baseline-low)/10);
    for(let i=old;i<current;i++){
      earnedCents+=100*(tiered?1+Math.floor(tierPounds/10):1);
      tierPounds++;
    }
  }
  return {earnedCents, pounds:Math.floor((baseline-low)/10)};
}

// Simulate a separately funded rewards reserve. No fee can be used as a deposit.
type Entry = {id:string; type:'fee'|'fund'|'reserve'|'pay'; cents:number; member:string};
export function reconcile(entries:Entry[]) {
  const seen=new Map<string,string>();
  const balances=new Map<string,number>();
  let fees=0,available=0,paid=0;
  for(const {id,type,cents,member} of entries) {
    if(!id || !member || !Number.isSafeInteger(cents) || cents<=0) throw Error('Invalid entry');
    const signature=JSON.stringify([member,type,cents]);
    if(seen.has(id)){
      if(seen.get(id)!==signature) throw Error('Conflicting event');
      continue;
    }
    seen.set(id,signature);
    const balance=balances.get(member)??0;
    switch(type){
      case 'fee': fees+=cents; break;
      case 'fund': available+=cents; break;
      case 'reserve':
        if(cents>available) throw Error('Insufficient reward funding');
        available-=cents;
        balances.set(member,balance+cents);
        break;
      case 'pay':
        if(cents>balance) throw Error('Insufficient member balance');
        balances.set(member,balance-cents);
        paid+=cents;
        break;
      default: throw Error('Unknown event');
    }
  }
  return {fees,available,balances,paid};
}
