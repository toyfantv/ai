#!/usr/bin/env bash
# look.sh <scale> <t...>: stills at those times, then build/ep782/sheet.jpg of just them
cd "$(dirname "$0")/../.."
SC=$1; shift
bash tools/ep782/st.sh $SC "$@" | grep -i "error\|pageerror"; python tools/ep782/sheet.py "$@"
