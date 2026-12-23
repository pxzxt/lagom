# Generates one small MP3 per text with a Piper voice (runs on GitHub, which can download the voice).
import json, os, subprocess, sys, wave, tempfile
from piper import PiperVoice, SynthesisConfig
voice_path, out_dir, list_file = sys.argv[1], sys.argv[2], sys.argv[3]
texts = json.load(open(list_file))
os.makedirs(out_dir, exist_ok=True)
voice = PiperVoice.load(voice_path)
cfg = SynthesisConfig(length_scale=1.08)  # a touch slower than default, clearer for learners
done = 0
for item in texts:
    mp3 = os.path.join(out_dir, item['k'] + '.mp3')
    if os.path.exists(mp3):
        continue
    text = item['t']
    say = text[:1].upper() + text[1:]
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name, 'wb') as w:
            voice.synthesize_wav(say, w, syn_config=cfg)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp.name, '-ac', '1', '-ar', '22050', '-b:a', '32k', mp3], check=True)
    done += 1
# remove clips no longer used
keep = {i['k'] + '.mp3' for i in texts}
for f in os.listdir(out_dir):
    if f.endswith('.mp3') and f not in keep:
        os.remove(os.path.join(out_dir, f))
print(f'generated {done}, total {len(keep)}')
