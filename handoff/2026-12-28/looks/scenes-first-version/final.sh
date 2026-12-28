P=../r3d/bin/python; mkdir -p ../out/f
for j in "lab.py desk 1.5 160 1.2 2" "lab.py deskm 2.5 160 1.2 2" "lab.py studio 1.5 128 1.1 2" "lab.py studiom 2.5 160 1.1 2" "lab.py today 1.5 128 1.15 2" "lab.py todaym 2.5 160 1.15 2"; do $P $j; n=$(echo $j | cut -d' ' -f2); cp ../out/$n.png ../out/f/; cp ../out/$n.json ../out/f/ 2>/dev/null; done
