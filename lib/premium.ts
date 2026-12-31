export const pilot={seats:25,days:90,intro:1499,regular:1999,cap:1000,minimum:1000};
export function priceCents(payment:number,founder:boolean){
  if(!Number.isSafeInteger(payment)||payment<1)throw Error('Invalid payment number');
  return founder&&payment<=3?pilot.intro:pilot.regular;
}
export function payoutCents(balance:number,cancelled=false){
  if(!Number.isSafeInteger(balance)||balance<0)throw Error('Invalid balance');
  return cancelled||balance>=pilot.minimum?balance:0;
}
export function rate(pounds:number){return Math.min(5,1+Math.floor(pounds/10))}
// Model only: periods refer to paid billing months, day is elapsed UTC days.
// Trusted scale verification, eligibility, and an approved goal are prerequisites.
type Reading={id:string;tenths:number;day:number;period:number;verified:boolean};
export function estimate(readings:Reading[],goalTenths:number){
  if(!Number.isSafeInteger(goalTenths)||goalTenths<=0)throw Error('Invalid goal');
  let low=0,baseline=0,previous=-1,period=0,tierPounds=0,earnedCents=0,monthly=0;
  const seen=new Set<string>();
  for(const r of readings){
    const {id,tenths,day,verified}=r;
    if(!verified||seen.has(id))continue;
    if(!id||!Number.isSafeInteger(tenths)||tenths<=0||tenths>20000||
      !Number.isSafeInteger(day)||day<0||day<previous||
      !Number.isSafeInteger(r.period)||r.period<1||r.period<period)throw Error('Invalid measurement');
    seen.add(id);
    if(previous<0){
      if(tenths<=goalTenths)throw Error('Goal already reached');
      baseline=low=tenths;
    }
    if(r.period!==period){monthly=0;period=r.period}
    if(day-previous>=21)tierPounds=0;
    previous=day;
    const old=Math.floor((baseline-low)/10);
    low=Math.max(goalTenths,Math.min(low,tenths));
    const current=Math.floor((baseline-low)/10);
    for(let i=old;i<current;i++){
      const credit=Math.min(pilot.cap-monthly,100*rate(tierPounds++));
      monthly+=credit;
      earnedCents+=credit;
    }
  }
  return {earnedCents,pounds:Math.floor((baseline-low)/10)};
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


// Forecast only. No wallet writes, scale uploads or payment requests.
export const scaleCents = 3999;
export const reservePerCycle = pilot.seats * pilot.cap;

export function forecast(readings: Reading[], goalTenths: number, settleAtEnd: boolean) {
  if (readings.some(r => r.verified && (r.day >= pilot.days || r.period > 3))) {
    throw Error('Outside pilot');
  }
  // Validate chronology before slicing by the supplied billing periods.
  estimate(readings, goalTenths);
  let fees = 0, earned = 0, paid = 0;
  const months = [1, 2, 3].map(period => {
    const total = estimate(readings.filter(r => r.period <= period), goalTenths);
    const credit = total.earnedCents - earned;
    earned = total.earnedCents;
    const due = payoutCents(earned - paid, period === 3 && settleAtEnd);
    paid += due;
    const fee = priceCents(period, true);
    fees += fee;
    return {period, fee, credit, due, balance: earned - paid};
  });
  return {months, fees, earned, paid, balance: earned - paid, cost: fees + scaleCents - paid};
}

// Synthetic weekly readings only. No member measurements are needed.
export function exampleForecast(example: 'weekly' | 'gap' | 'flat' | 'small', settleAtEnd: boolean) {
  const readings: Reading[] = [];
  for (let week = 0; week <= 12; week++) {
    if (example === 'gap' && (week === 10 || week === 11)) continue;
    readings.push({
      id: 'sample-' + week,
      day: week * 7,
      period: 1 + Math.floor(week * 7 / 30),
      tenths: 2000 - (example === 'flat' ? 0 : 10 * (example === 'small' ? Math.min(week, 4) : week)),
      verified: true
    });
  }
  return forecast(readings, 1800, settleAtEnd);
}
