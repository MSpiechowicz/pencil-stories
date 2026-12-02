"""Publish a story's finished videos: YouTube (16:9), YouTube Shorts and Instagram Reels.

    npm run publish -- <story> [--youtube] [--shorts] [--instagram] [--go]
                     [--privacy private|unlisted|public] [--publish-at 2026-12-01T18:00:00Z] [--force]
    npm run publish -- <story> --set-thumbnail --go     (after verifying the channel: youtube.com/verify)
    npm run publish -- <story> --status                 (YouTube's processing status of the uploads)
    npm run publish -- <story> --playlist [--go]        (add already uploaded videos to their playlists)
    npm run publish -- <story> --captions [--go]        (add subtitle tracks to already uploaded videos)

Without --go nothing is uploaded: it checks every file and credential and prints exactly what
would be posted (a dry run). Without platform flags, all three are selected.

Per story it reads src/stories/<story>/publish.json (titles, descriptions, captions, files) and
records what it posted in out/<story>/published.json, so the same video is never posted twice
(--force overrides).

YouTube: OAuth "Desktop app" client in secrets/youtube_client_secret.json; the first run opens a
browser to sign in (pick the PencilStories channel) and keeps the token in secrets/youtube_token.json.
--privacy defaults to unlisted (check it, then make it public by hand in Studio); --publish-at schedules it
(YouTube publishes it at that UTC time). Until Google approves the API audit, uploads made through
the API stay private whatever is asked. After each upload it waits (up to 10 min) for YouTube to
process the video and reports whether it was processed or rejected (videos.list).

Every YouTube upload is sent with notifications off (no subscriptions-feed post), declared as not
containing altered or synthetic media (Studio's "AI use: No"; set "ai": true in a youtube/shorts
section of publish.json to declare it), as having no paid promotion ("paid": true to declare one), and added to its public playlist: the 16:9 film to
"Stories", the Short to "Shorts". A playlist that does not exist yet is created (public). Playlists
need the full "youtube" scope and subtitle tracks "youtube.force-ssl": a token signed in with fewer
scopes is asked to sign in again.

Subtitles: every out/<story>/subtitles/<youtube|shorts>.<lang>.srt (made by
scripts/export-subtitles.ts) is added to that YouTube video as a subtitle track after its upload,
or with --captions for videos already online (a language the video already has is left alone).
Instagram has no API for subtitle tracks, so Reels get none.

Instagram: INSTAGRAM_USER_ID and INSTAGRAM_ACCESS_TOKEN in .env. Instagram fetches the video from a
public URL, so the Reel and its cover are first uploaded to Cloudflare R2 (R2_* in .env); the video
is removed from R2 again once Instagram has published it. Instagram publishes immediately.
Secrets are never printed.
"""
import argparse
import datetime as dt
import json
import pathlib
import sys
import time

import requests

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import r2_upload  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SECRETS = ROOT / "secrets"
# "youtube" covers uploading, reading and managing playlists
# "youtube.force-ssl" is what captions (subtitle tracks) need, on top of "youtube"
YT_SCOPES = ["https://www.googleapis.com/auth/youtube", "https://www.googleapis.com/auth/youtube.force-ssl"]
# which public playlist each kind of upload goes into
PLAYLISTS = {"youtube": ("Stories", "Short illustrated stories, drawn in pencil."),
             "shorts": ("Shorts", "The stories as Shorts.")}
GRAPH = "https://graph.facebook.com/v21.0"


def log_path(story):
    return ROOT / "out" / story / "published.json"


def load_log(story):
    p = log_path(story)
    return json.loads(p.read_text()) if p.exists() else {}


def save_log(story, log):
    log_path(story).write_text(json.dumps(log, indent=2))


def check_file(rel):
    p = ROOT / rel
    if not p.exists():
        raise SystemExit(f"missing file: {rel} (render it first: npm run render)")
    return p


# ---------------------------------------------------------------- YouTube

def youtube_client():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build

    secret, token = SECRETS / "youtube_client_secret.json", SECRETS / "youtube_token.json"
    if not secret.exists():
        raise SystemExit("missing secrets/youtube_client_secret.json (Google Cloud > Credentials > OAuth client, Desktop app)")
    creds = None
    if token.exists():
        # a token signed in with fewer scopes (before playlists were added) has to sign in again
        granted = set(json.loads(token.read_text()).get("scopes") or [])
        if set(YT_SCOPES) <= granted:
            creds = Credentials.from_authorized_user_file(str(token), YT_SCOPES)
        else:
            print("The saved YouTube sign-in lacks a permission it needs (playlists, subtitles); signing in again.")
    if creds and creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
        except Exception:
            creds = None  # refresh token expired (apps in "Testing" lose it after 7 days): sign in again
    if not creds or not creds.valid:
        print("Opening the browser to sign in to YouTube: choose the PencilStories channel.")
        creds = InstalledAppFlow.from_client_secrets_file(str(secret), YT_SCOPES).run_local_server(port=0)
        token.write_text(creds.to_json())
        token.chmod(0o600)
    return build("youtube", "v3", credentials=creds, cache_discovery=False)


def youtube_upload(yt, meta, privacy, publish_at):
    from googleapiclient.http import MediaFileUpload

    status = {"privacyStatus": "private" if publish_at else privacy, "selfDeclaredMadeForKids": False,
              # Studio's "AI use": no real person made to say anything, no altered real footage, no
              # realistic made-up scene, no AI music as the main focus
              "containsSyntheticMedia": bool(meta.get("ai", False))}
    if publish_at:
        status["publishAt"] = publish_at
    body = {"snippet": {"title": meta["title"], "description": meta["description"], "tags": meta.get("tags", []),
                        "categoryId": meta.get("category", "1"), "defaultLanguage": "en", "defaultAudioLanguage": "en"},
            "status": status,
            # Studio's "Paid promotion": no product placement or sponsorship ("paid": true to declare one)
            "paidProductPlacementDetails": {"hasPaidProductPlacement": bool(meta.get("paid", False))}}
    media = MediaFileUpload(str(ROOT / meta["file"]), mimetype="video/mp4", chunksize=16 * 1024 * 1024, resumable=True)
    # notifySubscribers=False: no subscriptions-feed post or subscriber notification (Studio's
    # "Publish to subscriptions feed and notify subscribers", unchecked); the API default is True
    req = yt.videos().insert(part="snippet,status,paidProductPlacementDetails", body=body, media_body=media, notifySubscribers=False)
    resp = None
    while resp is None:
        st, resp = req.next_chunk()
        if st:
            print(f"  uploading {st.progress() * 100:3.0f}%", flush=True)
    vid = resp["id"]
    if meta.get("thumbnail"):
        try:
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(ROOT / meta["thumbnail"]), mimetype="image/png")).execute()
            print("  thumbnail set")
        except Exception as e:  # custom thumbnails need a phone-verified channel
            print(f"  thumbnail not set ({str(e)[:160]}); verify the channel at youtube.com/verify, then set it in Studio")
    final = youtube_wait_processed(yt, vid)
    return {"id": vid, "url": f"https://youtu.be/{vid}", "privacy": resp["status"].get("privacyStatus"),
            "publish_at": publish_at, "upload_status": final.get("upload")}


def find_or_create_playlist(yt, kind, go):
    """The channel's playlist for this kind of upload, found by title; created (public) if missing.
    Returns (its id, whether it was just created); the id is None in a dry run when it does not exist yet."""
    title, about = PLAYLISTS[kind]
    req = yt.playlists().list(part="snippet", mine=True, maxResults=50)
    while req is not None:
        resp = req.execute()
        for p in resp.get("items", []):
            if p["snippet"]["title"] == title:
                return p["id"], False
        req = yt.playlists().list_next(req, resp)
    if not go:
        return None, False
    p = yt.playlists().insert(part="snippet,status", body={
        "snippet": {"title": title, "description": about, "defaultLanguage": "en"},
        "status": {"privacyStatus": "public"}}).execute()
    print(f"  created the public playlist \"{title}\": https://www.youtube.com/playlist?list={p['id']}")
    return p["id"], True


def in_playlist(yt, pid, vid):
    from googleapiclient.errors import HttpError
    try:
        return bool(yt.playlistItems().list(part="id", playlistId=pid, videoId=vid).execute().get("items"))
    except HttpError as e:
        # a playlist created moments ago is not readable yet (404 playlistNotFound): nothing is in it
        if e.resp.status == 404:
            return False
        raise


def add_to_playlist(yt, kind, vid, go):
    """Put an uploaded video in its playlist (once: a video already there is left alone)."""
    title = PLAYLISTS[kind][0]
    pid, new = find_or_create_playlist(yt, kind, go)
    if pid and not new and in_playlist(yt, pid, vid):
        print(f"  already in the playlist \"{title}\"")
        return pid
    if not go:
        print(f"  would add https://youtu.be/{vid} to the playlist \"{title}\"" + ("" if pid else " (created public)"))
        return pid
    yt.playlistItems().insert(part="snippet", body={
        "snippet": {"playlistId": pid, "resourceId": {"kind": "youtube#video", "videoId": vid}}}).execute()
    print(f"  added to the playlist \"{title}\"")
    return pid


CAPTION_NAMES = {"en": "English", "pl": "Polski", "de": "Deutsch", "es": "Español", "fr": "Français"}


def subtitle_files(story, kind):
    """The subtitle tracks made for this video: {language: path} (out/<story>/subtitles/<kind>.<lang>.srt)."""
    d = ROOT / "out" / story / "subtitles"
    return {f.name.split(".")[1]: f for f in sorted(d.glob(f"{kind}.*.srt"))} if d.exists() else {}


def add_captions(yt, story, kind, vid, go):
    """Add every subtitle track made for this video that it does not have yet (captions.insert);
    returns the languages added (or that would be added in a dry run)."""
    from googleapiclient.http import MediaFileUpload
    files = subtitle_files(story, kind)
    if not files:
        print(f"  no subtitles in out/{story}/subtitles/ for {kind}")
        return []
    # YouTube's own automatic captions (trackKind "asr") do not count: ours are exact and go next to them
    have = {c["snippet"]["language"] for c in yt.captions().list(part="snippet", videoId=vid).execute().get("items", [])
            if c["snippet"].get("trackKind") != "asr"}
    added = []
    for lang, f in files.items():
        if lang in have:
            print(f"  {lang}: already on the video, left alone")
            continue
        if go:
            yt.captions().insert(part="snippet", body={"snippet": {"videoId": vid, "language": lang, "name": CAPTION_NAMES.get(lang, lang), "isDraft": False}},
                                 media_body=MediaFileUpload(str(f), mimetype="application/octet-stream")).execute()
        print(f"  {lang}: {'added' if go else 'would add'} {f.relative_to(ROOT)}")
        added.append(lang)
    return added


def youtube_status(yt, ids):
    """Read the processing state of our own uploaded videos (videos.list, scope youtube.readonly)."""
    resp = yt.videos().list(part="status,processingDetails", id=",".join(ids)).execute()
    out = {}
    for item in resp.get("items", []):
        st, pd = item.get("status", {}), item.get("processingDetails", {})
        out[item["id"]] = {
            "upload": st.get("uploadStatus"),          # uploaded (still processing) / processed / failed / rejected / deleted
            "privacy": st.get("privacyStatus"),
            "publish_at": st.get("publishAt"),
            "processing": pd.get("processingStatus"),  # processing / succeeded / failed / terminated
            "problem": st.get("rejectionReason") or st.get("failureReason") or pd.get("processingFailureReason"),
        }
    return out


def describe_status(s):
    text = f"{s['upload']}, privacy {s['privacy']}"
    if s.get("publish_at"):
        text += f", scheduled for {s['publish_at']}"
    if s.get("problem"):
        text += f", PROBLEM: {s['problem']}"
    return text


def youtube_wait_processed(yt, vid, timeout=600, every=15):
    """After an upload, wait until YouTube has processed (or rejected) the video and report it."""
    end = time.monotonic() + timeout
    while True:
        s = youtube_status(yt, [vid]).get(vid)
        if s is None:
            print("  status: video not found (deleted?)")
            return {}
        if s["upload"] != "uploaded" or time.monotonic() > end:
            break
        print(f"  YouTube is processing the video ({s.get('processing') or 'processing'})...", flush=True)
        time.sleep(every)
    if s["upload"] == "uploaded":
        print("  still processing after 10 min; check later with --status")
    else:
        print(f"  status: {describe_status(s)}")
    return s


def studio_checklist(videos, privacy, publish_at):
    """What still has to be done by hand in YouTube Studio after an upload: the settings the API has
    no field for. `videos` is [(kind, upload result or None for a dry run)]."""
    out = ["=" * 72, "AFTER THE UPLOAD, BY HAND IN YOUTUBE STUDIO (the API cannot set these)", "=" * 72]
    for t, res in videos:
        where = res["url"] if res else "(the new video)"
        label = "16:9 film" if t == "youtube" else "Short"
        out.append(f"[{t}] {label} {where}  (Studio -> Content{' -> Shorts' if t == 'shorts' else ''} -> pencil icon)")
        steps = []
        if t == "youtube":
            steps.append("End screen: Editor -> End screen -> \"Import from video\" (copy the last film's), or add "
                         "Subscribe + Best for viewer; it covers the last 5-20 s")
        else:
            steps.append("Thumbnail: YouTube app or Studio -> Edit -> Thumbnail -> pick a frame (the API "
                         "cannot set a Short's thumbnail; Shorts have no end screens)")
        steps.append("Featured places: Details -> Show more -> untick \"Allow automatic Featured places\"")
        if publish_at:
            steps.append(f"Visibility: scheduled for {publish_at}, it goes public by itself")
        elif privacy != "public":
            steps.append(f"Visibility: it is {privacy}; when it all looks right, set it to Public "
                         "(it is already in its playlist)")
        out += [f"  [ ] {s}" for s in steps]
    out.append("=" * 72 + "\n")
    return "\n".join(out)


# ---------------------------------------------------------------- Instagram

def ig_env():
    e = r2_upload.env()  # also checks the R2 settings Instagram needs
    vals = {}
    for line in (ROOT / ".env").read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            vals[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("INSTAGRAM_USER_ID", "INSTAGRAM_ACCESS_TOKEN"):
        if not vals.get(k):
            raise SystemExit(f"missing in .env: {k}")
    return vals["INSTAGRAM_USER_ID"], vals["INSTAGRAM_ACCESS_TOKEN"], e


def graph(method, path, token, **params):
    params["access_token"] = token
    r = requests.request(method, f"{GRAPH}/{path}", params=params, timeout=60)
    data = r.json()
    if "error" in data:
        raise SystemExit(f"Instagram {path}: {data['error'].get('message')}")
    return data


def instagram_account(uid, token):
    return graph("GET", uid, token, fields="username")["username"]


def instagram_publish(story, meta):
    uid, token, e = ig_env()
    pub = e["R2_PUBLIC_URL"].rstrip("/")
    files = [ROOT / meta["file"]] + ([ROOT / meta["cover"]] if meta.get("cover") else [])
    r2_upload.upload([str(f) for f in files])
    video_url = f"{pub}/{story}/{files[0].name}"
    params = {"media_type": "REELS", "video_url": video_url, "caption": meta["caption"], "share_to_feed": "true"}
    if meta.get("cover"):
        params["cover_url"] = f"{pub}/{story}/{files[1].name}"
    container = graph("POST", f"{uid}/media", token, **params)["id"]
    print("  Instagram is processing the video", end="", flush=True)
    for _ in range(90):  # up to ~15 minutes
        st = graph("GET", container, token, fields="status_code,status")
        if st["status_code"] == "FINISHED":
            break
        if st["status_code"] in ("ERROR", "EXPIRED"):
            raise SystemExit(f"\n  Instagram could not process the video: {st.get('status')}")
        print(".", end="", flush=True)
        time.sleep(10)
    else:
        raise SystemExit("\n  Instagram is still processing after 15 minutes; nothing was published")
    print()
    media_id = graph("POST", f"{uid}/media_publish", token, creation_id=container)["id"]
    link = graph("GET", media_id, token, fields="permalink").get("permalink")
    r2_upload.delete([f"{story}/{files[0].name}"])  # Instagram keeps its own copy
    return {"id": media_id, "url": link}


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("story")
    ap.add_argument("--youtube", action="store_true")
    ap.add_argument("--shorts", action="store_true")
    ap.add_argument("--instagram", action="store_true")
    ap.add_argument("--go", action="store_true", help="really publish (otherwise a dry run)")
    ap.add_argument("--privacy", default="unlisted", choices=["private", "unlisted", "public"],
                    help="unlisted by default: check it, then make it public by hand in Studio")
    ap.add_argument("--publish-at", help="schedule the YouTube uploads (UTC, e.g. 2026-12-01T18:00:00Z)")
    ap.add_argument("--force", action="store_true", help="post again even if the log says it was posted")
    ap.add_argument("--set-thumbnail", action="store_true",
                    help="only (re)set the custom thumbnail of the already uploaded YouTube video")
    ap.add_argument("--playlist", action="store_true",
                    help="only add this story's already uploaded YouTube videos to their playlists")
    ap.add_argument("--captions", action="store_true",
                    help="only add this story's subtitle tracks to its already uploaded YouTube videos")
    ap.add_argument("--status", action="store_true",
                    help="only show YouTube's processing status of this story's uploaded videos (read-only)")
    a = ap.parse_args()
    targets = [t for t in ("youtube", "shorts", "instagram") if getattr(a, t)] or ["youtube", "shorts", "instagram"]
    if a.publish_at:
        when = dt.datetime.fromisoformat(a.publish_at.replace("Z", "+00:00"))
        if when.tzinfo is None or when <= dt.datetime.now(dt.timezone.utc):
            raise SystemExit("--publish-at must be a future UTC time like 2026-12-01T18:00:00Z")

    cfg_path = ROOT / "src/stories" / a.story / "publish.json"
    if not cfg_path.exists():
        raise SystemExit(f"missing {cfg_path.relative_to(ROOT)} (copy src/stories/layoff/publish.json)")
    cfg = json.loads(cfg_path.read_text())
    log = load_log(a.story)
    if a.status:
        posted = {t: log[t]["id"] for t in ("youtube", "shorts") if log.get(t, {}).get("id")}
        if not posted:
            raise SystemExit("no uploaded YouTube videos in the log for this story")
        found = youtube_status(youtube_client(), list(posted.values()))
        for t, vid in posted.items():
            s = found.get(vid)
            print(f"[{t}] https://youtu.be/{vid}: {describe_status(s) if s else 'not found (deleted?)'}")
        return
    if a.captions:
        posted = {t: log[t]["id"] for t in ("youtube", "shorts") if t in targets and log.get(t, {}).get("id")}
        if not posted:
            raise SystemExit("no uploaded YouTube videos in the log for this story")
        print(f"{'ADDING' if a.go else 'DRY RUN (add --go to add them)'}: {a.story} -> subtitle tracks\n")
        yt = youtube_client()
        for t, vid in posted.items():
            print(f"[{t}] https://youtu.be/{vid}")
            langs = add_captions(yt, a.story, t, vid, a.go)
            if a.go and langs:
                log[t]["captions"] = sorted(set(log[t].get("captions", [])) | set(langs))
                save_log(a.story, log)
        return
    if a.playlist:
        posted = {t: log[t]["id"] for t in ("youtube", "shorts") if t in targets and log.get(t, {}).get("id")}
        if not posted:
            raise SystemExit("no uploaded YouTube videos in the log for this story")
        print(f"{'ADDING' if a.go else 'DRY RUN (add --go to add them)'}: {a.story} -> playlists\n")
        yt = youtube_client()
        for t, vid in posted.items():
            print(f"[{t}] https://youtu.be/{vid}")
            pid = add_to_playlist(yt, t, vid, a.go)
            if a.go:
                log[t]["playlist"] = pid
                save_log(a.story, log)
        return
    if a.set_thumbnail:
        from googleapiclient.http import MediaFileUpload
        vid, thumb = log.get("youtube", {}).get("id"), cfg["youtube"].get("thumbnail")
        if not vid or not thumb:
            raise SystemExit("no uploaded YouTube video (or no thumbnail) in the log for this story")
        check_file(thumb)
        if not a.go:
            print(f"DRY RUN: would set {thumb} as the thumbnail of https://youtu.be/{vid} (add --go)")
            return
        youtube_client().thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(ROOT / thumb), mimetype="image/png")).execute()
        print(f"thumbnail set: https://youtu.be/{vid}")
        return

    print(f"{'PUBLISHING' if a.go else 'DRY RUN (add --go to publish)'}: {a.story} -> {', '.join(targets)}\n")
    plan = []
    for t in targets:
        meta = cfg[t]
        f = check_file(meta["file"])
        for extra in ("thumbnail", "cover"):
            if meta.get(extra):
                check_file(meta[extra])
        done = log.get(t)
        if done and not a.force:
            print(f"[{t}] already posted {done.get('posted')}: {done.get('url')}  (skipping; --force to post again)\n")
            continue
        if t == "instagram":
            uid, token, _ = ig_env()
            who = "@" + instagram_account(uid, token)
            words = meta["caption"]
            how = "publishes immediately (Instagram has no scheduling in the API)"
        else:
            who = "YouTube (sign-in on first run)"
            words = f"{meta['title']}\n{meta['description']}"
            how = f"scheduled for {a.publish_at}" if a.publish_at else f"privacy: {a.privacy}"
        if t != "instagram":
            how += f", playlist \"{PLAYLISTS[t][0]}\", no subscriber notification, AI use: {'yes' if meta.get('ai') else 'no'}, paid promotion: {'yes' if meta.get('paid') else 'no'}"
        print(f"[{t}] {f.relative_to(ROOT)} ({f.stat().st_size / 1e6:.1f} MB) -> {who}, {how}")
        if t != "instagram" and subtitle_files(a.story, t):
            print(f"    subtitles: {', '.join(subtitle_files(a.story, t))}")
        print("    " + words.replace("\n", "\n    ") + "\n")
        plan.append(t)
    yt_plan = [t for t in plan if t != "instagram"]
    if yt_plan:
        print(studio_checklist([(t, None) for t in yt_plan], a.privacy, a.publish_at))
    if not a.go or not plan:
        return

    yt, done_by_hand = None, []
    for t in plan:
        meta = cfg[t]
        print(f"[{t}] publishing...")
        if t == "instagram":
            res = instagram_publish(a.story, meta)
        else:
            yt = yt or youtube_client()
            res = youtube_upload(yt, meta, a.privacy, a.publish_at)
            try:  # the upload is done whatever happens here; --playlist adds it later
                res["playlist"] = add_to_playlist(yt, t, res["id"], True)
            except Exception as e:
                print(f"  NOT added to the playlist ({str(e)[:160]}); run again with --playlist --go")
            try:  # likewise: --captions adds them later
                res["captions"] = add_captions(yt, a.story, t, res["id"], True)
            except Exception as e:
                print(f"  subtitles NOT added ({str(e)[:160]}); run again with --captions --go")
        res["posted"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
        log[t] = res
        save_log(a.story, log)
        print(f"[{t}] done: {res['url']}\n")
        if t != "instagram":
            done_by_hand.append((t, res))
    if done_by_hand:
        print(studio_checklist(done_by_hand, a.privacy, a.publish_at))

if __name__ == "__main__":
    main()
