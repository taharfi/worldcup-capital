"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseConfig } from "@/lib/supabase/config";
export function LivePrice({code,initial}:{code:string;initial:number}){const[price,setPrice]=useState(initial);useEffect(()=>{if(!hasSupabaseConfig())return;const client=createClient();const channel=client.channel(`market:${code}`).on("postgres_changes",{event:"INSERT",schema:"public",table:"market_snapshots",filter:`nation_code=eq.${code}`},payload=>{const value=Number((payload.new as {price?:number}).price);if(Number.isFinite(value))setPrice(value)}).subscribe();return()=>{void client.removeChannel(channel)}},[code]);return <span>${price.toFixed(2)}</span>}
