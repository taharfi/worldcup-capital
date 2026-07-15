import type { NationMarket } from "./types";
import { calculateMarket } from "./engine";

export type PricePoint = { time: string; price: number; source: "model" | "live" };
export function modeledHistory(market: NationMarket, points=48): PricePoint[]{
  const current=calculateMarket(market).price; const hash=[...market.code].reduce((n,c)=>n+c.charCodeAt(0),0);
  return Array.from({length:points},(_,i)=>{const progress=i/(points-1);const trend=(current-market.previousPrice)*(progress-1);const wave=Math.sin((i+hash)*.71)*market.basePrice*.006*(1-progress);return{time:new Date(Date.now()-(points-1-i)*30*60_000).toISOString(),price:Math.round((current+trend+wave)*100)/100,source:"model"}});
}
