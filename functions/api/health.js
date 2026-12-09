export async function onRequestGet({ env }) {
  const reply = (data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}});
  if (!env.DB) return reply({ok:false,database:"not_bound"},503);
  try {
    const snapshots=await env.DB.prepare("SELECT week_start,collected_at FROM timetable_snapshots ORDER BY collected_at DESC LIMIT 2").all();
    const run=await env.DB.prepare("SELECT status,collected_at FROM collection_runs ORDER BY id DESC LIMIT 1").first();
    const latest=snapshots.results?.[0]?.collected_at || null;
    const fresh=latest!==null && Date.now()-Date.parse(latest)<15*60000;
    const ok=fresh && run?.status==="success";
    return reply({ok,database:"connected",lastSuccessfulCollection:latest,lastRun:run,service:"inha-class-1-7",version:"2.0-dev"},ok?200:503);
  } catch {return reply({ok:false,database:"error"},503);}
}
