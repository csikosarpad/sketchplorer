import unittest

from PIL import Image, ImageDraw

from prepare_starter_art import remove_background


class BackgroundTests(unittest.TestCase):
    def test_removes_connected_paper_but_preserves_enclosed_highlights(self) -> None:
        image = Image.new("RGB", (20, 20), "white")
        ImageDraw.Draw(image).rectangle((4, 4, 15, 15), outline="black", width=2)
        result = remove_background(image)
        self.assertEqual(result.getpixel((0, 0)), (0, 0, 0, 0))
        self.assertEqual(result.getpixel((10, 10)), (255, 255, 255, 255))
        self.assertEqual(result.getpixel((4, 4)), (0, 0, 0, 255))

    def test_removes_light_edge_fringe_without_erasing_dark_details(self) -> None:
        image = Image.new("RGB", (10, 10), "white")
        image.putpixel((4, 4), (210, 210, 210))
        image.putpixel((5, 4), (80, 80, 80))
        result = remove_background(image)
        self.assertGreater(result.getpixel((4, 4))[3], 0)
        self.assertLess(result.getpixel((4, 4))[3], 255)
        self.assertEqual(result.getpixel((5, 4)), (80, 80, 80, 255))


if __name__ == "__main__":
    unittest.main()
