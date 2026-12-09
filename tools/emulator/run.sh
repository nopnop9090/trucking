#!/bin/bash
# Startet das Original headless in Hatari (ST, 1 MB, Monochrom 640x400, EmuTOS deutsch).
# Bedienung über tools/emulator/st.sh (Tasten, Text, Screenshots).
EMU=${EMU:-$HOME/emu}
export DISPLAY=${DISPLAY:-:99}
pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1024x768x24 >/dev/null 2>&1 &); sleep 1
rm -f "$EMU/cmd.fifo"
SDL_AUDIODRIVER=dummy hatari --confirm-quit false --sound off --machine st --memsize 1024 \
  --tos "$EMU/emutos-256k-1.3/etos256de.img" --monitor mono --mono \
  --harddrive "$EMU/hd" --gemdos-drive C --protect-hd off \
  --auto 'C:\TRUCKING.PRG' --screenshot-dir "$EMU/shots" --cmd-fifo "$EMU/cmd.fifo" \
  --statusbar false --drive-led false -z 1 --borders false >"$EMU/hatari.log" 2>&1 &
echo $! > "$EMU/hatari.pid"
