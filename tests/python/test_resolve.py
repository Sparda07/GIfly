"""Unit tests for api/resolve.py. Run: npm run test:py (needs Python 3.12+ with yt-dlp)."""
import importlib.util
import pathlib
import unittest

_path = pathlib.Path(__file__).resolve().parents[2] / "api" / "resolve.py"
_spec = importlib.util.spec_from_file_location("resolve", _path)
resolve = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(resolve)


class PlatformOf(unittest.TestCase):
    def test_supported_hosts(self):
        self.assertEqual(resolve.platform_of("https://www.facebook.com/cnn/videos/1/"), "facebook")
        self.assertEqual(resolve.platform_of("https://fb.watch/abc/"), "facebook")
        self.assertEqual(resolve.platform_of("https://www.instagram.com/reel/X/"), "instagram")
        self.assertEqual(resolve.platform_of("https://x.com/a/status/1"), "x")
        self.assertEqual(resolve.platform_of("https://mobile.twitter.com/a/status/1"), "x")
        self.assertEqual(resolve.platform_of("https://youtu.be/abc"), "youtube")

    def test_rejects_lookalikes_and_other_schemes(self):
        self.assertIsNone(resolve.platform_of("https://evilfacebook.com/x"))
        self.assertIsNone(resolve.platform_of("https://facebook.com.evil.io/x"))
        self.assertIsNone(resolve.platform_of("ftp://x.com/a"))
        self.assertIsNone(resolve.platform_of("not a url"))
        self.assertIsNone(resolve.platform_of("http://127.0.0.1/"))


class PickFormats(unittest.TestCase):
    def test_keeps_only_progressive_mp4_with_sound_highest_first(self):
        info = {"formats": [
            {"format_id": "a", "vcodec": "none", "acodec": "mp4a", "ext": "m4a", "protocol": "https", "url": "https://cdn/u-audio"},
            {"format_id": "v", "vcodec": "avc1", "acodec": "none", "ext": "mp4", "protocol": "https", "height": 1080, "url": "https://cdn/u-video"},
            {"format_id": "h", "vcodec": "avc1", "acodec": "mp4a", "ext": "mp4", "protocol": "m3u8_native", "height": 720, "url": "https://cdn/u-hls"},
            {"format_id": "http-632", "ext": "mp4", "protocol": "https", "height": 568, "url": "https://cdn/u568"},
            {"format_id": "http-2176", "ext": "mp4", "protocol": "https", "height": 1278, "url": "https://cdn/u1278"},
        ]}
        self.assertEqual(
            resolve.pick_formats(info),
            [{"label": "1278p", "url": "https://cdn/u1278"}, {"label": "568p", "url": "https://cdn/u568"}],
        )

    def test_facebook_hd_sd_labels(self):
        info = {"formats": [
            {"format_id": "sd", "ext": "mp4", "protocol": "https", "url": "https://cdn/u-sd"},
            {"format_id": "hd", "ext": "mp4", "protocol": "https", "url": "https://cdn/u-hd"},
        ]}
        self.assertEqual(resolve.pick_formats(info), [{"label": "HD", "url": "https://cdn/u-hd"}, {"label": "SD", "url": "https://cdn/u-sd"}])

    def test_unlabeled_duplicates_collapse_to_one_best(self):
        info = {"formats": [
            {"format_id": "1", "ext": "mp4", "protocol": "https", "url": "https://cdn/u1"},
            {"format_id": "2", "ext": "mp4", "protocol": "https", "url": "https://cdn/u2"},
            {"format_id": "3", "ext": "mp4", "protocol": "https", "url": "https://cdn/u3"},
        ]}
        self.assertEqual(resolve.pick_formats(info), [{"label": "Best", "url": "https://cdn/u3"}])

    def test_same_height_listed_once(self):
        info = {"formats": [
            {"format_id": "a", "ext": "mp4", "protocol": "https", "height": 720, "url": "https://cdn/first"},
            {"format_id": "b", "ext": "mp4", "protocol": "https", "height": 720, "url": "https://cdn/second"},
        ]}
        self.assertEqual(resolve.pick_formats(info), [{"label": "720p", "url": "https://cdn/second"}])

    def test_portrait_video_is_labeled_by_its_short_side(self):
        info = {"formats": [
            {"format_id": "p", "ext": "mp4", "protocol": "https", "width": 720, "height": 1278, "url": "https://cdn/p"},
            {"format_id": "q", "ext": "mp4", "protocol": "https", "width": 320, "height": 568, "url": "https://cdn/q"},
        ]}
        self.assertEqual(resolve.pick_formats(info), [
            {"label": "720p", "url": "https://cdn/p"}, {"label": "320p", "url": "https://cdn/q"}])

    def test_single_file_without_format_list(self):
        info = {"url": "https://cdn/u", "ext": "mp4", "protocol": "https"}
        self.assertEqual(resolve.pick_formats(info), [{"label": "Best", "url": "https://cdn/u"}])

    def test_non_http_urls_are_dropped(self):
        info = {"formats": [{"format_id": "x", "ext": "mp4", "protocol": "https", "url": "file:///etc/passwd"}]}
        self.assertEqual(resolve.pick_formats(info), [])


class FriendlyError(unittest.TestCase):
    def test_login_required(self):
        msg = resolve.friendly_error("ERROR: This video is only available for registered users. Use --cookies")
        self.assertIn("private", msg)

    def test_no_video(self):
        self.assertIn("No video", resolve.friendly_error("ERROR: [twitter] 1: No video could be found in this tweet"))

    def test_rate_limited(self):
        self.assertIn("busy", resolve.friendly_error("HTTP Error 429: Too Many Requests"))

    def test_unknown_is_generic_and_hides_details(self):
        msg = resolve.friendly_error("Traceback secret internals")
        self.assertNotIn("Traceback", msg)


class Resolve(unittest.TestCase):
    def test_youtube_is_coming_soon(self):
        status, body = resolve.resolve("https://www.youtube.com/watch?v=x", extract=lambda u: self.fail("no call"))
        self.assertEqual(status, 400)
        self.assertIn("coming soon", body["error"])

    def test_unsupported_link(self):
        status, body = resolve.resolve("https://example.com/v.mp4", extract=lambda u: self.fail("no call"))
        self.assertEqual(status, 400)

    def test_success_shape(self):
        info = {"title": "T", "thumbnail": "https://t/1.jpg", "duration": 12.4,
                "formats": [{"format_id": "hd", "ext": "mp4", "protocol": "https", "url": "https://cdn/hd.mp4"}]}
        status, body = resolve.resolve("https://x.com/a/status/1", extract=lambda u: info)
        self.assertEqual(status, 200)
        self.assertEqual(body, {"platform": "x", "title": "T", "thumbnail": "https://t/1.jpg", "duration": 12,
                                "formats": [{"label": "HD", "url": "https://cdn/hd.mp4"}]})

    def test_playlist_uses_first_entry(self):
        info = {"_type": "playlist", "entries": [{"title": "E", "url": "https://cdn/e.mp4", "ext": "mp4", "protocol": "https"}]}
        status, body = resolve.resolve("https://www.instagram.com/p/X/", extract=lambda u: info)
        self.assertEqual(status, 200)
        self.assertEqual(body["title"], "E")

    def test_no_downloadable_format(self):
        status, body = resolve.resolve("https://x.com/a/status/1", extract=lambda u: {"title": "T", "formats": []})
        self.assertEqual(status, 422)
        self.assertIn("No video", body["error"])

    def test_extract_error_is_friendly(self):
        def boom(u):
            raise Exception("ERROR: Sign in to confirm. Use --cookies")
        status, body = resolve.resolve("https://www.instagram.com/p/X/", extract=boom)
        self.assertEqual(status, 422)
        self.assertIn("private", body["error"])


if __name__ == "__main__":
    unittest.main()
