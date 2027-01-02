# src — the authored source that is version-controlled with the site

This folder is **not** the site. Nothing here is served as a page; `robots.txt` disallows it and
`check_site.py` skips it. The published HTML is what the builders write *outside* it.

What lives here now:

    src/nav.json               the masthead list, in the order it should appear

The console layout is no longer deployed. Its local backup is
`Github_Web/profile_site_backup/src/layouts/console.html`; `build_posts.py` uses
that backup when the public source template is absent. The generators live one
level up in the working copy at `tools/`:

    python3 tools/build_posts.py      posts/*.md -> /posts/*.html; Writing/feed/sitemap are maintained separately
    python3 tools/build_archives.py   active published pages -> /archive/console · line · pixel; frozen copies are retained

`build_posts.py` no longer copies the chrome out of a published page. It fills this template:

    {{TITLE}} {{DESCRIPTION}} {{URL}} {{OG_TYPE}} {{OG_TITLE}} {{OG_DESCRIPTION}}
    {{ROBOTS}} {{HEAD_EXTRA}} {{NAV}} {{CONTENT}}

so a new post, and (next) a whole new tab all inherit the same head, the same masthead
and the same footer. Editing `src/nav.json` and re-running the builders changes the
navigation on every generated page at once — that is the whole point of the folder.
Adding a page is: one nav entry in `nav.json`, one source file, one rebuild. The legacy
post builder no longer writes `writing.html`, `feed.xml`, or `sitemap.xml`.

`index.html` is deliberately **not** generated: it is the reading edition, written by hand with
`assets/note.css`. The console layout is for the console edition, which is what posts and the
data-dense tabs use.

## Retired URL routing

`functions/[[path]].js` and `_routes.json` return 404 only for the retired path forms listed there.
The original `404.html` is retained in the deployment as Cloudflare's internal not-found fallback
so unknown URLs do not fall back to the homepage. Its own public `/404.html` and `/404` routes are
blocked by the Function. Do not remove it without replacing that fallback. Guide media remains
deployed for the unchanged Tektite app.

Round 24 shared sprite sources are deployed as `assets/sprite.svg` and
`assets/pixel-sprite.svg`. The original HTML files are in the local backup, and
their public URLs are included in the same retired-route rules.
