"""Browser regression for the image comparisons in the remakes article."""
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright


SITE = Path(__file__).resolve().parents[2] / "default"


class ImageComparison(unittest.TestCase):
    def assert_split(self, frame, fraction):
        # Measure in one frame, as the paragraphs above can reflow during resize.
        box, images, handle, layers = frame.evaluate("""(el, split) => {
            el.scrollIntoView({block: 'center', behavior: 'instant'});
            const box = el.getBoundingClientRect();
            const images = Array.from(el.querySelectorAll('img'), img => img.getBoundingClientRect());
            const handle = el.querySelector('.img-comp-slider').getBoundingClientRect();
            const layers = [split - 0.05, split + 0.05].map(x => {
                const item = document.elementFromPoint(box.left + box.width * x,
                                                       box.top + box.height * 0.25);
                return !!item.closest('.img-comp-overlay');
            });
            return [box, images, handle, layers];
        }""", fraction)
        self.assertEqual(images, [box, box])
        self.assertAlmostEqual(handle["x"] + handle["width"] / 2,
                               box["x"] + box["width"] * fraction, delta=1)
        self.assertAlmostEqual(handle["y"] + handle["height"] / 2,
                               box["y"] + box["height"] / 2, delta=1)
        self.assertEqual(layers, [True, False])
        return box

    def test_drag_and_resize_keep_both_images_aligned(self):
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome")
            page = browser.new_page(reduced_motion="reduce")
            page.goto((SITE / "the-case-of-game-remakes-and-remasters.html").as_uri())
            frames = page.locator(".img-comp-container").all()
            self.assertEqual(len(frames), 4)
            for frame in frames:
                box = self.assert_split(frame, 0.5)
                frame.locator(".img-comp-slider").hover()
                page.mouse.down()
                page.mouse.move(box["x"] + box["width"] * 0.75, box["y"] + 40, steps=3)
                page.mouse.up()
                self.assert_split(frame, 0.75)

            page.set_viewport_size({"width": 390, "height": 800})
            page.wait_for_function("() => document.querySelector('.img-comp-container').offsetWidth <= 390")
            for frame in frames:
                self.assert_split(frame, 0.75)
            browser.close()
