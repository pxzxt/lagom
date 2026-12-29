import json,hashlib,os
# racine du dépôt, où que soit le clone
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def add(mod, cards, decks=()):
    p=f'{ROOT}/src/know-{mod}.json'; d=json.load(open(p))
    have={x['id'] for x in d['cards']}; keys={(x.get('q') or x.get('name') or x.get('event') or x.get('text') or '').strip().lower() for x in d['cards']}
    for dk in decks:
        if dk['id'] not in [x['id'] for x in d['decks']]: d['decks'].append(dk)
    n=0
    for c in cards:
        k=(c.get('q') or c.get('name') or c.get('event') or c.get('text')).strip()
        if k.lower() in keys: continue
        c['id']=c['deck']+'-'+hashlib.md5(k.encode()).hexdigest()[:8]
        if c['id'] in have: continue
        d['cards'].append(c); have.add(c['id']); keys.add(k.lower()); n+=1
    json.dump(d,open(p,'w'),ensure_ascii=False,indent=0)
    ip=f'{ROOT}/src/know-index.json'; idx=json.load(open(ip))
    for m in idx:
        if m['id']==mod: m['count']=len(d['cards'])
    json.dump(idx,open(ip,'w'),ensure_ascii=False)
    print(mod,'+',n,'=',len(d['cards']))
F=lambda deck,q,a,w,n: dict(type='fact',deck=deck,q=q,a=a,wrong=w,note=n)
K=lambda deck,name,df,ex,tip=None: dict(type='concept',deck=deck,name=name,**{'def':df},ex=ex,**({'tip':tip} if tip else {}))
S=lambda deck,text,answer,note: dict(type='case',deck=deck,text=text,answer=answer,note=note)
D=lambda deck,year,event,note: dict(type='date',deck=deck,year=year,event=event,note=note)
