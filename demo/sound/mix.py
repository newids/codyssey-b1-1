"""음악, 효과음, 나레이션을 섞어 모션 그래픽의 소리를 만들고, 재생기에서 쓸 소리를 따로 저장한다."""

import os
import subprocess

import numpy as np

import synth
from synth import RATE

SEED = 11
LOUDNESS = -16.0  # LUFS
MUSIC_GAIN, EFFECT_GAIN, VOICE_RMS = 0.30, 0.36, 0.13
MUSIC_DUCK, EFFECT_DUCK = 0.42, 0.6  # 말하는 동안의 크기 배율
MIN_GAP = 0.15  # 문장 사이에 두는 최소 간격(초)
FADE_IN, FADE_OUT = 1.2, 3.0
LOOP_BARS, LOOP_FADE = 16, 0.6

# 장면별 악기 크기 (synth.LAYERS 순서: pad, keys, bass, brush, bell). 페이지가 완성될수록 악기가 는다.
MIX = {
    "소개": (0.9, 0.3, 0.0, 0.0, 0.5), "구조": (0.8, 0.8, 0.4, 0.0, 0.0), "토큰": (0.8, 0.9, 0.7, 0.0, 0.3),
    "반응형": (0.8, 1.0, 0.8, 0.6, 0.0), "인터랙션": (1.0, 0.5, 0.6, 0.3, 0.9), "API": (0.8, 1.0, 0.9, 0.8, 0.0),
    "폼": (0.8, 0.8, 0.7, 0.5, 0.2), "연결": (0.9, 0.9, 1.0, 0.8, 0.5), "결과": (0.9, 1.0, 1.0, 1.0, 0.6), "배포": (1.0, 0.6, 0.7, 0.0, 1.0),
    # 평가 답변 영상. 답변을 듣기 쉽도록 악기를 적게 쓴다.
    "질문": (1.0, 0.4, 0.3, 0.0, 0.8), "동작": (0.8, 0.8, 0.6, 0.4, 0.2),
    "흐름": (0.8, 0.9, 0.8, 0.5, 0.0), "설계": (0.9, 0.8, 0.6, 0.2, 0.4),
}
PLAYER_EFFECTS = {"click": 0, "pop": 3, "ok": 0, "error": 0, "chime": 2, "move": 0}


def save(track, path, filters=(), bitrate="128k"):
    options = ["-af", ",".join(filters)] if filters else []
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-", *options,
                    "-ar", str(RATE), "-c:a", "aac", "-b:a", bitrate, "-movflags", "+faststart", path], input=track.T.astype("<f4").tobytes(), check=True)


def loudness(track):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-", "-af", "ebur128", "-f", "null", "-"],
                         input=track.T.astype("<f4").tobytes(), check=True, capture_output=True).stderr.decode()
    return float(log.rsplit("I:", 1)[1].split("LUFS")[0])


def read_clip(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], check=True, capture_output=True).stdout
    wave = np.frombuffer(raw, dtype="<f4").astype(float)
    loud = np.abs(wave) > 0.05 * np.abs(wave).max()
    return wave * VOICE_RMS / np.sqrt(np.mean(wave[loud] ** 2))  # 문장마다 크기를 맞춘다


def place_lines(scenes, voices):
    """[(절대 시각, 파일, 길이)]를 돌려준다. 말이 겹치거나 장면을 넘으면 멈춘다."""
    lines = [(scene["at"] + at, *voices[text], text) for scene in scenes for at, text in scene["lines"]]
    ends = [line[0] for line in lines[1:]] + [scenes[-1]["at"] + scenes[-1]["dur"]]
    for (start, _, seconds, text), end in zip(lines, ends):
        if start + seconds + MIN_GAP > end:
            raise ValueError("나레이션이 {:.2f}초 넘칩니다: {}".format(start + seconds + MIN_GAP - end, text))
    return [line[:3] for line in lines]


def duck(lines, length, depth):
    """말하는 동안 depth까지 내려가고 끝나면 천천히 돌아오는 크기 곡선"""
    gain, t = np.ones(length), np.arange(length) / RATE
    for start, _, seconds in lines:
        end = start + seconds
        near = slice(max(0, int((start - 0.3) * RATE)), int((end + 0.8) * RATE))
        gain[near] = np.minimum(gain[near], np.interp(t[near], [start - 0.25, start, end, end + 0.7], [1, depth, depth, 1]))
    return gain


def layer_gain(index, scenes, length):
    """장면이 바뀔 때 악기 크기를 서서히 옮긴다."""
    names = [scene.get("mix", scene["name"]) for scene in scenes]
    points = [(0.0, MIX[names[0]][index])]
    for scene, before, after in zip(scenes[1:], names, names[1:]):
        points += [(scene["at"] - 0.3, MIX[before][index]), (scene["at"] + 1.2, MIX[after][index])]
    return np.interp(np.arange(length) / RATE, *zip(*points))


def film_music(scenes, duration, rng):
    length = int(duration * RATE)
    parts = synth.layers(duration, rng)
    return sum(parts[name] * layer_gain(i, scenes, length) for i, name in enumerate(synth.LAYERS))


def film_effects(scenes, duration, rng):
    cues = [(scene["at"] + cue[0], *cue[1:]) for scene in scenes for cue in scene["cues"]]
    notes = []
    for i, (at, kind, *rest) in enumerate(cues):
        n, gain = (rest + [0, 1][len(rest):])[:2]
        notes.append((max(0, at), synth.make_effect(kind, n, rng), gain, ((i * 7) % 5 - 2) * 0.12))
    return synth.reverb(synth.mixdown(int(duration * RATE), notes), rng, 0.9, 0.2)


def with_starts(scenes):
    starts = np.cumsum([0] + [scene["dur"] for scene in scenes[:-1]])
    return [{**scene, "at": float(at)} for scene, at in zip(scenes, starts)]


def write_film_sound(scenes, voices, folder):
    scenes, rng = with_starts(scenes), np.random.default_rng(SEED)
    duration = scenes[-1]["at"] + scenes[-1]["dur"]
    length, lines = int(duration * RATE), place_lines(scenes, voices)
    t = np.arange(length) / RATE
    edges = np.minimum(1, t / FADE_IN) * np.minimum(1, (duration - t) / FADE_OUT)
    voice = synth.mixdown(length, [(at, read_clip(os.path.join(folder, "voice", name)), np.sqrt(2), 0) for at, name, _ in lines])
    track = voice + film_music(scenes, duration, rng) * MUSIC_GAIN * duck(lines, length, MUSIC_DUCK) * edges
    track = track + film_effects(scenes, duration, rng) * EFFECT_GAIN * duck(lines, length, EFFECT_DUCK)
    gain = LOUDNESS - loudness(track)
    save(track, os.path.join(folder, "film.m4a"), ["volume={:.2f}dB".format(gain), "alimiter=limit=0.8:level=false"])
    print("{}: {:.1f}초".format(os.path.relpath(os.path.join(folder, "film.m4a")), duration))


def write_player_sounds(folder):
    rng = np.random.default_rng(SEED)
    loop = synth.BAR * LOOP_BARS
    parts = synth.layers(loop, rng)
    t = np.arange(int(loop * RATE)) / RATE
    edges = np.minimum(1, t / LOOP_FADE) * np.minimum(1, (loop - t) / LOOP_FADE)
    music = sum(parts[name] * gain for name, gain in zip(synth.LAYERS, (0.9, 0.7, 0.5, 0.0, 0.4)))
    save(music * edges * 0.5 / np.abs(music).max(), os.path.join(folder, "music.m4a"), bitrate="96k")
    for kind, n in PLAYER_EFFECTS.items():
        wave = synth.make_effect(kind, n, rng)
        save(np.array([wave, wave]) * 0.6, os.path.join(folder, kind + ".m4a"), bitrate="96k")
