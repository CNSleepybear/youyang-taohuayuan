"""Assemble a local, self-contained runtime after generating the two web previews.

Run from the project directory. Only the interactive viewer, its assets, the
loopback launcher and source notices go into the package. No network or Git.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import gzip
import json
import os
import re
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent.parent
STEM = '酉阳老城-本机漫游-1216'
VERSION = '2026.12.16'
FILM = 'youyang-1216.mp4'
TARGET = ROOT.parent/'发布素材'/(STEM+'.zip')
START = '''酉阳老城 · 从城南走到桃花源
2026.12.16　仅供本机体验

先把整个文件夹解压到本机。启动三维漫游需要 Node.js。
Windows 用户双击「启动酉阳老城.cmd」，也可在此目录运行 node tools/serve.cjs 7187
用浏览器打开终端显示的本机地址。使用结束后可关闭命令窗口。
页面需要 WebGL 2、浮点缓冲和 gzip 解压能力，建议开启浏览器硬件加速。
如设备无法启动三维画面，可以直接观看 youyang-1216.mp4。

开场选择「碧津漫步」，从广场内街经六个停留点走到河街，约两分半。
按 G 选地点或路线，WASD 行走，空格暂停或接回长线，H 隐藏界面，P 保存照片。
抵达碧津桥附近按 T 切换年代，B 看旧照构图，R 回正。手机上轻触相应按钮。
在旧照机位按 V 切至沿河雪景，T 对照雪后与绿叶。按 B 回步道。
在导览中选「河街逐栋」或搜 H01 至 H13。前后箭头换段，V 换面，走动退出。
搜「天桥」可选桥面，搜「碧津天桥」等具体桥名可选楼梯口。前后箭头换桥。
按 W 或向前推摇杆上楼，按空格自动下桥并接回漫游。方位按模型标注。
在河畔石阶或雅浦泉附近按 B 进入对照机位。五级下水阶按通行需要推演。
长线走完约需 21 至 22 分钟，手机建议从「流畅」画质开始。

本场景为艺术化复原。1983 年仅推演了桥头局部，建筑和道路未逐栋实测。
环境声为异地录音与合成混音。现场影像仅作建模参照，未随包分发。
原创代码采用 GPL-3.0-only，许可全文见 LICENSE。原创美术与影片单独保留权利。
资料与素材出处见 town/SOURCES.md、town/ART.md 和 CREDITS.md。
源码见 https://github.com/CNSleepybear/youyang-taohuayuan
字体和引擎许可见 dayou/OFL.txt 与 vendor/LICENSE。版本及文件指纹见 version.json。
'''


def check(value, message):
    if not value:
        raise ValueError(message)


def info(blob):
    return {'bytes': len(blob), 'sha256': sha256(blob).hexdigest()}


def export_files(audit):
    # Keep to the known runtime folders. Never walk the parent workspace,
    # a developer's scratch folder, source scans, Blender or test fixtures.
    out = {}

    def put(name, payload):
        check(name not in out and payload, 'Missing or duplicated '+name)
        out[name] = payload if isinstance(payload, bytes) else payload.encode('utf-8')

    def add(f):
        name = f.relative_to(ROOT).as_posix()
        check(f.is_file() and f.resolve() == f, 'Unexpected file '+name)
        raw = f.read_bytes()
        if name.endswith('.gz'):
            decoded = gzip.decompress(raw)
            check(decoded, 'Empty gzip '+name)
            if name.startswith('town/baked/'):
                magic = b'YYN1' if name.endswith('.lamps.gz') else b'YYB1'
                check(decoded.startswith(magic), 'Light field header '+name)
        if name.endswith('.webp'):
            check(raw[:4] == b'RIFF' and raw[8:12] == b'WEBP', 'Invalid texture '+name)
        put(name, raw)

    scene = json.loads((ROOT/'town/baked/surveys.json').read_text('utf-8'))
    for key, record in scene['zones'].items():
        check(record['settings'] == dict(spp=96, paths=24, bounces=6, lamp_samples=8), 'Samples '+key)
        for suffix in ('.bin.gz', '.lamps.gz'):
            name = key+suffix
            dst = 'town/baked/'+name
            add(ROOT/dst)
            check(info(out[dst]) == record['files'][name], 'Fingerprint '+dst)
    check(len(scene['zones']) == 77, 'Light map inventory changed')
    for expr in ('dayou/*.js', 'dayou/*.css', 'dayou/*.ttf', 'dayou/OFL.txt',
                 'dayou/maps/*.webp', 'dayou/maps/bounce.bin.gz', 'dayou/maps/relief.bin',
                 'dayou/audio/*.wav', 'dayou/audio/*.mp3', 'town/*.js', 'town/*.css',
                 'town/*.ttf', 'town/*.bin.gz', 'town/audio/*.mp3', 'town/textures/*.webp',
                 'town/textures/scans/*.webp', 'town/ART.md', 'town/baked/surveys.json',
                 'vendor/three.*.min.js', 'vendor/LICENSE', 'tools/serve.cjs', 'bijin-1215.webp',
                 'town/intervals.csv', 'LICENSE', 'CREDITS.md'):
        for f in sorted(ROOT.glob(expr)):
            add(f)
    index = (ROOT/'index.html').read_text('utf-8')
    video = re.search(r'href="([^"]+\.mp4)" class="watch"', index).group(1)
    check(video == FILM or audit and video == 'film.mp4', 'Build the new fallback film before packaging')
    add(ROOT/video)
    check(b'ftyp' == out[video][4:8], 'Invalid movie')
    # A local build has no hosted canonical page or external sharing preview.
    index = re.sub(r'(?m)^  <(?:link rel="canonical"|meta property="og:)[^\n]+\n', '', index)
    put('index.html', index)
    for name, blob in out.items():
        if name.endswith('.js'):
            imports = re.findall(r'''["']([.]{1,2}/[^'"\n]+?\.js)["']''', blob.decode('utf-8'))
            for ref in imports:
                target = ((ROOT/name).parent/ref).resolve().relative_to(ROOT).as_posix()
                check(target in out, f'{name} imports missing {target}')
    for item in re.findall(r'(?:src|href)="(\./[^"]+)"', index):
        check(item[2:] in out, 'Missing '+item)
    check(sum(k.endswith('.gz') for k in out) == 159, 'Packed scene inventory changed')
    check(all(name in out for name in ('dayou/OFL.txt', 'town/ART.md', 'vendor/LICENSE',
          'tools/serve.cjs', 'bijin-1215.webp', 'town/district-worker.js')), 'Missing required files')
    source = (ROOT/'town/SOURCES.md').read_text('utf-8')
    source = re.sub(r'\[([^\]]+)\]\(\.\./tools/([^)]*)\)', r'\1 (开发工程 tools/\2)', source)
    put('town/SOURCES.md', source)
    check(b'GPL-3.0-only' in out['CREDITS.md'] and b'GNU GENERAL PUBLIC LICENSE' in out['LICENSE'],
          'Review distribution notices')
    put('启动酉阳老城.cmd', '@echo off\r\ncd /d "%~dp0"\r\nwhere node >nul 2>nul\r\n'
        'if errorlevel 1 (\r\n  echo Please install Node.js or play '+FILM+'.\r\n  pause\r\n  exit /b 1\r\n)\r\n'
        'node tools\\serve.cjs 7187 --open\r\nif errorlevel 1 pause\r\n')
    put('先读我.txt', '\ufeff'+START.replace('\n', '\r\n'))
    manifest = {k: info(v) for k, v in sorted(out.items())}
    put('version.json', json.dumps({'version': VERSION, 'local': True, 'files': manifest},
                                   ensure_ascii=False, indent=2)+'\n')
    return out


def build(files, target, unpack):
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as stage:
        draft = Path(stage)/target.name
        with zipfile.ZipFile(draft, 'w') as z:
            for name, raw in sorted(files.items()):
                already = name.endswith(('.webp', '.mp4', '.gz', '.mp3'))
                method = zipfile.ZIP_STORED if already else zipfile.ZIP_DEFLATED
                member = zipfile.ZipInfo(STEM+'/'+name, (2026, 12, 16, 0, 0, 0))
                member.external_attr = 0o100644 << 16
                z.writestr(member, raw, compress_type=method)
        with zipfile.ZipFile(draft) as z:
            check(len(z.namelist()) == len(files), 'Missing archive members')
            for name, raw in files.items():
                check(z.read(STEM+'/'+name) == raw, 'Archive mismatch '+name)
            if unpack:
                folder = Path(unpack)
                check(not (folder/STEM).exists(), 'Choose a new extraction directory')
                z.extractall(folder)
        os.replace(draft, target)
    receipt = info(target.read_bytes())
    target.with_suffix('.zip.sha256').write_text(receipt['sha256']+'  '+target.name+'\n', encoding='utf-8')
    print('Verified', target, receipt)


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--audit', action='store_true', help='Read and verify without writing a build')
    parser.add_argument('--unpack', help='Extract a verified test copy under this directory')
    args = parser.parse_args()
    files = export_files(args.audit)
    print('Checked', len(files), 'files,', sum(map(len, files.values())), 'bytes')
    for k in ('dayou/', 'town/', 'vendor/', 'town/baked/', 'town/textures/'):
        print(k, sum(len(v) for name, v in files.items() if name.startswith(k)))
    if not args.audit:
        build(files, TARGET, args.unpack)
