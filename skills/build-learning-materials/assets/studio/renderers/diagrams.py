"""Relationship-aware diagrams. Nodes and edges are authored data, not guessed."""
from html import escape as e
def render(d):
 kind=d['type'];nodes=d['nodes'];edges=d.get('edges',[])
 if kind not in ['flow','state','containment','comparison']:raise ValueError('Unknown diagram type')
 ids=[n['id'] for n in nodes]
 if len(ids)!=len(set(ids)) or not ids:raise ValueError('Diagram nodes need unique IDs')
 if any(x['from'] not in ids or x['to'] not in ids or not x.get('label') for x in edges):raise ValueError('Edges require endpoints and meaning')
 if kind=='comparison':
  if edges:raise ValueError('Comparison uses alternatives, not flow edges')
  return '<div class="diagram alternatives">'+''.join(f'<article><h3>{e(n["label"])}</h3><p>{e(n.get("detail",""))}</p></article>' for n in nodes)+'</div>'
 if kind=='containment':
  parents={n['id']:n.get('parent') for n in nodes}
  for ident in ids:
   seen=set();cursor=ident
   while cursor is not None:
    if cursor in seen or cursor not in parents:raise ValueError('Invalid containment tree')
    seen.add(cursor);cursor=parents[cursor]
  def children(parent):return ''.join('<div class="container-node"><b>'+e(n['label'])+'</b><p>'+e(n.get('detail',''))+'</p>'+children(n['id'])+'</div>' for n in nodes if n.get('parent')==parent)
  if edges:raise ValueError('Containment is expressed by parent, not arrows')
  return '<figure class="diagram">'+children(None)+'<figcaption>'+e(d['caption'])+'</figcaption></figure>'
 # Authored coordinates preserve domain-specific geometry; labels remain text.
 out='<figure class="diagram"><svg viewBox="0 0 900 380" role="img" aria-label="'+e(d['caption'],quote=True)+'">'
 positions={n['id']:(n['x'],n['y']) for n in nodes}
 for x in edges:
  a,b=positions[x['from']],positions[x['to']];dx,dy=b[0]-a[0],b[1]-a[1];length=(dx*dx+dy*dy)**.5
  if not length:raise ValueError('Use distinct node positions; self-transitions need a custom component')
  ux,uy=dx/length,dy/length;end=(b[0]-ux*75,b[1]-uy*45)
  out+=f'<path d="M{a[0]+ux*75},{a[1]+uy*45} L{end[0]},{end[1]}" class="edge"/><path d="M{end[0]-ux*12-uy*6},{end[1]-uy*12+ux*6} L{end[0]},{end[1]} L{end[0]-ux*12+uy*6},{end[1]-uy*12-ux*6}" class="edge"/><text x="{(a[0]+b[0])/2}" y="{(a[1]+b[1])/2-12}" text-anchor="middle">{e(x["label"])}</text>'
 for n in nodes:
  x,y=n['x'],n['y'];out+=f'<rect x="{x-75}" y="{y-35}" width="150" height="70" rx="{35 if kind=="state" else 10}"/><text x="{x}" y="{y+6}" text-anchor="middle">{e(n["label"])}</text>'
 return out+'</svg><figcaption>'+e(d['caption'])+'</figcaption></figure>'
