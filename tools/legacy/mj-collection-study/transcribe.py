from pathlib import Path
import subprocess,json,numpy as np
from faster_whisper import WhisperModel,BatchedInferencePipeline
root=Path(__file__).parent
model=WhisperModel('base',device='cpu',compute_type='int8',cpu_threads=8)
pipe=BatchedInferencePipeline(model=model)
for p in root.glob('*.m4a'):
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-'])
 segments,info=pipe.transcribe(np.frombuffer(raw,dtype=np.float32),language='zh',beam_size=3,batch_size=8)
 result=[{'start':s.start,'end':s.end,'text':s.text} for s in segments]
 (root/(p.stem+'.transcript.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print(p.stem,json.dumps(result,ensure_ascii=False),flush=True)
