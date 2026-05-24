#!/usr/bin/env python3
"""
build-cli-guide.py — generates docs/tau-cli-guide.pdf

A printable reference manual for the `pnpm tau` CLI. Run:
    python3 docs/build-cli-guide.py

Layout: portrait Letter, ~12 pages. Dark headings with the site palette,
white body for printability. Monospace blocks for every command + example.
Regenerate any time you change the CLI.
"""

from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Preformatted,
    Table, TableStyle, KeepTogether,
)
from reportlab.lib.enums import TA_LEFT, TA_CENTER

# ── palette ───────────────────────────────────────────────────────────────────
VOID    = colors.HexColor("#0a0612")
PURPLE  = colors.HexColor("#8021DE")
PINK    = colors.HexColor("#FF2E97")
CYAN    = colors.HexColor("#00E5FF")
INK     = colors.HexColor("#2a2640")
MUTED   = colors.HexColor("#6B5B8A")
RULE    = colors.HexColor("#dcd6ee")

OUT = "docs/tau-cli-guide.pdf"

# ── styles ────────────────────────────────────────────────────────────────────
base = getSampleStyleSheet()

H1 = ParagraphStyle("H1",     parent=base["Title"],
    fontName="Helvetica-Bold",  fontSize=28, leading=34,
    textColor=PURPLE,           spaceAfter=4)

SUB = ParagraphStyle("SUB",    parent=base["Normal"],
    fontName="Courier",         fontSize=11, leading=16,
    textColor=MUTED,            spaceAfter=20, alignment=TA_CENTER)

# Code-block style sized for the cover-page subtitle (one line, centered look)
COVER_CODE = ParagraphStyle("COVER_CODE", parent=base["Code"],
    fontName="Courier",         fontSize=11, leading=16,
    textColor=MUTED,            alignment=TA_CENTER,
    spaceBefore=0,              spaceAfter=18)

H2 = ParagraphStyle("H2",     parent=base["Heading2"],
    fontName="Helvetica-Bold",  fontSize=18, leading=22,
    textColor=PURPLE,           spaceBefore=18, spaceAfter=8)

H3 = ParagraphStyle("H3",     parent=base["Heading3"],
    fontName="Helvetica-Bold",  fontSize=13, leading=18,
    textColor=PINK,             spaceBefore=12, spaceAfter=4)

BODY = ParagraphStyle("BODY", parent=base["BodyText"],
    fontName="Helvetica",       fontSize=10.5, leading=15,
    textColor=INK,              spaceAfter=8)

NOTE = ParagraphStyle("NOTE", parent=base["BodyText"],
    fontName="Helvetica-Oblique", fontSize=10, leading=14,
    textColor=MUTED,            spaceAfter=8, leftIndent=12)

CODE = ParagraphStyle("CODE", parent=base["Code"],
    fontName="Courier",         fontSize=9.5, leading=13,
    textColor=INK,              backColor=colors.HexColor("#f4f0fb"),
    borderColor=PURPLE,         borderPadding=8, borderWidth=0,
    leftIndent=0, rightIndent=0, spaceBefore=4, spaceAfter=10)

INLINE_CODE_TPL = '<font name="Courier" color="#5a1aa0">{}</font>'
def ic(s):  # inline code
    return INLINE_CODE_TPL.format(s.replace("&", "&amp;").replace("<", "&lt;"))

# ── helpers ───────────────────────────────────────────────────────────────────
def divider(w=6.5*inch, color=PURPLE, h=1.2):
    t = Table([[""]], colWidths=[w], rowHeights=[h])
    t.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,-1), color)]))
    return t

def code_block(text):
    # strip leading newline if present
    return Preformatted(text.strip("\n"), CODE)

def cover_page(story):
    story.append(Spacer(1, 1.6*inch))
    story.append(Paragraph("tau CLI", H1))
    # Preformatted, NOT Paragraph — the Paragraph XML parser turns the
    # angle-bracket placeholders into black-box glyphs in some font contexts.
    story.append(Preformatted(
        "$ pnpm tau <command> <subcommand> [args...]",
        COVER_CODE,
    ))
    story.append(divider(w=2.6*inch, color=PINK, h=2))
    story.append(Spacer(1, 0.5*inch))
    story.append(Paragraph(
        "A printable reference for the content tool that ships with "
        "tau-site. Every page on the public site is editable from this CLI "
        "without ever opening a TypeScript file. This document covers the "
        "syntax for each command, what it edits on disk, and the workflow "
        "for getting changes live.",
        BODY))
    story.append(Spacer(1, 0.4*inch))
    story.append(Paragraph(
        "<b>Audience:</b> tau, alone, on the home server.<br/>"
        "<b>Prerequisites:</b> node 22+, pnpm, $EDITOR set to your editor of choice.<br/>"
        "<b>Project root:</b> ~/Documents/tau-site",
        BODY))
    story.append(Spacer(1, 0.6*inch))
    story.append(Paragraph(
        "regenerate this guide with <font name='Courier'>python3 docs/build-cli-guide.py</font>",
        NOTE))
    story.append(PageBreak())

def toc(story):
    story.append(Paragraph("Contents", H2))
    items = [
        ("1.  Anatomy of a command",          "How to read every entry in this guide"),
        ("2.  The publish flow",              "What turns an edit into a live change"),
        ("3.  post",                          "Blog posts on the home feed"),
        ("4.  project",                       "Project list + per-project detail pages"),
        ("5.  now",                           "The /now page"),
        ("6.  video",                         "Featured video recommendations"),
        ("7.  channel",                       "YouTube channels for the RSS aggregator"),
        ("8.  watching",                      "Entertainment buckets (shows / games / books / movies)"),
        ("9.  shrine",                        "Raw-HTML shrines under public/shrine/"),
        ("10. album",                         "Gallery album folders"),
        ("11. photo",                         "Gallery photos"),
        ("12. track",                         "Music files"),
        ("13. link",                          "Outbound links + their group headings"),
        ("14. social",                        "Social-network profiles"),
        ("15. button",                        "88×31 buttons on /links"),
        ("16. publish",                       "Build + (optional) docker redeploy"),
        ("17. Glossary",                      "Shorthand used throughout this guide"),
    ]
    data = [[Paragraph(f"<b>{n}</b>", BODY), Paragraph(d, BODY)] for n, d in items]
    t = Table(data, colWidths=[2.1*inch, 4.4*inch])
    t.setStyle(TableStyle([
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("BOTTOMPADDING", (0,0), (-1,-1), 4),
    ]))
    story.append(t)
    story.append(PageBreak())

def anatomy(story):
    story.append(Paragraph("1. Anatomy of a command", H2))
    story.append(Paragraph(
        "Every CLI invocation follows the same pattern. Read it left to right:",
        BODY))
    story.append(code_block("""
pnpm tau <command> <subcommand> [args...]
─────── ────────── ─────────── ─────────
   │        │           │          │
   │        │           │          └──  Inputs the subcommand needs.
   │        │           │               Quoted strings if they contain spaces.
   │        │           │
   │        │           └──  The verb. add | list | edit | delete | status | ...
   │        │
   │        └──  The noun. post | project | now | watching | photo | ...
   │
   └──  Always 'pnpm tau'. Routes the call to scripts/cli/tau.mjs.
"""))
    story.append(Paragraph(
        "Two real examples, dissected:",
        BODY))
    story.append(code_block("""
pnpm tau project status fpga-audio-synth complete
        \\___/  \\____/  \\______________/  \\______/
         noun    verb        target         value

pnpm tau watching add shows currently "vinland saga"
        \\______/  \\_/  \\___/ \\______/  \\___________/
          noun    verb medium  bucket       entry
"""))
    story.append(Paragraph("Conventions used throughout this guide", H3))
    story.append(Paragraph(
        "Square brackets mean optional. Angle brackets mean a placeholder you "
        "fill in. Quotes around a placeholder mean the value should be quoted "
        "if it contains spaces or punctuation. Pipes (|) separate alternatives.",
        BODY))
    story.append(code_block("""
[note]                  ← optional. omit entirely if you don't want it.
<id>                    ← required. replace with a real value.
"<entry>"               ← required. quote it if there are spaces.
add | list | delete     ← pick exactly one.
"""))
    story.append(Paragraph(
        "If you run a command wrong, you get a usage hint, not a stack trace. "
        "If you run it with no subcommand at all (e.g. <font name='Courier'>"
        "pnpm tau post</font>), you get that command's full help.",
        BODY))
    story.append(PageBreak())

def publish_flow(story):
    story.append(Paragraph("2. The publish flow", H2))
    story.append(Paragraph(
        "The CLI only edits files. Files become a website only after a build. "
        "Three things can trigger that build:",
        BODY))
    story.append(Paragraph("a. The dev server (instant, for testing)", H3))
    story.append(Paragraph(
        "Run <font name='Courier'>pnpm dev</font> in a terminal you keep open. "
        "Most edits hot-reload — refresh your browser and they're there. "
        "Exceptions: changes to shrines and YouTube channel IDs need either "
        "the CLI (which re-indexes for you) or a dev restart.",
        BODY))
    story.append(Paragraph("b. A static build (what gets deployed)", H3))
    story.append(Paragraph(
        "Run <font name='Courier'>pnpm build</font>. Output lands in "
        "<font name='Courier'>out/</font>. nginx serves that folder in production.",
        BODY))
    story.append(Paragraph("c. The one-shot publish command", H3))
    story.append(Paragraph(
        "Run <font name='Courier'>pnpm tau publish</font>. Does the build, "
        "then offers to rebuild and restart the docker site container if "
        "compose is available locally. This is the command to remember.",
        BODY))
    story.append(Paragraph("What auto-runs vs what you trigger", H3))
    table_data = [
        ["Edit kind",                          "Auto-reindex?",  "Needs build?"],
        ["post / project / video / watching",  "n/a (just JSON)", "yes"],
        ["channel (add new id)",               "no",              "yes (re-fetches RSS)"],
        ["shrine new / delete (via CLI)",      "YES — instant",   "yes for prod"],
        ["album new / delete (via CLI)",       "YES — instant",   "yes for prod"],
        ["photo add / delete (via CLI)",       "YES — instant",   "yes for prod"],
        ["editing a shrine HTML directly",     "no — run reindex","yes"],
        ["dropping files in public/images/",   "no — run reindex","yes"],
        ["dropping files in public/music/",    "no — scan at build","yes"],
    ]
    t = Table(table_data, colWidths=[2.4*inch, 2.0*inch, 2.0*inch])
    t.setStyle(TableStyle([
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("BACKGROUND", (0,0), (-1,0), PURPLE),
        ("FONTNAME", (0,1), (-1,-1), "Helvetica"),
        ("FONTSIZE", (0,0), (-1,-1), 9),
        ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
        ("BOTTOMPADDING", (0,0), (-1,-1), 5),
        ("TOPPADDING", (0,0), (-1,-1), 5),
        ("LEFTPADDING", (0,0), (-1,-1), 6),
        ("LINEBELOW", (0,0), (-1,0), 0.5, INK),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, colors.HexColor("#f7f4fc")]),
    ]))
    story.append(t)
    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "<b>Reindex without a full build:</b> <font name='Courier'>pnpm reindex</font>. "
        "This re-scans shrines + albums and writes the JSON the nav uses.",
        BODY))
    story.append(PageBreak())

# ── command sections ──────────────────────────────────────────────────────────

def cmd_section(story, n, name, summary, edits, subs, examples, notes=None):
    """Standard rendering for each command family."""
    story.append(Paragraph(f"{n}. {name}", H2))
    story.append(Paragraph(summary, BODY))
    story.append(Paragraph(f"<b>Edits:</b> {edits}", BODY))
    story.append(Paragraph("Subcommands", H3))
    story.append(code_block(subs))
    story.append(Paragraph("Examples", H3))
    story.append(code_block(examples))
    if notes:
        story.append(Paragraph("Notes", H3))
        for n_ in notes:
            story.append(Paragraph("• " + n_, BODY))
    story.append(Spacer(1, 8))

def post_section(story):
    cmd_section(story, 3, "post",
        "Short posts that appear in the home feed and in the /void archive.",
        "src/data/posts.json",
        """\
pnpm tau post add
pnpm tau post list
pnpm tau post edit <id>
pnpm tau post delete <id>            (alias: rm)
""",
        """\
pnpm tau post add
  ? title › got the UART working (finally)
  ? tags (comma-separated) › embedded, hardware
  ? mood (optional) › vindicated
  ? write the body in $EDITOR? (Y/n) › y
    [opens your editor; save + close when done]
  ✓ added post uart-tx-rx-swap-2 — got the UART working (finally)

pnpm tau post edit uart-tx-rx-swap
pnpm tau post delete soldering-station-died
""",
        notes=[
            "The id is auto-generated from the title (kebab-case). If a slug "
            "would collide, the CLI appends -2, -3, ... until unique.",
            "Posts appear newest-first; the date is captured at creation time. "
            "Editing does NOT bump the date (so edits don't float to the top).",
            "Bodies support multi-paragraph prose. Separate paragraphs with a "
            "blank line in your editor (\\n\\n in the JSON).",
        ])

def project_section(story):
    cmd_section(story, 4, "project",
        "Hardware/software projects shown on /projects and /projects/[id]. "
        "In-progress and planned items show on the landing page; complete and "
        "shelved items live in /projects/archive.",
        "src/data/projects.json",
        """\
pnpm tau project add
pnpm tau project list
pnpm tau project edit <id>
pnpm tau project status <id> <in-progress|planned|complete|shelved>
pnpm tau project progress <id> <0-100>
pnpm tau project delete <id>
""",
        """\
pnpm tau project add
pnpm tau project status fpga-audio-synth complete
pnpm tau project progress fpga-audio-synth 75
pnpm tau project edit fpga-audio-synth
pnpm tau project delete crt-terminal
""",
        notes=[
            "status complete auto-sets progress to 100%.",
            "Every status / progress change bumps the `updated` field, which "
            "is what the home updates feed sorts by.",
            "edit opens the long-form body in $EDITOR and re-prompts for "
            "name + blurb; everything else stays as-is unless changed.",
        ])

def now_section(story):
    cmd_section(story, 5, "now",
        "The /now page — sections like 'currently building', 'currently reading'.",
        "src/data/now.json",
        """\
pnpm tau now edit       (default — you can just run `pnpm tau now`)
""",
        """\
pnpm tau now edit
  [opens src/data/now.json in $EDITOR — add sections / lines / reorder]
  ✓ saved.
""",
        notes=[
            "The structure is an array of { heading, lines }. The CLI validates "
            "that it still parses as JSON after you save — if you mistype, it "
            "tells you and DOES NOT overwrite the file.",
            "/now shows a 'last touched' date auto-stamped from this file's "
            "mtime, so a save updates the date for free.",
        ])

def video_section(story):
    cmd_section(story, 6, "video",
        "Featured video recommendations. First FEATURED_LIMIT (5) appear on "
        "/videos; the rest spill into /videos/archive.",
        "src/data/featured-videos.json",
        """\
pnpm tau video add
pnpm tau video list
pnpm tau video edit <n>
pnpm tau video delete <n>
""",
        """\
pnpm tau video add
  ? title › a guy soldering a transistor radio from scratch
  ? url › https://example.com
  ? note (a short reason it's worth watching) › hour-long no-talk POV.
  ✓ added "..." at position 1

pnpm tau video list
  featured  #01  a guy soldering a transistor radio from scratch
  featured  #02  the breaking bad chemistry breakdown
  ...

pnpm tau video delete 6
""",
        notes=[
            "Index <n> is 1-based and matches the number shown by `video list`.",
            "Newest add goes to position 1. To pin an old favorite back to "
            "the top, delete it and re-add.",
        ])

def channel_section(story):
    cmd_section(story, 7, "channel",
        "YouTube channels on /videos. Each channel can have an optional URL "
        "(makes the name clickable, opens in a new tab) and an optional id "
        "(UCxxx — used by the RSS aggregator). They're independent.",
        "src/data/channels.json",
        """\
pnpm tau channel add "<name>" <url> [id]
pnpm tau channel list
pnpm tau channel delete "<name>"
""",
        """\
pnpm tau channel add "Big Clive" https://youtube.com/@bigclive UCtjmZIPGCY2yMtRRfPSdNzg
pnpm tau channel add "Switch and Click" https://youtube.com/@switchandclick
pnpm tau channel add "8-bit Guy" - UCgaTOpaA86yp1G7Yyhsmnpw         # "-" = no clickable link
pnpm tau channel delete "Big Clive"
""",
        notes=[
            "Argument order is name, url, id (id last because it's optional "
            "and least often known by heart).",
            "Pass \"-\" or \"\" for the url if you want the channel listed but "
            "NOT clickable. Pass nothing for id if you don't have the UCxxx "
            "(the channel still shows; just no RSS).",
            "Find the channel id by viewing-source on the channel page and "
            "searching for 'channelId', or use the youtube.com/channel/UCxxx URL.",
            "The RSS feed is regenerated by `pnpm build` — adding a channel "
            "with an id and refreshing dev won't pull videos until you build.",
        ])

def watching_section(story):
    cmd_section(story, 8, "watching",
        "Entertainment buckets on /entertainment. Four media (shows | games | "
        "books | movies), each with three buckets (currently | favorites | "
        "backlog).",
        "src/data/entertainment.json",
        """\
pnpm tau watching add    <medium> <bucket> "<entry>"
pnpm tau watching remove <medium> <bucket> "<entry>"           (alias: rm)
pnpm tau watching move   <medium> <from> <to> "<entry>"
pnpm tau watching list   [medium] [bucket]
""",
        """\
pnpm tau watching add shows currently "vinland saga"
pnpm tau watching move books currently favorites "berserk vol. 39"
pnpm tau watching remove games backlog "tunic"
pnpm tau watching list
pnpm tau watching list shows
pnpm tau watching list shows backlog
""",
        notes=[
            "Quote the entry if it has spaces, punctuation, or shell-special "
            "characters. Single or double quotes both work.",
            "move is shorthand for remove+add and is the right verb when you "
            "finish a backlog item (move it to favorites) or start one "
            "(move it from backlog to currently).",
        ])

def shrine_section(story):
    cmd_section(story, 9, "shrine",
        "Hand-rolled HTML shrines served at /shrine/<name>.html. Tau-only zone "
        "— no React, do whatever you want with the markup.",
        "public/shrine/<name>.html + src/data/shrines.json (auto)",
        """\
pnpm tau shrine new <slug>
pnpm tau shrine list
pnpm tau shrine delete <slug>
""",
        """\
pnpm tau shrine new "berserk"
  ✓ created public/shrine/berserk.html
  › dropdown re-indexed. if dev is running, just refresh.
  ? open it in $EDITOR now? (y/N) › y

pnpm tau shrine list
pnpm tau shrine delete test-shrine
""",
        notes=[
            "new copies public/shrine/_template.html and replaces the example "
            "labels with your slug. The template uses inline CSS in the site "
            "palette so it looks at home immediately — gut it when you're "
            "ready to roll your own design.",
            "The Shrines nav dropdown re-populates from the index file "
            "automatically after every CLI mutation.",
            "Custom display name: put a comment at the top of the HTML like "
            "<!-- title: My Custom Label --> and the index picks it up.",
        ])

def album_section(story):
    cmd_section(story, 10, "album",
        "Gallery album folders under public/images/. Each becomes a route at "
        "/gallery/<slug> and an entry in the Gallery nav dropdown.",
        "public/images/<slug>/ + src/data/albums.json (auto)",
        """\
pnpm tau album new <slug>
pnpm tau album list
pnpm tau album delete <slug>          (only if empty)
""",
        """\
pnpm tau album new "synth-builds"
pnpm tau album list
pnpm tau album delete synth-builds    (only after removing every photo)
""",
        notes=[
            "delete is intentionally restricted to empty albums. To delete a "
            "non-empty album, remove the photos first with `tau photo delete`.",
            "The defaults (projects / travel / misc) always show up in the "
            "dropdown even when empty.",
            "Album labels in the nav are derived from the slug via title-case "
            "(synth-builds → Synth Builds).",
        ])

def photo_section(story):
    cmd_section(story, 11, "photo",
        "Photos inside a gallery album. The CLI copies a file from anywhere "
        "on disk into the right public folder.",
        "public/images/<album>/<file> + albums.json count",
        """\
pnpm tau photo add <file-path> <album>
pnpm tau photo delete <album> <filename>    (alias: rm)
pnpm tau photo list [album]
""",
        """\
pnpm tau photo add ~/Pictures/setup.jpg projects
pnpm tau photo add ./oscilloscope.png projects
pnpm tau photo delete projects oscilloscope.png
pnpm tau photo list
pnpm tau photo list travel
""",
        notes=[
            "Allowed extensions: jpg, jpeg, png, gif, webp, avif.",
            "If a file with the same name already exists in the album, the "
            "CLI prompts to overwrite or rename.",
            "Original file is left untouched — the CLI only copies.",
        ])

def track_section(story):
    cmd_section(story, 12, "track",
        "Music files served on /music. The page lists them with native HTML5 "
        "audio controls; a richer custom player is on the roadmap.",
        "public/music/<file>",
        """\
pnpm tau track add <file-path>
pnpm tau track delete <filename>            (alias: rm)
pnpm tau track list
""",
        """\
pnpm tau track add ~/Music/bell-patch.mp3
pnpm tau track delete bell-patch.mp3
pnpm tau track list
""",
        notes=[
            "Allowed extensions: mp3, ogg, wav, flac, m4a.",
            "Track title is the filename with dashes/underscores → spaces, "
            "minus the extension. Name files like 3-2-bell-patch.mp3 for "
            "clean display.",
        ])

def link_section(story):
    cmd_section(story, 13, "link",
        "Outbound links on /links, organized into groups by heading.",
        "src/data/links.json",
        """\
pnpm tau link add "<group>" "<label>" <url> [note]
pnpm tau link remove "<group>" "<label>"           (alias: rm)
pnpm tau link list
pnpm tau link group new "<heading>"
pnpm tau link group remove "<heading>"             (only if empty)
""",
        """\
pnpm tau link group new "feeds i actually read"
pnpm tau link add "feeds i actually read" "hackernews" \\
    "https://news.ycombinator.com" "rotting my brain since 2011"
pnpm tau link remove "feeds i actually read" "hackernews"
pnpm tau link group remove "feeds i actually read"
""",
        notes=[
            "Quote both the group heading and the label — they contain spaces.",
            "URL and note are positional; if you want a note, the url comes first.",
            "Groups must exist before you can add a link to them.",
        ])

def social_section(story):
    cmd_section(story, 14, "social",
        "Tiles on /socials with inline SVG logos.",
        "src/data/socials.json",
        """\
pnpm tau social add <label> <handle> <url> <icon>
pnpm tau social remove <label>                       (alias: rm)
pnpm tau social list
""",
        """\
pnpm tau social add lastfm tau https://last.fm/user/tau globe
pnpm tau social remove lastfm
""",
        notes=[
            "icon must be one of: github, mastodon, bandcamp, matrix, email, "
            "rss, discord, youtube, soundcloud, globe.",
            "To add a brand glyph the CLI doesn't know yet, append it to "
            "src/components/SocialIcon.tsx (single SVG path).",
        ])

def button_section(story):
    cmd_section(story, 15, "button",
        "The classic 88×31 button wall at the bottom of /links.",
        "src/data/buttons.json + public/blinkies/<file>",
        """\
pnpm tau button add "<alt>" <image-url> <url>
pnpm tau button remove "<alt>"                       (alias: rm)
pnpm tau button list
""",
        """\
pnpm tau button add "Neocities" /blinkies/neocities.gif https://neocities.org
pnpm tau button remove "Neocities"
""",
        notes=[
            "Drop the GIF into public/blinkies/ FIRST, then add the entry. "
            "image-url is the public path that starts with /.",
            "Real 88×31s are tiny GIFs — there's a section on /links that "
            "explains the convention to visitors.",
        ])

def publish_section(story):
    cmd_section(story, 16, "publish",
        "The 'I'm done editing, push it live' command.",
        "(triggers build + optional docker reload)",
        """\
pnpm tau publish
""",
        """\
pnpm tau publish
  › running `pnpm build` ...
    [shrines + albums + youtube feed indexers run]
    [next build produces out/]
  ✓ static export ready in out/
  ? also rebuild and restart the docker site container? (y/N) › y
    [docker compose build site && docker compose up -d site]
  ✓ site redeployed.
""",
        notes=[
            "If docker-compose isn't available locally (e.g. you're on a "
            "laptop, not the server), the CLI skips the redeploy step and "
            "tells you the exact commands to run on the server.",
            "Use this every time you've made a batch of content edits and "
            "want them live. For quick visual checks, `pnpm dev` is faster.",
        ])

def glossary(story):
    story.append(Paragraph("17. Glossary", H2))
    items = [
        ("slug",          "A kebab-case identifier derived from a title. URL-safe. Example: 'My Cool Post' → my-cool-post."),
        ("medium",        "One of: shows, games, books (incl. manga), movies. Used in `watching`."),
        ("bucket",        "One of: currently, favorites, backlog. Used in `watching`."),
        ("indexer",       "A small script in scripts/ that scans the filesystem and writes a JSON file the site reads at build time. Currently: shrines, albums, youtube feed."),
        ("reindex",       "Re-run the indexers without a full build. `pnpm reindex`. The CLI does this for you on every shrine/album/photo mutation."),
        ("publish",       "Build the static site, optionally redeploy the docker container. `pnpm tau publish`."),
        ("dev server",    "`pnpm dev` — runs Next.js locally with hot reload. Most edits show up the moment you refresh the browser."),
        ("$EDITOR",       "Your terminal text editor. Set with `export EDITOR=nano` (or vim, micro, helix, 'code -w', whatever). The CLI opens it for long-form fields."),
        ("home feed",     "The 'screaming into the void' section on /. Limited to 5 posts; the rest live on /void."),
        ("/void",         "The paginated full post archive. Auto-paginated 4 per page."),
        ("static export", "next build with output:'export' — produces plain HTML/CSS/JS in out/. No Node runtime needed in production. Nginx serves it."),
    ]
    data = [[Paragraph(f"<b><font name='Courier'>{k}</font></b>", BODY),
             Paragraph(v, BODY)] for k, v in items]
    t = Table(data, colWidths=[1.5*inch, 5.0*inch])
    t.setStyle(TableStyle([
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("BOTTOMPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 4),
        ("LINEBELOW", (0,0), (-2,-1), 0.3, RULE),
    ]))
    story.append(t)
    story.append(Spacer(1, 18))
    story.append(divider(w=2*inch, color=PINK))
    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "Generated from scripts/cli/. If you add a new subcommand, rerun "
        "<font name='Courier'>python3 docs/build-cli-guide.py</font> to update.",
        NOTE))

# ── footer ────────────────────────────────────────────────────────────────────
def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Courier", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(0.5*inch, 0.4*inch, "tau cli — reference manual")
    canvas.drawRightString(8.0*inch, 0.4*inch, f"page {doc.page}")
    canvas.restoreState()

# ── assemble ──────────────────────────────────────────────────────────────────
def build():
    doc = SimpleDocTemplate(
        OUT, pagesize=LETTER,
        leftMargin=0.6*inch, rightMargin=0.6*inch,
        topMargin=0.7*inch,  bottomMargin=0.7*inch,
        title="tau CLI reference",
        author="τ",
    )
    story = []
    cover_page(story)
    toc(story)
    anatomy(story)
    publish_flow(story)
    post_section(story)
    project_section(story)
    now_section(story)
    video_section(story)
    channel_section(story)
    watching_section(story)
    shrine_section(story)
    album_section(story)
    photo_section(story)
    track_section(story)
    link_section(story)
    social_section(story)
    button_section(story)
    publish_section(story)
    story.append(PageBreak())
    glossary(story)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    print(f"wrote {OUT}")

if __name__ == "__main__":
    build()
