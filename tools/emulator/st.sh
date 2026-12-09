#!/bin/bash
# Hilfsbefehle: st.sh key <keysym> | click <x> <y> | type <text> | shot <name>
export DISPLAY=:99
W=$(xdotool search --name hatari | head -1)
case $1 in
  key) xdotool windowfocus --sync $W 2>/dev/null; xdotool key --window $W $2 ;;
  type) xdotool windowfocus --sync $W 2>/dev/null; xdotool type --delay 80 --window $W "$2" ;;
  click|hover) # Host-Zeiger nur innerhalb des Fensters in 8er-Schritten bewegen: erst nach (0,0), dann zum Ziel
        x=639; y=399; xdotool mousemove --window $W $x $y; sleep 0.1
        while [ $x -gt 0 ] || [ $y -gt 0 ]; do x=$(( x>8?x-8:0 )); y=$(( y>8?y-8:0 )); xdotool mousemove --window $W $x $y; sleep 0.01; done
        while [ $x -lt $2 ] || [ $y -lt $3 ]; do x=$(( x+8<$2?x+8:$2 )); y=$(( y+8<$3?y+8:$3 )); xdotool mousemove --window $W $x $y; sleep 0.01; done
        sleep 0.3; [ "$1" = click ] && xdotool click 1 ;;
  shot) echo "hatari-shortcut screenshot" > ${EMU:-$HOME/emu}/cmd.fifo; sleep 1.5; f=$(ls -t ${EMU:-$HOME/emu}/shots/grab*.png | head -1); mv "$f" ${EMU:-$HOME/emu}/shots/$2.png; echo ${EMU:-$HOME/emu}/shots/$2.png ;;
esac
# step <key> <name>: Taste drücken, warten, Screenshot
if [ "$1" = step ]; then "$0" key $2; sleep ${4:-2}; "$0" shot $3 >/dev/null; fi
