"""나레이션, 배경 음악, 효과음을 만든다.

    uv run --python 3.13 --with supertonic --with soundfile --with numpy python demo/sound/build.py voices   # 음성만
    uv run --python 3.13 --with supertonic --with soundfile --with numpy python demo/sound/build.py          # 전부

node와 ffmpeg가 필요하다. 화면 문구나 장면 시각을 고치면 다시 실행한다. 음성은 고친 문장만 새로 만든다.
"""

import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PLAYER = os.path.join(HERE, "../player/sound")
FILM = os.path.join(HERE, "../video/sound")


def read_captions():
    result = subprocess.run(["node", os.path.join(HERE, "captions.mjs")], check=True, capture_output=True, text=True)
    return json.loads(result.stdout)


def write_js(path, name, value):
    with open(path, "w", encoding="utf-8") as file:
        file.write("/* demo/sound/build.py가 만든 파일. 직접 고치지 않는다. */\nwindow.{} = {};\n".format(name, json.dumps(value, ensure_ascii=False)))


def make_voices(captions):
    from voice import make_clips
    player = make_clips(captions["player"], os.path.join(PLAYER, "voice"))
    film = make_clips([text for scene in captions["film"] for _, text in scene["lines"]], os.path.join(FILM, "voice"))
    write_js(os.path.join(PLAYER, "voice.js"), "VOICE", player)
    write_js(os.path.join(FILM, "voice.js"), "FILM_VOICE", film)
    return film


def main():
    captions = read_captions()
    voices = make_voices(captions)
    if "voices" not in sys.argv[1:]:
        import mix
        mix.write_player_sounds(PLAYER)
        mix.write_film_sound(captions, voices, FILM)


if __name__ == "__main__":
    main()
