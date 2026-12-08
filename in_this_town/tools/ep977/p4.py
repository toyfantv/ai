p='web/episodes/ep977.js'; s=open(p,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("A([p.x + 4.2, 1.35, p.z - 1.6], [p.x - 0.2, 1.1, p.z + 0.15], 44)","A([p.x + 5.3, 1.25, p.z - 2.0], [p.x - 0.1, 0.72, p.z + 0.05], 44)")
r("k = ease(39.0, 39.75, t), s = W.seat","k = ease(39.4, 40.0, t), s = W.seat")
r("ease(38.95, 39.3, t)), v3(0.4, -1, 0)","ease(39.4, 39.65, t)), v3(0.4, -1, 0)")
r("c.torso.rotation.z = 0.04 * Math.sin(st * PI); fold(1);","for (const i of [0, 1]) c.legs[i].rotation.z -= Math.sign(c.legs[i].position.x) * qn('in', 0.1); c.torso.rotation.z = 0.04 * Math.sin(st * PI); fold(1);")
r("qn('ex', 1.16)","qn('ex', 1.22)")
open(p,'w',encoding='utf8',newline='\n').write(s)
