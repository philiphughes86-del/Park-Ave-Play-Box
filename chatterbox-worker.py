"""Private Chatterbox Turbo worker. Setup downloads once; runtime uses local cache."""
import sys
import io
import json
import base64
import contextlib
import time

out = sys.stdout
setup = '--setup' in sys.argv

def report(stage, job_id=None, device=None):
    if not setup:
        print(json.dumps({'event': 'progress', 'stage': stage, 'id': job_id, 'device': device}), file=out, flush=True)

report('starting')
with contextlib.redirect_stdout(sys.stderr):
    import torch
    import torchaudio
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    device = "cuda" if torch.cuda.is_available() else "cpu"
    report('loading', device=device)
    model = ChatterboxTurboTTS.from_pretrained(device=device)
report('ready', device=device)

if "--setup" in sys.argv:
    print("Chatterbox model loaded on " + device, file=out, flush=True)
    sys.exit(0)

for line in sys.stdin:
    job = {}
    try:
        job = json.loads(line)
        report('preparing', job['id'], device)
        with contextlib.redirect_stdout(sys.stderr):
            report('generating', job['id'], device)
            wav = model.generate(job["text"], audio_prompt_path=job["reference"])
            # Give the browser/HDMI/speakers time to open the audio output.
            # Padding cannot restore words missing from the model output itself.
            wav = torch.nn.functional.pad(wav, (int(model.sr * 0.45), 0))
            report('encoding', job['id'], device)
            buf = io.BytesIO()
            torchaudio.save(buf, wav.detach().cpu(), model.sr, format="wav", encoding="PCM_S", bits_per_sample=16)
        result = {"id": job["id"], "wav": base64.b64encode(buf.getvalue()).decode("ascii")}
    except Exception as e:
        print(str(e), file=sys.stderr, flush=True)
        result = {"id": job.get("id"), "error": "Generation failed; check WAV and local model."}
    print(json.dumps(result), file=out, flush=True)
