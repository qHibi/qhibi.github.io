#!/usr/bin/env python3
"""Draft a 4K osu!mania-style chart from an audio file (onset detection + a beat grid).

    python3 tools/autochart.py assets/yume.mp3 assets/yume.chart.json

The result is only a starting point: open chart-editor.html, load the JSON and fix it by ear.
Needs numpy, scipy and ffmpeg.
"""
import json, subprocess, sys
import numpy as np
from scipy import signal

SR = 22050
HOP = 256  # ~11.6 ms


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def bands(y):
    f, t, Z = signal.stft(y, SR, nperseg=1024, noverlap=1024 - HOP)
    M = np.abs(Z)
    edges = [(30, 200), (200, 1800), (1800, 9000)]
    B = np.stack([np.log1p(60 * M[(f >= a) & (f < b)].mean(axis=0)) for a, b in edges])
    return t, B


def flux(B):
    d = np.maximum(0, np.diff(B, axis=1, prepend=B[:, :1]))
    w = np.array([1.0, 1.0, .8])[:, None]
    env = (d * w).sum(axis=0)
    env = signal.savgol_filter(env, 5, 2)
    return np.maximum(env, 0)


def tempo(env, fps):
    e = env - env.mean()
    ac = np.correlate(e, e, 'full')[len(e) - 1:]
    lo, hi = int(fps * 60 / 210), int(fps * 60 / 70)
    seg = ac[lo:hi]
    lag = lo + int(np.argmax(seg))
    bpm = 60 * fps / lag
    while bpm < 100: bpm *= 2
    while bpm > 200: bpm /= 2
    # refine on a fine grid
    best, bb = -1, bpm
    for c in np.arange(bpm - 2, bpm + 2, .02):
        step = fps * 60 / c
        idx = (np.arange(0, len(env) - 1, step)).astype(int)
        s = env[idx].sum()
        if s > best: best, bb = s, c
    return bb


def phase(env, fps, bpm):
    beat = fps * 60 / bpm
    best, off = -1, 0
    for o in np.arange(0, beat, .25):
        idx = (o + np.arange(0, (len(env) - o) // beat) * beat).astype(int)
        s = env[idx].sum()
        if s > best: best, off = s, o
    return off / fps


def main(src, dst):
    y = decode(src)
    dur = len(y) / SR
    t, B = bands(y)
    fps = SR / HOP
    env = flux(B)
    bpm = round(tempo(env, fps), 2)
    off = phase(env, fps, bpm)
    beat = 60 / bpm
    print(f'duration {dur:.1f}s  bpm {bpm}  first beat {off*1000:.0f}ms')

    # onset peaks
    thr = signal.medfilt(env, 41) * 1.35 + env.std() * .25
    pk, _ = signal.find_peaks(env, height=thr, distance=int(fps * beat / 4 * .9))
    strength = env[pk] / (env.max() + 1e-9)

    # quantise to 1/4 beat; keep the strongest per grid slot
    slot = {}
    for p, s in zip(pk, strength):
        k = int(round((t[p] - off) / (beat / 4)))
        if k < 0: continue
        if k not in slot or s > slot[k][1]: slot[k] = (p, s)

    # thin out on-the-off 16ths unless they are strong
    keep = []
    for k in sorted(slot):
        p, s = slot[k]
        on_beat = k % 4 == 0
        on_8th = k % 2 == 0
        if on_beat or (on_8th and s > .12) or s > .3:
            keep.append((k, p, s))

    rng = np.random.default_rng(7)
    lane_last = [-99] * 4
    notes = []
    lane_busy = [-1.0] * 4  # end time of the long note in each lane
    prev_lane = 1
    mid = B[1]
    for k, p, s in keep:
        tm = off + k * beat / 4
        # which band dominates -> low sounds go to the outer-left lanes, bright ones to the right
        w = B[:, p]
        tone = (w[2] * 2 + w[1]) / (w.sum() + 1e-9)
        order = [0, 1, 2, 3] if tone < .45 else [3, 2, 1, 0]
        cands = [l for l in order if lane_busy[l] <= tm and k - lane_last[l] >= 2]
        if not cands:
            continue
        # prefer moving to a neighbouring lane over repeating, with some randomness
        cands.sort(key=lambda l: (abs(l - prev_lane) == 0, abs(l - prev_lane) > 2, rng.random()))
        lane = cands[0]
        # long note if the mid band stays high for at least ~1 beat after the onset
        e0 = mid[p]
        q, hold = p + 1, 0
        while q < len(mid) and mid[q] > e0 * .72 and (q - p) / fps < beat * 6:
            q += 1
        hold = (q - p) / fps
        end = None
        if hold >= beat * 1.0 and s > .15:
            ek = int(round((tm + hold - off) / (beat / 2)))
            end_t = off + ek * beat / 2
            if end_t - tm >= beat * .9:
                end = end_t
        n = [round(tm * 1000), lane] + ([round(end * 1000)] if end else [])
        notes.append(n)
        lane_last[lane] = k
        prev_lane = lane
        if end: lane_busy[lane] = end + beat / 8
        # accent chord on strong downbeats
        if k % 8 == 0 and s > .6:
            other = [l for l in range(4) if l != lane and lane_busy[l] <= tm]
            if other:
                l2 = min(other, key=lambda l: abs(l - (3 - lane)))
                notes.append([round(tm * 1000), l2]); lane_last[l2] = k

    notes.sort(key=lambda n: (n[0], n[1]))
    out = {
        'version': 1, 'title': 'Yume wo Tabanete', 'artist': 'Kessoku Band', 'keys': 4,
        'audio': 'assets/yume.mp3',
        'bpm': [{'t': round(off * 1000), 'bpm': bpm}],
        'notes': notes,
        'note': 'auto-generated draft; refine it in chart-editor.html',
    }
    with open(dst, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    ln = sum(1 for n in notes if len(n) > 2)
    print(f'{len(notes)} notes ({ln} long) -> {dst}  avg {len(notes)/dur:.2f}/s')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
