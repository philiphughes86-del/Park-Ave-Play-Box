"""Optional local Kokoro worker, JSON lines in and WAV as base64 out."""
import base64
import contextlib
import io
import json
import sys
import wave

out = sys.stdout
with contextlib.redirect_stdout(sys.stderr):
    import numpy as np
    from kokoro_onnx import Kokoro
    engine = Kokoro(sys.argv[1], sys.argv[2])

for line in sys.stdin:
    job = {}
    try:
        job = json.loads(line)
        text, voice = job["text"], job["voice"]
        if not isinstance(text, str) or len(text) > 1000 or voice not in (
            "bm_george", "bm_fable", "bf_emma", "bm_daniel",
            "bf_lily", "bf_alice", "bf_isabella", "bm_lewis"
        ):
            raise ValueError("Invalid input")
        with contextlib.redirect_stdout(sys.stderr):
            samples, rate = engine.create(text, voice=voice, speed=1.0, lang="en-gb")
        pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(int(rate))
            wav.writeframes(pcm)
        result = {"id": job["id"], "wav": base64.b64encode(buf.getvalue()).decode("ascii")}
    except Exception:
        result = {"id": job.get("id"), "error": "Synthesis failed"}
    print(json.dumps(result), file=out, flush=True)
