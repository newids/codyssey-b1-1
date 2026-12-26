"""화면 문구를 소리 나는 대로 바꾼다. 영어, 기호, 숫자만 바꾸고 문장은 그대로 둔다."""

import re

WORDS = {
    "aria-expanded": "에어리아 익스팬디드", "aria-labelledby": "에어리아 레이블드 바이", "aria-label": "에어리아 레이블",
    "addEventListener": "애드 이벤트 리스너", "localStorage": "로컬 스토리지", "data-theme": "데이터 테마",
    "formState.errors": "폼 스테이트 에러스", "state.filter": "스테이트 필터", "state.repos": "스테이트 리포스", "setState": "셋 스테이트",
    "loadRepos": "로드 리포스", "render": "렌더", "status": "스테이터스", "success": "석세스", "loading": "로딩", "is-open": "이즈 오픈",
    ":root": "루트", "onclick": "온클릭", "passive": "패시브", "defer": "디퍼", "async": "어싱크", "filter": "필터", "fork": "포크", "map": "맵",
    "section": "섹션", "article": "아티클", "header": "헤더", "nav": "내브", "div": "디브", "main": "메인",
    "GitHub Pages": "깃허브 페이지스", "GitHub": "깃허브", "JavaScript": "자바스크립트", "TypeScript": "타입스크립트",
    "HTML": "에이치티엠엘", "CSS": "씨에스에스", "JS": "제이에스", "API": "에이피아이", "URL": "유알엘",
    "Flexbox": "플렉스박스", "Grid": "그리드", "Hero": "히어로", "About": "어바웃", "Esc": "이에스씨", "dark": "다크", "light": "라이트",
    "abc": "에이비씨", "X": "엑스",
    "B1-1": "비 일 다시 일", "contactForm.js": "컨택트 폼 제이에스", "theme.js": "테마 제이에스", "response.ok": "리스폰스 오케이", "fetch": "페치", "catch": "캐치", "join": "조인",
    "repos": "리포스", "footer": "푸터", "HTTP": "에이치티티피", "auto-fit": "오토 핏", "minmax": "민맥스", "max-width": "맥스 위드",
    "ol": "오엘", "dl": "디엘", "id": "아이디", "class": "클래스", "data": "데이터",
}
UNITS = {"px": "픽셀", "%": "퍼센트", "ms": "밀리초"}
NATIVE = {"0건": "영 건"}
DIGITS = "영일이삼사오육칠팔구"


def number(value):
    """9999까지의 수를 한자어로 읽는다. 예: 1440 → 천사백사십"""
    if value == 0:
        return DIGITS[0]
    parts = []
    for size, name in ((1000, "천"), (100, "백"), (10, "십"), (1, "")):
        digit = value // size % 10
        if digit:
            parts.append(("" if digit == 1 and name else DIGITS[digit]) + name)
    return "".join(parts)


def read_aloud(text):
    for written, spoken in NATIVE.items():
        text = text.replace(written, spoken)
    for word in sorted(WORDS, key=len, reverse=True):
        text = re.sub(r"(?<![A-Za-z]){}(?![A-Za-z])".format(re.escape(word)), WORDS[word], text)
    text = re.sub(r"(\d+)(px|%|ms)?", lambda m: number(int(m[1])) + UNITS.get(m[2], ""), text)
    text = re.sub(r"[‘’]", "", text)
    left = re.findall(r"[A-Za-z_{}()<>\[\]=]+", text)
    if left:
        raise ValueError("읽는 법을 정하지 않은 말입니다: {} ({})".format(", ".join(left), text))
    return text
