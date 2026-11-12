from pathlib import Path
import hashlib
import json
import re
import shutil
import struct
import zlib

ROOT = Path('/workspace/mj-collection-study')
DEST = ROOT / 'drive-originals'
DEST.mkdir(exist_ok=True)
entries = json.loads((ROOT / 'drive-source-manifest.json').read_text())

def decode_text(raw):
    try:
        return raw.decode('utf-8')
    except UnicodeDecodeError:
        return raw.decode('latin-1')

records = []
for entry in entries:
    src = Path(entry['path'])
    dest = DEST / entry['name']
    shutil.copy2(src, dest)
    data = dest.read_bytes()
    assert len(data) == entry['expected_bytes'], entry['name']
    assert data[:8] == b'\x89PNG\r\n\x1a\n', entry['name']
    offset = 8
    text_fields = []
    chunks = []
    width = height = None
    while offset + 12 <= len(data):
        length = struct.unpack('>I', data[offset:offset + 4])[0]
        kind = data[offset + 4:offset + 8]
        payload = data[offset + 8:offset + 8 + length]
        crc = struct.unpack('>I', data[offset + 8 + length:offset + 12 + length])[0]
        assert crc == zlib.crc32(kind + payload) & 0xffffffff, (entry['name'], kind)
        offset += 12 + length
        chunks.append(kind.decode('ascii'))
        if kind == b'IHDR':
            width, height = struct.unpack('>II', payload[:8])
        elif kind == b'tEXt':
            key, value = payload.split(b'\x00', 1)
            text_fields.append({'keyword': decode_text(key), 'text': decode_text(value)})
        elif kind == b'zTXt':
            key, rest = payload.split(b'\x00', 1)
            text_fields.append({'keyword': decode_text(key), 'text': decode_text(zlib.decompress(rest[1:]))})
        elif kind == b'iTXt':
            key, rest = payload.split(b'\x00', 1)
            compressed, method = rest[:2]
            language, rest = rest[2:].split(b'\x00', 1)
            translated_key, value = rest.split(b'\x00', 1)
            if compressed:
                value = zlib.decompress(value)
            text_fields.append({'keyword': decode_text(key), 'text': value.decode('utf-8'), 'language': decode_text(language)})
        if kind == b'IEND':
            break
    assert chunks[-1] == 'IEND' and offset == len(data), entry['name']
    text_by_key = {v['keyword']: v['text'] for v in text_fields}
    description = text_by_key.get('Description', '')
    job = re.search(r'Job ID:\s*([\w-]+)', description)
    prompt = description[:job.start()].strip() if job else description
    params = dict(re.findall(r'--([a-zA-Z][\w-]*)(?:\s+((?:(?!--)[\s\S])*?))?(?=\s*--|$)', prompt))
    params = {k: v.strip() for k, v in params.items()}
    record = {
        'name': entry['name'], 'drive_url': entry['drive_url'], 'local_path': str(dest),
        'format': 'PNG', 'width': width, 'height': height, 'byte_size': len(data),
        'sha256': hashlib.sha256(data).hexdigest(), 'all_png_chunk_crcs_valid': True,
        'chunks': list(dict.fromkeys(chunks)), 'text_fields': text_fields,
        'author': text_by_key.get('Author'), 'creation_time': text_by_key.get('Creation Time'),
        'prompt_with_parameters': prompt, 'parameters': params,
        'job_id': job.group(1) if job else None,
    }
    records.append(record)
    print(json.dumps({k: record[k] for k in ['name', 'width', 'height', 'byte_size', 'author', 'prompt_with_parameters', 'job_id']}, ensure_ascii=False))

(ROOT / 'GoogleDrive原图元数据.json').write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf-8')
lines = ['# Google Drive 原图与 Midjourney 参数核验', '',
         '来源：[用户提供的文件夹](https://drive.google.com/drive/folders/1JEyQdoOfrBYPhyNnC45IAHZObHIG8bIC)。核验日期：2026-11-10。', '',
         '以下信息直接提取自下载的原始 PNG 字节，不是根据画面推测。全部文件的字节数与 Drive 列表一致，PNG 签名和所有数据块 CRC 校验通过。作者与生成参数是文件内的自述元数据，不是对生成平台或作者身份的独立认证。', '',
         '| 文件 | 尺寸 | 大小（字节） | Description 参数 |',
         '|---|---|---:|---|']
for r in records:
    lines.append(f"| [{r['name']}]({r['drive_url']}) | {r['width']} × {r['height']} | {r['byte_size']:,} | {'有' if r['prompt_with_parameters'] else '无'} |")
for r in records:
    lines.extend(['', f"## {r['name']}", '',
                  f"- 作者字段：{r['author'] or '无'}",
                  f"- 生成时间字段：{r['creation_time'] or '无'}",
                  f"- Job ID：{r['job_id'] or '无'}",
                  f"- SHA-256：`{r['sha256']}`", '',
                  '完整 Description：', '', '```text',
                  next((x['text'] for x in r['text_fields'] if x['keyword'] == 'Description'), '未找到 Description 文本块。'), '```'])
(ROOT / 'GoogleDrive原图参数核验.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
