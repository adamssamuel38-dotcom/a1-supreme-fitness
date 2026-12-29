import {calculate,mealPlan} from './nutrition'
import type {ClientProfile} from './training'

// Grams available for the recipe per retail pack, including estimated cooking yields.
export const packs:Record<string,[string,number,number]>={
 'cooked chicken breast':['1 lb raw',340,399],
 'cooked lean ground turkey':['1 lb raw',340,499],
 'firm tofu':['14 oz',397,229],
 'cooked white rice':['2 lb dry',2721,249],
 'baked potato':['5 lb raw',1814,449],
 'cooked quinoa':['1 lb dry',1360,549],
 'dry oats':['42 oz',1190,449],
 'cooked egg whites':['32 oz liquid',850,549],
 'berries':['1 lb frozen',454,349],
 'mixed non-starchy vegetables':['1 lb frozen',454,199],
 'olive oil':['500 ml',455,799]
}
export function week(profile:ClientProfile,limit:number,prices:Record<string,number>){
 const targets=calculate(profile)
 const protein:ClientProfile['favoriteFoods']=profile.diet==='plant'?['tofu']:['chicken','turkey','tofu']
 const carbs:ClientProfile['favoriteFoods']=['rice','potato','quinoa']
 const choices=[profile.favoriteFoods||[],...protein.flatMap(p=>[...carbs.map(c=>[p,c]),[p,...carbs]]),...carbs.map(c=>[c])]
 const options=choices.map((foods,index)=>{
  const days=mealPlan(targets,profile.diet,{favoriteFoods:foods,fastFoodSpots:[]})
  const grams=new Map<string,number>()
  for(const day of days) for(const m of day.meals) for(const part of m.parts)
   grams.set(part.name,(grams.get(part.name)||0)+part.g)
  const list=Array.from(grams,([name,g])=>{
   const [unit,yieldGrams,base]=packs[name]
   const count=Math.ceil(g/yieldGrams)
   return {name,unit,count,subtotal:count*(prices[name]??base)}
  })
  const cost=list.reduce((sum,item)=>sum+item.subtotal,0)
  return {days,list,cost,index}
 })
 const standard=options[0]
 const cheapest=options.reduce((a,b)=>a.cost<=b.cost?a:b)
 const fit=options.filter(o=>o.cost<=limit).sort((a,b)=>b.list.length-a.list.length||a.cost-b.cost)
 const selected=standard.cost<=limit?standard:fit[0]||cheapest
 return {...selected,standard:standard.cost,cheapest}
}
