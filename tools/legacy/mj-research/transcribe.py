from faster_whisper import WhisperModel
import json,subprocess,numpy as np
from pathlib import Path
root=Path('/workspace/mj-research')
print('Loading transcription model',flush=True)
model=WhisperModel('base',device='cpu',compute_type='int8',cpu_threads=8)
for bv in ['BV1gr421877U','BV1Sp6TYkETL']:
 print('Transcribing',bv,flush=True)
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(root/(bv+'.mp4')),'-f','f32le','-ac','1','-ar','16000','-'])
 audio=np.frombuffer(raw,dtype=np.float32)
 segments,info=model.transcribe(audio,language='zh',beam_size=3,vad_filter=True)
 rows=[]
 for s in segments:
  rows.append({'start':round(s.start,2),'end':round(s.end,2),'text':s.text})
  if len(rows)%20==0: print(bv,'progress',round(s.end),flush=True)
 (root/(bv+'.transcript.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 print('DONE',bv,len(rows),flush=True)
