#!/usr/bin/env python3
"""Turn your IMDb ratings + watchlist (taste/imdb-*.txt) into casa-lobo/assets/taste.js.
Reads the TMDB key from secrets/config.json. Re-run any time: python3 taste/build_taste.py"""
import json, os, sys, time, urllib.request, urllib.parse, collections, concurrent.futures as cf
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY=json.load(open(os.path.join(ROOT,"secrets","config.json")))["tmdbKey"]
def get(path, **q):
    q["api_key"]=KEY; url="https://api.themoviedb.org/3/"+path+"?"+urllib.parse.urlencode(q)
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=15) as r: return json.load(r)
        except Exception as e:
            time.sleep(1.5*(i+1))
    return {}
def find(tt):
    j=get("find/"+tt, external_source="imdb_id")
    for k,t in (("movie_results","movie"),("tv_results","tv")):
        if j.get(k):
            m=j[k][0]
            return {"id":m["id"],"type":t,"title":m.get("title") or m.get("name") or "","poster":m.get("poster_path") or "","overview":(m.get("overview") or "")[:420],
                    "vote":round(m.get("vote_average") or 0,1),"votes":m.get("vote_count") or 0,"pop":round(m.get("popularity") or 0,1),"genres":m.get("genre_ids") or [],
                    "lang":m.get("original_language") or "","date":m.get("release_date") or m.get("first_air_date") or ""}
    return None
def prov(m):
    us=(get(m["type"]+"/"+str(m["id"])+"/watch/providers").get("results") or {}).get("US") or {}
    ids=[]
    for k in ("flatrate","free","ads"):
        for x in us.get(k) or []:
            if x["provider_id"] not in ids: ids.append(x["provider_id"])
    m["prov"]=ids; return m
ratings=dict(x.split(":") for x in open(os.path.join(ROOT,"taste","imdb-ratings.txt")).read().split())
watch=open(os.path.join(ROOT,"taste","imdb-watchlist.txt")).read().split()
with cf.ThreadPoolExecutor(8) as ex:
    rated=list(ex.map(find, ratings.keys())); wl=list(ex.map(find, watch))
    wl=[m for m in wl if m and m["poster"]]; wl=list(ex.map(prov, wl))
# taste: how far above or below your own average each genre / language / decade sits, shrunk towards zero for small samples
rs=[(m,int(r)) for m,r in zip(rated, ratings.values()) if m]; avg=sum(r for _,r in rs)/len(rs)
def bonus(keyf, scale, cap):
    acc=collections.defaultdict(list)
    for m,r in rs:
        for k in keyf(m): acc[k].append(r-avg)
    out={}
    for k,v in acc.items():
        share=len(v)/len(rs); b=(sum(v)/(len(v)+4))*scale + min(.5, share*1.2)   # likes it more than average + watches a lot of it
        if abs(b)>=.05: out[k]=round(max(-cap,min(cap,b)),2)
    return out
taste={"genres":bonus(lambda m:m["genres"],.5,1.0), "langs":bonus(lambda m:[m["lang"]] if m["lang"]!="en" else [],.5,1.2),
       "decades":bonus(lambda m:[m["date"][:3]] if m["date"] else [],.5,.8)}
seen={m["type"]+str(m["id"]):r for m,r in rs}
out={"built":time.strftime("%Y-%m-%d"),"avg":round(avg,2),"taste":taste,"seen":seen,"watchlist":wl}
open(os.path.join(ROOT,"casa-lobo","assets","taste.js"),"w").write("var TASTE="+json.dumps(out,ensure_ascii=False,separators=(",",":"))+";\n")
pc=collections.Counter(p for m in wl for p in m["prov"])
print("rated",len(rs),"avg",round(avg,2),"watchlist",len(wl),"of",len(watch)); print("taste",json.dumps(taste)); print("providers top",pc.most_common(14))
mine={9,10,119,613,2100,350,2552,73,300}; print("on your services:",sum(1 for m in wl if mine&set(m["prov"])))
