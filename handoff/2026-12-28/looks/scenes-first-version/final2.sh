P=../r3d/bin/python
while pgrep -f final.sh >/dev/null; do sleep 2; done
for j in "lab.py cards 1.5 128 1.1 2" "lab.py cardsm 2 128 1.1 2" "lab.py dial 1.5 128 1.1 2" "lab.py dialm 2.5 160 1.1 2" "cloche.py desk 1.5 128 1.28 3" "cloche.py phone 2.5 160 1.28 3"; do $P $j; n=$(echo $j | cut -d' ' -f2); [ "${j%% *}" = cloche.py ] && n=cl_$n; cp ../out/$n.png ../out/f/; done
