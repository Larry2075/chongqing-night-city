"""Rebuild checked WGS84 geometry. Dev dependencies: shapely.
Input: OSM map API XML cached at /tmp/cq-rivers-map.osm. For terrain see prepare-relief.py.
This script does not use imagery. For the optional satellite comparison see docs/relief.md. Units retain the existing scene scale.
"""
import json, xml.etree.ElementTree as ET
from pathlib import Path
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]
r=ET.parse('/tmp/cq-rivers-map.osm').getroot()
nodes={n.get('id'):(float(n.get('lon')),float(n.get('lat'))) for n in r.findall('node')}
ways={w.get('id'):w for w in r.findall('way')}
origin=[106.57512184239037,29.5649409009097]; scale=[34865.67662295764,38850.105189991904]
def xy(p):return [(p[i]-origin[i])*scale[i] for i in range(2)]
def ring(w):return [xy(nodes[n.get('ref')]) for n in w.findall('nd') if n.get('ref') in nodes]
def tags(w):return {t.get('k'):t.get('v') for t in w.findall('tag')}
def rounded(p):return [[round(x,2),round(z,2)] for x,z in list(p.exterior.coords)[:-1]]
water=unary_union([Polygon(ring(ways[k])).buffer(0) for k in ['31258061','34095908']])
lands=box(-650,-520,1100,1450).difference(water)
land={('nanan' if p.centroid.x>0 else 'jiangbei' if p.centroid.y>0 else 'peninsula'):p.simplify(.5,preserve_topology=True) for p in lands.geoms}
buildings=[];landmarks=[]
for id,w in ways.items():
 t=tags(w)
 if not t.get('building'):continue
 ps=ring(w)
 if len(ps)<4:continue
 p=Polygon(ps).buffer(0)
 if p.geom_type!='Polygon' or p.area<.5 or not box(-640,-510,1090,1440).covers(p):continue
 cx,cz=p.centroid.coords[0]
 if not any(l.covers(p.centroid) for l in land.values()):continue
 if -175<cx<145 and -200<cz<35:continue
 try:h=float(t.get('height','').replace('m','').strip())*.35;known=True
 except ValueError:
  try:h=float(t.get('building:levels',''))*3.3*.35;known=True
  except ValueError:h=(11 if t.get('historic') else 30)*.35;known=False # explicit type estimate, overridden by building-survey
 buildings.append([int(id),rounded(p),round(max(2,min(h,155)),2),t.get('name',''),known])
 if '塔楼' in t.get('name','') or t.get('name')=='重庆大剧院':landmarks.append([t['name'],round(cx,2),round(cz,2),round(h,2)])
geo={'origin':origin,'scale':scale,'verticalScale':.35,'waterDatum':170,'bounds':[-650,-520,1100,1450],'lands':{n:rounded(p) for n,p in land.items()},'landmarks':landmarks}
(ROOT/'data/geography.js').write_text('// WGS84 survey, © OpenStreetMap contributors (ODbL). Scene axes run east / up / north.\nexport const geography = '+json.dumps(geo,separators=(',',':'),ensure_ascii=False)+';\n')
(ROOT/'data/river-buildings.js').write_text('// WGS84 footprints © OpenStreetMap contributors, ODbL. Heights without source tags are estimated.\nexport const riverBuildings = '+json.dumps(buildings,ensure_ascii=False,separators=(',',':'))+';\n')
print('buildings',len(buildings))
