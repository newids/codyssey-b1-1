"""python3 -m unittest discover -s demo/sound -p "test_*.py" """

import unittest

from reading import number, read_aloud


class ReadingTest(unittest.TestCase):
    def test_numbers_are_read_in_sino_korean(self):
        self.assertEqual([number(n) for n in (0, 10, 20, 300, 768, 1024)], ["영", "십", "이십", "삼백", "칠백육십팔", "천이십사"])

    def test_units_and_code_names(self):
        self.assertEqual(read_aloud("768px부터 addEventListener"), "칠백육십팔픽셀부터 애드 이벤트 리스너")

    def test_longest_name_wins(self):
        self.assertEqual(read_aloud("setState와 state.repos"), "셋 스테이트와 스테이트 리포스")

    def test_plain_korean_is_unchanged(self):
        self.assertEqual(read_aloud("화면을 다시 그립니다."), "화면을 다시 그립니다.")

    def test_unknown_word_stops_the_build(self):
        with self.assertRaises(ValueError):
            read_aloud("unknownName을 부릅니다")


if __name__ == "__main__":
    unittest.main()
