"""Vercel Python function: GET /api/resolve?url=<video link>

Uses yt-dlp to turn a Facebook, Instagram or X link into direct MP4 links
(video and sound in one file). The browser downloads straight from the
platform's CDN, so no video data passes through Vercel.
"""
import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

HOSTS = {
    "facebook": ("facebook.com", "fb.watch"),
    "instagram": ("instagram.com",),
    "x": ("x.com", "twitter.com"),
    "youtube": ("youtube.com", "youtu.be"),
}
SUPPORTED = ("facebook", "instagram", "x")

MSG_SOON = "YouTube downloads are coming soon. Try a Facebook, Instagram or X link."
MSG_UNSUPPORTED = "This link isn't supported. Try Facebook, Instagram or X."
MSG_PRIVATE = "This video is private or needs a login, so it can't be downloaded."
MSG_NO_VIDEO = "No video was found at this link."
MSG_BUSY = "The platform is busy right now. Please try again in a minute."
MSG_GENERIC = "Couldn't get this video. Check the link and try again."


def platform_of(value):
    """Return the platform key for an http(s) link on a known host, else None."""
    try:
        url = urlparse(str(value).strip())
    except ValueError:
        return None
    if url.scheme not in ("http", "https") or not url.hostname:
        return None
    host = url.hostname.lower()
    for platform, domains in HOSTS.items():
        if any(host == d or host.endswith("." + d) for d in domains):
            return platform
    return None


def _label(fmt):
    if fmt.get("height"):
        # Portrait clips (Reels, X) are labeled by their short side: 720x1280 is "720p".
        side = min(fmt["height"], fmt.get("width") or fmt["height"])
        return f"{side}p"
    fid = str(fmt.get("format_id") or "").lower()
    return {"hd": "HD", "sd": "SD"}.get(fid)


def _rank(label):
    if label.endswith("p"):
        return int(label[:-1])
    return {"HD": 2, "SD": 1}.get(label, 0)


def pick_formats(info):
    """Progressive MP4s (video + sound together), one per quality, best first."""
    formats = info.get("formats") or [info]
    labeled, best_unlabeled = {}, None
    for fmt in formats:
        url = fmt.get("url") or ""
        if not url.startswith(("https://", "http://")):
            continue
        if fmt.get("protocol", "https") not in ("https", "http") or fmt.get("ext") != "mp4":
            continue
        if fmt.get("vcodec") == "none" or fmt.get("acodec") == "none":
            continue
        label = _label(fmt)
        if label:
            labeled[label] = url  # later entries are usually the better encode
        else:
            best_unlabeled = url
    if labeled:
        return [{"label": k, "url": labeled[k]} for k in sorted(labeled, key=_rank, reverse=True)]
    return [{"label": "Best", "url": best_unlabeled}] if best_unlabeled else []


def friendly_error(text):
    t = str(text).lower()
    if any(k in t for k in ("registered users", "login", "log in", "sign in", "cookies", "private")):
        return MSG_PRIVATE
    if "429" in t or "too many requests" in t or "rate-limit" in t or "rate limit" in t:
        return MSG_BUSY
    if "no video" in t or "unsupported url" in t or "no media" in t or "404" in t:
        return MSG_NO_VIDEO
    return MSG_GENERIC


def _extract(url):
    import yt_dlp  # imported lazily so the helpers above stay testable without it

    options = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "cachedir": False,
        "socket_timeout": 15,
        "allowed_extractors": ["default", "-generic"],
    }
    with yt_dlp.YoutubeDL(options) as ydl:
        return ydl.extract_info(url, download=False)


def resolve(url, extract=_extract):
    """Return (status, body) for a video link."""
    platform = platform_of(url)
    if platform == "youtube":
        return 400, {"error": MSG_SOON}
    if platform not in SUPPORTED:
        return 400, {"error": MSG_UNSUPPORTED}
    try:
        info = extract(url.strip())
    except Exception as error:  # yt-dlp raises many types; all map to a friendly message
        return 422, {"error": friendly_error(error)}
    if info.get("_type") == "playlist":
        entries = [e for e in (info.get("entries") or []) if e]
        if not entries:
            return 422, {"error": MSG_NO_VIDEO}
        info = entries[0]
    formats = pick_formats(info)
    if not formats:
        return 422, {"error": MSG_NO_VIDEO}
    duration = info.get("duration")
    return 200, {
        "platform": platform,
        "title": info.get("title") or "Video",
        "thumbnail": info.get("thumbnail"),
        "duration": int(round(duration)) if isinstance(duration, (int, float)) else None,
        "formats": formats,
    }


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        query = parse_qs(urlparse(self.path).query)
        url = (query.get("url") or [""])[0]
        status, body = resolve(url) if url else (400, {"error": "Paste a video link first."})
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        # Same link → same answer for a few minutes; the CDN links stay valid far longer.
        self.send_header("Cache-Control", "public, s-maxage=300" if status == 200 else "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
