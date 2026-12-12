"""Private Chatterbox Turbo worker. Setup downloads once; runtime uses local cache."""
import sys
import io
import json
import base64
import contextlib
import time
import inspect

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
    import os
    # Leave CPU capacity for the LAN event loop and the launcher during synthesis.
    torch.set_num_threads(max(1, min(4, (os.cpu_count() or 2) // 2)))
    torch.set_num_interop_threads(1)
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
            settings = job.get("settings", {})
            bounds = {"temperature": (0.2, 1.4), "top_p": (0.5, 1.0),
                      "top_k": (50, 2000), "repetition_penalty": (1.0, 2.0)}
            defaults = {"temperature": 0.8, "top_p": 0.95, "top_k": 1000, "repetition_penalty": 1.2}
            if not isinstance(settings, dict) or set(settings) - set(bounds):
                raise ValueError("Unknown Turbo setting")
            supported = inspect.signature(model.generate).parameters
            kwargs = {}
            for key, value in settings.items():
                lo, hi = bounds[key]
                if type(value) not in (int, float) or not lo <= value <= hi or (key == "top_k" and int(value) != value):
                    raise ValueError("Invalid Turbo setting: " + key)
                if value == defaults[key]:
                    continue  # Preserve the original default call for existing voices.
                if key not in supported:
                    raise ValueError("Installed Turbo does not support " + key)
                kwargs[key] = int(value) if key == "top_k" else float(value)
            wav = model.generate(job["text"], audio_prompt_path=job["reference"], **kwargs)
            # Give the browser/HDMI/speakers time to open the audio output.
            # Padding cannot restore words missing from the model output itself.
            wav = torch.nn.functional.pad(wav, (int(model.sr * 1.0), 0))
            report('encoding', job['id'], device)
            buf = io.BytesIO()
            torchaudio.save(buf, wav.detach().cpu(), model.sr, format="wav", encoding="PCM_S", bits_per_sample=16)
        result = {"id": job["id"], "wav": base64.b64encode(buf.getvalue()).decode("ascii")}
    except Exception as e:
        print(str(e), file=sys.stderr, flush=True)
        result = {"id": job.get("id"), "error": "Generation failed; check WAV and local model."}
    print(json.dumps(result), file=out, flush=True)
