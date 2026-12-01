#!/usr/bin/env python3
"""Coleta evidência de memória sem gravar dados das operações nem chamar endpoints de clientes."""
import json, os, re, subprocess, time, urllib.request
from pathlib import Path

paths = {
 "regular": "http://127.0.0.1:8080/api/swagger-ui.html",
 "simples": "http://127.0.0.1:8082/api/versao",
}
snapshots=[]
for i in range(3):
 output=subprocess.check_output(["ps","-eo","pid=,rss=,args="],text=True)
 procs=[]
 for line in output.splitlines():
  m=re.match(r"\s*(\d+)\s+(\d+)\s+(.+)",line)
  if not m: continue
  pid,rss,args=m.groups()
  if ("java" in args and ("maven" in args.lower() or "spring-boot" in args.lower() or "org.codehaus.plexus.classworlds.launcher" in args.lower() or "calculadora" in args.lower())):
   procs.append({"pid":int(pid),"rss_mib":round(int(rss)/1024,1),"command":args[:120]})
 snapshots.append({"index":i+1,"processes":procs,"aggregate_java_rss_mib":round(sum(p["rss_mib"] for p in procs),1)})
 time.sleep(1)
api={}
for name,url in paths.items():
 begin=time.monotonic()
 try:
  with urllib.request.urlopen(url,timeout=10) as res:
   api[name]={"http":res.status,"latency_ms":round((time.monotonic()-begin)*1000)}
 except Exception as e:
  api[name]={"error":type(e).__name__,"latency_ms":round((time.monotonic()-begin)*1000)}
mem=Path("/proc/meminfo").read_text()
available=re.search(r"^MemAvailable:\s+(\d+) kB",mem,re.M)
report={
 "scope":"ephemeral GitHub Actions runner; not production sizing",
 "measurement":"Aggregate RSS of Java/Maven processes; may double count shared memory and includes Maven overhead",
 "samples":snapshots,
 "peak_aggregate_java_rss_mib":max(s["aggregate_java_rss_mib"] for s in snapshots),
 "api":api,
 "host_available_memory_mib":round(int(available.group(1))/1024,1) if available else None,
 "free_512mb_fit":"NOT VERIFIED: this runner is not limited to 512 MiB",
 "no_client_data":True
}
Path("fc035-resource-report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf8")
print(json.dumps({k:v for k,v in report.items() if k!="samples"},indent=2,ensure_ascii=False))
