#!/usr/bin/env bash
# sheet.sh <scale> <t...>: stills at the times -> build/ep806/sheet.jpg (7 a row, the time on each)
cd "$(dirname "$0")/../.."
SC=$1; shift
bash tools/ep806/st.sh ep806 $SC "$@" > /dev/null 2>&1
python - "$@" <<'PY'
import subprocess, sys
ts = ['%.2f' % float(x) for x in sys.argv[1:]]
fs = [f'build/ep806/stills/t_{t}.jpg' for t in ts]
n = len(fs)
fc = ''.join(f'[{i}]scale=216:384[v{i}];' for i in range(n)) + ''.join(f'[v{i}]' for i in range(n)) + f'xstack=inputs={n}:layout=' + '|'.join(f'{(i % 7) * 216}_{(i // 7) * 384}' for i in range(n)) + ':fill=black'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y'] + sum([['-i', f] for f in fs], []) + ['-filter_complex', fc, 'build/ep806/sheet.jpg'])
print(' '.join(ts))
PY
