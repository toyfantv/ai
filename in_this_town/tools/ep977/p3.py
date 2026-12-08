p='web/episodes/ep977.js'; s=open(p,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("qn('sy', 0.37)","qn('sy', 0.32)")
r("h[0] - 0.95, h[1] + 0.04, h[2] + 1.0 - 0.06 * u]","h[0] - 0.95, h[1] + 0.0, h[2] + 0.78 - 0.05 * u]")
r("W.phone.position.copy(hp).add(v3(0.03 * S, 0.02 * S, 0.03 * S))","W.phone.position.copy(hp).add(v3(0.0, -0.04 * S, 0.06 * S))")
r("W.arcL.intensity = live ? (gl ? 16 : 10)","W.arcL.intensity = live ? (nm === 'sill' || nm === 'twist' ? 7 : gl ? 16 : 10)")
open(p,'w',encoding='utf8',newline='\n').write(s)
