# symba lab homepage

GitHub Pages builds this with Jekyll. Edit and push to `main`.

## Posting content (no commit needed)

News and publications are read from a Google Sheet each time a page opens. The sheet is shared as "anyone with the link".
Seminars, gallery posts and blog posts are notes in this repository: see the next section. The sheet has no tabs for them.

- **Publications**: read from the `publications` tab of the sheet. That tab is a formula mirroring the public columns of a private sheet; edit the private sheet, never the tab. A row shows once "확인" and "랩 홈페이지" are ticked. `_data/publications.yml` is only the fallback shown when the sheet cannot be read.
- **Coauthors**: the `coauthors` tab (also a mirror of the private sheet) lists one person per row: ID, short name, full name, Korean name, affiliation, homepage, Google Scholar, ORCID, show. Each paper's "저자 ID" cell lists those IDs in author order (`me` for the lab's own author, `*` after an ID for equal contribution; the author line itself is generated from these IDs by a formula in the private sheet), which is how two people with the same short name are told apart. Names then link to the first of homepage / Scholar / ORCID and show a card with the papers written together. If the number of IDs differs from the number of authors, that paper's names stay plain text.
- **News**: add a row to the `news` tab of the sheet: date, text, link (optional), visible.
- **Visible** is a checkbox. A new row stays hidden until it is ticked. Rows are sorted by date, newest 6 shown.

Hidden rows are only left out of the pages. Anyone with the sheet link can still read them.

## Posts: blog, gallery, seminars (needs a commit)

Every post is one Markdown note, and the folder decides what it is:

- `_blog/` → `/blog/note-name/`
- `_gallery/` → `/gallery/note-name/`. Photos stay in Google Drive: make a folder for the post (anywhere shared as "anyone with the link", e.g. inside the gallery folder), put the photos in it, and paste the folder's link into the `source` property (the link from the browser or from Drive for desktop's "Copy link", both work). Photos are shown in file-name order (each one goes into the shortest column at that point, so they read roughly left to right) and the first one is the cover. Up to 100 photos per folder. A Drive folder without a note is not shown.
- `_seminars/` → `/seminars/note-name/`. The template has `time`, `place`, `speaker`, `affiliation`, `paper` and `paper_link`: fill in what applies and leave the rest empty, only the filled ones are shown (`paper_link` turns the paper title into a link). `thumbnail` is the picture on the card in the list (it is not shown inside the post): a YouTube link gives the video still, a Drive file link (PDF, slides, image) its first page, or give an image address or the name of an image file in this repository. Videos and material go in the text: a YouTube or Drive link alone on a line becomes a player or a picture, as many as you like. Set `date` to the day of the seminar (the plugin below fills in the day the note was made; change it).

All three use the same page (`_layouts/post.html`), so they look the same and everything below (properties, pictures, math, callouts) works in all of them. `source` (a Drive folder link) adds a photo grid under the text; `thumbnail` works in blog posts too.

Members: one note per person in `_members/` (the template `_templates/member.md` fills in the properties), all shown on one page, `/members/`. There are no personal pages. The page and its menu entry stay hidden until `members` is set to `true` in `_data/modules.yml`; the notes can be read in this public repository either way, so do not add real people before then.

- `name`: the name on the card (left empty, the file name is used). `name_ko`: shown small next to it.
- `group`: which section the person is in: `pi`, `grad`, `intern` or `alumni`. Anything else and the person is not shown. A section without people is not shown; section names and order are `groups` in `_data/t.yml`.
- `role` (e.g. `Ph.D. student`), `since` (the year joined; people are ordered by it within a section), `interests` (one line), `now` (for alumni: where they are now, shown after an arrow).
- `photo`: read like `thumbnail` above: a Drive file link (shared as "anyone with the link"), an image address, or the name of an image file in this repository. A square crop is shown; without a photo, or if it cannot be read, the lab symbol is shown.
- `homepage`, `scholar`, `github`: full addresses, shown as links. `email`: shown as a public mail link.
- The text of the note is a short bio (plain Markdown; the Obsidian extras for posts are not applied here).
- To keep one person off the page, add `published: false` to the note.

To add another kind of post: one line under `collections` and one under `defaults` in `_config.yml`, a line with the same name in `_data/modules.yml` and `_data/t.yml`, a list page (`name/index.html`), and the folder `_name/`.


Writing in Obsidian: open this repository as a vault (settings are in `.obsidian/app.json`, not committed: standard Markdown links, attachments saved to `assets/blog/`, new notes in `_blog/`, templates in `_templates/`). Make a gallery, seminar or member note by creating it in `_gallery/`, `_seminars/` or `_members/` (right-click the folder → New note). The site's code folders look empty in Obsidian (it does not list HTML or YAML files); the snippet `.obsidian/snippets/blog-only.css` hides them, turn it on once per computer in Settings → Appearance → CSS snippets. Paste an image and it just works; a line holding only a YouTube URL becomes a video. Also handled on post pages: `![[image.png|width]]` (looked up in `assets/blog/`), `[[other post|label]]` (by file name or title), `> [!note]` callouts, `==highlight==`, `%%comments%%` (hidden on the page only: they stay in the page source and in this public repository), `$$math$$`. Not handled: note embeds (`![[note]]`), Mermaid, Dataview, `#tags` written inside the text.
Large photos: upload to Google Drive, share the file (or its folder) as "anyone with the link", and write `![caption](the share link)` or put the share link alone on a line. The post page turns it into the picture (`![caption|480](link)` sets the width). A share link alone on a line also works for a video in Drive (it becomes a player) and for a PDF or slides (the first page is shown and links to the file).
Small pictures can simply be pasted in Obsidian: they are saved to `assets/blog/` and committed with the post.

One Markdown file is one post. Name the file anything: the name becomes the address (`my note.md` → `/blog/my-note/`), so renaming a file changes its address. An old-style name like `2026-12-25-some-title.md` still works (address `/blog/some-title/`); the date still comes from the `date` property, not from the name.
Start the file with properties between two `---` lines, then write the text. In Obsidian, insert the template `post` (`_templates/post.md`); the two plugins below add the dates.

- `title`: the title. Left empty, the file name is used.
- `date`: the day it was written, like `2026-12-25`. Posts are listed newest first. Left out or left empty, the post is dated `2000-01-01` and sinks to the bottom of the list, so it is easy to spot. **Never put anything but a date in it: one such post stops the whole site build.**
- `updated`: the day it was last edited. Shown under the date when it is later than the date.
- `tags`: a list, shown under the title as chips. There are no tag pages.
- Seminar details (`time`, `place`, `speaker`, …) `thumbnail` (seminars, blog) and `source` (gallery): see above. Templates: `_templates/gallery.md`, `_templates/seminar.md`.
- `description`: one line for search engines and link previews. In the seminar list it is the text on the card (the list shows the thumbnail and this line, not the text of the post).
- `published`: `false` keeps the post off the site (left empty, it counts as `true`). The file can still be read in this public repository.
- `lang: en` for a post in English (the default is `ko`). Not in the template; add it when needed.

Dates filled in automatically (optional): two Obsidian community plugins, Linter and Templater. Both are committed with their settings in `.obsidian/plugins/` (unmodified releases: [Linter](https://github.com/platers/obsidian-linter) 1.35.0, needs Obsidian 1.14.4 or newer, and [Templater](https://github.com/SilentVoid13/Templater) 2.27.0), so a pull installs them. On each computer turn the two plugins on once (Settings → Community plugins), and turn on one switch that is kept per computer: Templater → Trigger Templater on new file creation. The rest of `.obsidian/` is not committed. For reference, the committed settings are:

- Linter writes `date` (the day the file was created) into a post that has none, replaces a `date` that is not written like `2026-12-25` with that day, and moves `updated` to today when the text changes. Settings: YAML → YAML Timestamp on; Date created key `date`, source of truth `file system`; Date modified key `updated`, source of truth `user or Linter edits`; Format `YYYY-MM-DD`; Update YAML timestamp on file contents update `after 5 seconds`. General → Files to ignore: `^(?!_(blog|gallery|seminars)/)`, so nothing but posts is touched.
- Templater starts a new note in `_blog/`, `_gallery/`, `_seminars/` or `_members/` with its template. Settings: Template folder location `_templates`; Trigger Templater on new file creation on; Template matching mode `Folder templates`; Only trigger for files matching a template rule on; Folder templates `_blog` → `_templates/post.md`, `_gallery` → `_templates/gallery.md`, `_seminars` → `_templates/seminar.md`, `_members` → `_templates/member.md`. Keep "Only trigger…" on: without it Templater runs any Templater code found in a file that arrives with a pull.
- Keep Templater (`<% %>`) and Templates (`{{date}}`) expressions out of `date`. Unprocessed, they are not a date and stop the site build.

Math: wrap LaTeX in `$$ … $$` (inline inside a sentence, or alone in a paragraph for a centred block). A single `$` does not work.
A post dated in the future is shown right away. `/blog/`, `/gallery/` and `/seminars/` list every post of their kind.
On github.com: open the folder (`_blog`, `_gallery`, `_seminars`), Add file → Create new file, write, Commit.

## Editing the site

- Show or hide a module (lion, research, publications, members, news, seminars, blog, gallery, join): `_data/modules.yml`
- Text (en, ko): `_data/t.yml`
- Publications: `_data/publications.yml`
- Sheet id, API key: `_config.yml`.
  The key only works for the Drive API from this site's address, so gallery photos do not load on localhost (the cards and the text do).
- Pages: `index.html` (home), `members/`, `publications/`, `seminars/`, `gallery/`, `blog/` (each an `index.html`), `404.html` (shown for an address that does not exist). Frame around every page: `_layouts/default.html`. A post of any kind: `_layouts/post.html`. Lists: `_includes/feed.html` (blog and seminar pages: one card per post; a blog card previews the text, a seminar card shows the thumbnail and `description`), `_includes/list.html` (seminars on the home page), `_includes/gcards.html`, `_includes/pubs.html`
- All scripts (menu, lion, news tab, photo folders, publications from the sheet, Obsidian syntax in posts): `assets/site.js`
- After changing the Obsidian syntax code in `assets/site.js`, open `_test/obsidian.html` in a browser: it shows PASS, or FAIL with what broke (memos, highlights, dollar signs, links, images, callouts, videos). The folder is not published.
- Styles: `assets/style.css`. Light and dark colours are the variables at the top.
- Seasonal lions: `assets/lions/lion-MM.svg` (preview with `?m=7`)
