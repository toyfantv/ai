"""web/episodes/ep997.js = _head.js (imports + ep927's pose helpers) + _body.js, with ep927's helmet fit at @@FIT@@"""
src = open('web/episodes/ep927.js', encoding='utf8').read()
i = src.index('  const fitHelm = (c)'); j = src.index('\n  };', i) + 5
b = open('tools/ep997/_body.js', encoding='utf8').read().replace('@@FIT@@', src[i:j])
open('web/episodes/ep997.js', 'w', encoding='utf8', newline='\n').write(open('tools/ep997/_head.js', encoding='utf8').read() + b)
