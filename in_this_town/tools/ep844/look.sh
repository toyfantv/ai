#!/usr/bin/env bash
# look.sh <sheet name> <scale> <t...>: stills on the Intel graphics (st.sh) + a contact sheet build/ep844/<name>.jpg
cd "$(dirname "$0")/../.."
N=$1; SC=$2; shift 2
bash tools/ep844/st.sh ep844 $SC "$@" | grep -i -e "error" -e "exception" | head
python tools/sheet.py build/ep844 build/ep844/$N.jpg "$@" 2>/dev/null
