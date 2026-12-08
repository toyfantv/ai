cd /d/Claude/itt-renderer/in_this_town; bash tools/ep971/st.sh ${SC:-0.5} "$@" | grep -v HG; python tools/ep971/sheet.py build/ep971/a.jpg "$@"
