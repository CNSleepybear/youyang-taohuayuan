"""Author mono point sounds, separate from the existing stereo surroundings.

Python 3, numpy and a local ffmpeg with libmp3lame. See town/SOURCES.md
for the CC0 sources. Save their high-quality previews as <sound-id>.mp3.
Only the beginning of each file (max 58 s) is needed.
"""
from pathlib import Path
import argparse
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT/'town'/'audio'
RATE = 32000


def read(num, start, length):
    command = [args.ffmpeg, '-v', 'error', '-nostdin', '-i', str(args.refs / f'{num}.mp3'),
               '-ss', str(start), '-t', str(length), '-ar', str(RATE), '-ac', '1',
               '-f', 'f32le', 'pipe:1']
    samples = np.frombuffer(subprocess.check_output(command), dtype='<f4')
    if len(samples) < round(length*RATE)-1:
        raise ValueError(f'Insufficient material in {num} at {start}')
    return samples.astype('f8')


def level(x):
    return np.sqrt(np.mean(x*x))


def sound(name, material, hp, lp, peak=-20, fade=.035):
    x = np.asarray(material)
    n = round(RATE*fade)
    edge = np.sin(np.linspace(0, np.pi/2, n))**2
    x[:n] *= edge
    x[-n:] *= edge[::-1]
    # Smooth 24 dB / octave rumble and air cuts. Preserve the high ringing
    # partials of the cup. Treat field beds as distant, diffuse sources.
    f = np.maximum(.01, np.fft.rfftfreq(len(x), 1/RATE))
    curve = 1/np.sqrt((1+(hp/f)**8)*(1+(f/lp)**8))
    x = np.fft.irfft(np.fft.rfft(x)*curve, n=len(x))
    x *= min(.92/np.abs(x).max(), 10**(peak/20)/level(x))
    x = np.tanh(x*1.027)
    assert np.isfinite(x).all()
    cmd = [args.ffmpeg, '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
           '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '88k', '-map_metadata', '-1', str(OUT / (name+'.mp3'))]
    subprocess.run(cmd, input=x.astype('<f4').tobytes(), check=True)
    print(name, f'{len(x)/RATE:.2f} s, {20*np.log10(level(x)):.1f} dB RMS')


def build():
    OUT.mkdir(exist_ok=True)
    sound('cup', read(460241, 1.813, .756), 285, 12400, -16, .011)
    sound('pour', read(634133, .321, 4.817), 168, 10500, -18)
    sound('kettle', read(827379, 8.7, 10.29), 162, 6850)
    sound('tiles', read(466241, 26.61, 21.932), 171, 11900)
    sound('sill', read(569313, 2.19, 18.785), 440, 9700)
    sound('spout', read(349074, 11.7, 13.234), 261, 9100)
    sound('sparrows', read(737211, .24, 9.311), 1690, 9700)
    sound('fan', read(873136, .08, 15.412), 61, 6550)
    sound('coach', read(831721, 2.007, 10.76), 48, 3640, -19, .32)
    sound('tyres', read(436526, 2.1, 12.26), 314, 7550)
    # No one conversation should dominate. Mix asynchronous layers at a
    # distance, with the high frequency falloff of an open shop doorway.
    beds = [read(731627, start, 13.12) for start in (.37, 14.26, 31.71)]
    sound('dining', sum(x/level(x) for x in beds), 263, 1540)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--refs', type=Path, default=ROOT.parent/'tools'/'youyang-study'/'refs')
    p.add_argument('--ffmpeg', default='ffmpeg')
    args = p.parse_args()
    build()

