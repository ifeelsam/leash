#!/usr/bin/env bash
# Synthesised UI sound design (no music): ticks, whooshes, impact. Pure ffmpeg, no assets.
set -euo pipefail
cd "$(dirname "$0")/../public/sfx"
f="ffmpeg -y -loglevel error"
# soft key tick
$f -f lavfi -i "sine=f=2400:d=0.05" -af "afade=t=out:st=0:d=0.05,volume=0.35" tick.wav
# pill / row pop
$f -f lavfi -i "sine=f=620:d=0.14" -af "afade=t=out:st=0.02:d=0.12,volume=0.4" pop.wav
# whoosh (filtered noise sweep)
$f -f lavfi -i "anoisesrc=d=0.9:c=pink:a=0.5" -af "bandpass=f=900:w=1.4,afade=t=in:st=0:d=0.45,afade=t=out:st=0.45:d=0.45,volume=0.55" whoosh.wav
# executed: two quick rising blips
$f -f lavfi -i "sine=f=740:d=0.12" -af "afade=t=out:st=0.03:d=0.09,volume=0.35" ok1.wav
$f -f lavfi -i "sine=f=1110:d=0.22" -af "afade=t=out:st=0.04:d=0.18,volume=0.35" ok2.wav
$f -i ok1.wav -i ok2.wav -filter_complex "[1]adelay=90|90[b];[0][b]amix=inputs=2:normalize=0" ok.wav
rm ok1.wav ok2.wav
# queued: single hollow knock
$f -f lavfi -i "sine=f=330:d=0.3" -af "afade=t=out:st=0.02:d=0.28,volume=0.4" queue.wav
# rejected: deep impact + noise burst
$f -f lavfi -i "sine=f=58:d=1.2" -af "afade=t=in:st=0:d=0.005,afade=t=out:st=0.05:d=1.1,volume=1.0" thud_lo.wav
$f -f lavfi -i "anoisesrc=d=0.5:c=brown:a=0.8" -af "lowpass=f=1800,afade=t=out:st=0:d=0.5,volume=0.7" thud_hi.wav
$f -i thud_lo.wav -i thud_hi.wav -filter_complex "amix=inputs=2:normalize=0,alimiter=limit=0.95" thud.wav
rm thud_lo.wav thud_hi.wav
# rising swell into reveals
$f -f lavfi -i "anoisesrc=d=2.2:c=pink:a=0.5" -af "bandpass=f=500:w=1,afade=t=in:st=0:d=2.0,afade=t=out:st=2.0:d=0.2,volume=0.5" swell.wav
# paper-thin "snap" for a stroke landing
$f -f lavfi -i "sine=f=180:d=0.2" -af "afade=t=out:st=0:d=0.2,volume=0.6" snap.wav
ls
