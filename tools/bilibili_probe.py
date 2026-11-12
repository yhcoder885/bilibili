#!/usr/bin/env python3
"""Probe public Bilibili media, or inspect/decode an already downloaded file."""
import argparse
import gzip
import json
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path


def request(url, limit=None, extra=None):
    headers = {'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.bilibili.com/'}
    headers.update(extra or {})
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=25) as response:
        data = response.read(limit) if limit else response.read()
        info = {'status': response.status, 'content_type': response.headers.get('Content-Type'),
                'bytes_read': len(data)}
    if limit is None and data[:2] == b'\x1f\x8b':
        data = gzip.decompress(data)
    return data, info


def inspect_file(path):
    output = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'stream=codec_type,codec_name,width,height:format=duration', '-of', 'json', str(path)
    ], stderr=subprocess.PIPE)
    return json.loads(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bvid', nargs='?', help='BV identifier, not a signed media URL')
    parser.add_argument('--probe-media', action='store_true', help='Read only the first 64 KiB')
    parser.add_argument('--download', type=Path, help='Explicitly download the highest available DASH video')
    parser.add_argument('--local', type=Path, help='Inspect an existing local media file')
    parser.add_argument('--frame', type=Path, help='Extract one frame from --local or --download')
    parser.add_argument('--time', type=float, default=2.0, help='Frame timestamp in seconds')
    args = parser.parse_args()
    if bool(args.bvid) == bool(args.local):
        parser.error('Provide either bvid or --local')
    if args.local and (args.download or args.probe_media):
        parser.error('--local cannot be combined with network options')
    if args.frame and not (args.local or args.download):
        parser.error('--frame requires --local or --download')
    if args.bvid and not re.fullmatch(r'BV[0-9A-Za-z]{10}', args.bvid):
        parser.error('Invalid BV identifier')
    if args.time < 0:
        parser.error('--time must be non-negative')
    result = {'bvid': args.bvid} if args.bvid else {'local_file': str(args.local)}
    phase = 'local_inspection'
    try:
        media_path = args.local
        if args.bvid:
            phase = 'page'
            body, result['page'] = request(f'https://www.bilibili.com/video/{args.bvid}/')
            html = body.decode('utf-8', 'replace')
            match = re.search(r'window\.__INITIAL_STATE__\s*=\s*', html)
            if match:
                state, _ = json.JSONDecoder().raw_decode(html[match.end():])
                video = state['videoData']
            else:
                phase = 'metadata_api'
                body, result['metadata_api'] = request(
                    f'https://api.bilibili.com/x/web-interface/view?bvid={args.bvid}')
                data = json.loads(body)
                if data.get('code') != 0:
                    raise ValueError(f'Metadata API code {data.get("code")}')
                video = data['data']
            result.update(title=video['title'], cid=video['cid'],
                          duration_seconds_reported=video.get('duration'))
            phase = 'playback_api'
            body, info = request('https://api.bilibili.com/x/player/playurl?'
                                 f'bvid={args.bvid}&cid={video["cid"]}&qn=80&fnval=16')
            data = json.loads(body)
            result['playback_api'] = {**info, 'code': data.get('code')}
            if data.get('code') != 0:
                raise ValueError(f'Playback API code {data.get("code")}')
            streams = ((data.get('data') or {}).get('dash') or {}).get('video') or []
            result['available_video_streams'] = [
                {k: s.get(k) for k in ('id', 'width', 'height', 'codecs')} for s in streams]
            if args.probe_media or args.download:
                if not streams:
                    raise ValueError('No public DASH video stream returned; access may be limited')
                # Prefer AVC at the selected resolution; do not print or persist signed URLs.
                stream = max(streams, key=lambda s: (s.get('width', 0) * s.get('height', 0),
                             str(s.get('codecs', '')).startswith('avc')))
                url = stream.get('baseUrl') or stream.get('base_url')
                if not url:
                    raise ValueError('No media URL in selected stream')
                if url.startswith('//'):
                    url = 'https:' + url
                if args.probe_media:
                    phase = 'media_probe'
                    head, info = request(url, 65536, {'Range': 'bytes=0-65535'})
                    result['media_probe'] = {**info, 'mp4_header': b'ftyp' in head[:64]}
                    if not result['media_probe']['mp4_header']:
                        raise ValueError('Media response did not have the expected MP4 header')
                if args.download:
                    phase = 'download'
                    if args.download.exists():
                        raise FileExistsError('Output already exists; choose a new path')
                    args.download.parent.mkdir(parents=True, exist_ok=True)
                    partial = args.download.with_name(args.download.name + '.part')
                    if partial.exists():
                        raise FileExistsError('Partial output already exists; choose a new path')
                    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0',
                                                              'Referer': 'https://www.bilibili.com/'})
                    try:
                        with urllib.request.urlopen(req, timeout=30) as response, partial.open('xb') as out:
                            while chunk := response.read(1024 * 1024):
                                out.write(chunk)
                        result['download_probe'] = inspect_file(partial)
                        partial.rename(args.download)
                    except Exception:
                        partial.unlink(missing_ok=True)
                        raise
                    media_path = args.download
                    result['download'] = {'path': str(media_path), 'bytes': media_path.stat().st_size,
                                          'audio_included': False}
        if media_path:
            phase = 'local_inspection'
            result['local_probe'] = inspect_file(media_path)
        if args.frame:
            phase = 'frame_decode'
            if args.frame.exists():
                raise FileExistsError('Frame output already exists; choose a new path')
            args.frame.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-n', '-ss', str(args.time), '-i', str(media_path),
                            '-frames:v', '1', str(args.frame)], check=True, capture_output=True)
            if not args.frame.exists():
                raise ValueError('No frame produced; timestamp may be outside the media duration')
            result['frame'] = {'path': str(args.frame), 'bytes': args.frame.stat().st_size}
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except Exception as error:
        result['error_phase'] = phase
        result['error_type'] = type(error).__name__
        if isinstance(error, urllib.error.HTTPError):
            result['http_status'] = error.code
        elif isinstance(error, (ValueError, FileExistsError)):
            result['message'] = str(error)
        # URL-bearing exception messages and responses are deliberately not printed.
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 1


if __name__ == '__main__':
    sys.exit(main())
