"""나레이션 음성을 만든다. 공개 모델 Supertonic 3(OpenRAIL-M)으로 만든 AI 음성이다."""

import hashlib
import os
import subprocess
import tempfile

from reading import read_aloud

VOICE, SPEED, STEPS = "F1", 1.12, 10


def clip_name(text):
    """읽을 말과 목소리가 같으면 이름도 같다. 고친 문장만 새로 만들 수 있다."""
    return hashlib.sha1("{}|{}|{}|{}".format(VOICE, SPEED, STEPS, read_aloud(text)).encode()).hexdigest()[:10] + ".m4a"


def seconds_of(path):
    result = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                            check=True, capture_output=True, text=True)
    return round(float(result.stdout), 3)


def trim(wav, rate):
    """앞뒤의 조용한 부분을 잘라 시작 시각이 맞게 한다."""
    import numpy as np
    loud = np.flatnonzero(np.abs(wav) > 0.01 * np.abs(wav).max())
    return wav[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]


def synthesize(tts, style, text, path):
    import numpy as np
    import soundfile
    wav, _ = tts.synthesize(read_aloud(text), voice_style=style, lang="ko", total_steps=STEPS, speed=SPEED)
    wav = trim(np.squeeze(wav), tts.sample_rate)
    with tempfile.TemporaryDirectory() as folder:
        source = os.path.join(folder, "clip.wav")
        soundfile.write(source, wav, tts.sample_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", source, "-ac", "1", "-ar", "44100", "-af", "highpass=f=80,loudnorm=I=-18:TP=-2",
                        "-ar", "44100", "-c:a", "aac", "-b:a", "64k", path], check=True)


def make_clips(texts, folder):
    """{문구: [파일 이름, 길이]}를 돌려준다. 있는 음성은 다시 만들지 않고, 쓰지 않는 음성은 지운다."""
    os.makedirs(folder, exist_ok=True)
    names = {text: clip_name(text) for text in texts}
    missing = {name: text for text, name in names.items() if not os.path.exists(os.path.join(folder, name))}
    if missing:
        from supertonic import TTS
        tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
        style = tts.get_voice_style(VOICE)
        for name, text in missing.items():
            synthesize(tts, style, text, os.path.join(folder, name))
    for name in set(os.listdir(folder)) - set(names.values()):
        if name.endswith(".m4a"):
            os.remove(os.path.join(folder, name))
    return {text: [name, seconds_of(os.path.join(folder, name))] for text, name in names.items()}
