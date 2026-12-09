#!/bin/bash
# Richtet die Emulator-Umgebung für das Original ein (Ubuntu/Debian).
# Hatari (GPL) aus den Paketquellen, EmuTOS 1.3 (GPL, freier TOS-Ersatz) von SourceForge.
# Es wird KEIN Original-Atari-TOS benötigt.
set -e
EMU=${EMU:-$HOME/emu}
sudo apt-get install -y hatari xvfb xdotool
mkdir -p "$EMU/hd" "$EMU/shots"
cd "$EMU"
[ -d emutos-256k-1.3 ] || { curl -sL -o emutos.zip https://downloads.sourceforge.net/project/emutos/emutos/1.3/emutos-256k-1.3.zip; unzip -q emutos.zip; }
REPO=$(cd "$(dirname "$0")/../.." && pwd)
cp -r "$REPO/original/TRUCKING/"* "$EMU/hd/"; chmod -R u+w "$EMU/hd"
echo "Fertig. Start mit tools/emulator/run.sh"
