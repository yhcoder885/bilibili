from faster_whisper import WhisperModel,BatchedInferencePipeline
import json,subprocess,numpy as np
from pathlib import Path
root=Path('/workspace/mj-research');bv='BV1sS2hBVEPy'
print('Loading English transcription',flush=True)
model=WhisperModel('base',device='cpu',compute_type='int8',cpu_threads=8)
pipeline=BatchedInferencePipeline(model=model)
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(root/(bv+'.m4a')),'-f','f32le','-ac','1','-ar','16000','-'])
segments,info=pipeline.transcribe(np.frombuffer(raw,dtype=np.float32),language='en',beam_size=1,batch_size=16)
rows=[]
with open(root/(bv+'.transcript.jsonl'),'w') as f:
 for s in segments:
  row={'start':round(s.start,2),'end':round(s.end,2),'text':s.text};rows.append(row);f.write(json.dumps(row)+'\n');f.flush()
  if len(rows)%40==0:print('Transcribed through',round(s.end),'seconds',flush=True)
(root/(bv+'.transcript.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2))
print('DONE',len(rows),flush=True)
