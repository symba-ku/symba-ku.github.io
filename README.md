# symba lab homepage

GitHub Pages builds this with Jekyll. Edit and push to `main`.

## Posting content (no commit needed)

News, seminars and the gallery are read from Google Drive each time a page opens.
The Drive items live in one folder and are shared as "anyone with the link".

- **Publications**: read from the `publications` tab of the sheet. That tab is a formula mirroring the public columns of a private sheet; edit the private sheet, never the tab. A row shows once "확인" and "랩 홈페이지" are ticked. `_data/publications.yml` is only the fallback shown when the sheet cannot be read.
- **Coauthors**: the `coauthors` tab (also a mirror of the private sheet) lists one person per row: ID, short name, full name, Korean name, affiliation, homepage, Google Scholar, ORCID, show. Each paper's "저자 ID" cell lists those IDs in author order (`me` for the lab's own author, `*` after an ID for equal contribution; the author line itself is generated from these IDs by a formula in the private sheet), which is how two people with the same short name are told apart. Names then link to the first of homepage / Scholar / ORCID and show a card with the papers written together. If the number of IDs differs from the number of authors, that paper's names stay plain text.
- **News**: add a row to the `news` tab of the sheet: date, text, link (optional), visible.
- **Seminars**: add a row to the `seminars` tab: date, title, speaker, link to the material, visible.
  A Drive, Docs or YouTube link opens in a window on the page.
  Or drop the file into the seminars folder: a file named `2026-12-25 Title - Speaker.pdf` becomes one row (speaker optional, a leading `_` hides it). Both sources are merged.
  Each seminar with a text or a link gets its own page (`/seminars/?s=…`). Text goes in the sixth column of the `seminars` tab (Markdown).
  To add a text to a file in the folder, make a row whose link is that file's Drive link; the two are merged.
- **YouTube** in a gallery or seminar text: a line with only the video address becomes a player.
- **Visible** is a checkbox. A new row stays hidden until it is ticked. Rows are sorted by date, newest 6 shown.
- **Gallery**: one sub-folder of the gallery folder is one post.
  - Folder name: `2026-12-25 Title`. Newest date first. The gallery page shows 9 posts, then a More button (`data-limit` in `_includes/gallery.html`).
  - Put photos in it (shown in file-name order; the first one is the cover).
  - Optional title and text: a row in the `gallery` tab of the sheet: folder name (exactly as in Drive), title, text (Markdown), visible.
    Without a row the folder name is the title. Text files inside the folder are not read.
  - A folder whose name starts with `_`, or whose row has Visible unticked, is hidden. Photos directly in the gallery folder are ignored.

Hidden rows and folders are only left out of the pages. Anyone with the Drive link can still open them.

## Blog (needs a commit)

Writing in Obsidian: open this repository as a vault (settings are in `.obsidian/app.json`, not committed: standard Markdown links, attachments saved to `assets/blog/`, new notes in `_blog/`, templates in `_templates/`). Paste an image and it just works; a line holding only a YouTube URL becomes a video. Also handled on post pages: `![[image.png|width]]` (looked up in `assets/blog/`), `[[other post|label]]` (by file name or title), `> [!note]` callouts, `==highlight==`, `%%comments%%`, `$inline$` math. Not handled: note embeds (`![[note]]`), Mermaid, Dataview, `#tags` written inside the text.
Large photos: upload to Google Drive, share the file (or its folder) as "anyone with the link", and write `![caption](the share link)` or put the share link alone on a line. The post page turns it into the picture (`![caption|480](link)` sets the width). A share link alone on a line also works for a video in Drive (it becomes a player) and for a PDF or slides (the first page is shown and links to the file).
Small pictures can simply be pasted in Obsidian: they are saved to `assets/blog/` and committed with the post.

Seminar and gallery texts (from the sheet) are cleaned with DOMPurify and understand callouts, `==highlight==`, `%%comments%%` and `$math$` too.

One Markdown file in `_blog/` is one post. Name the file anything: the name becomes the address (`my note.md` → `/blog/my-note/`), so renaming a file changes its address. An old-style name like `2026-12-25-some-title.md` still works (date read from the name, address `/blog/some-title/`).
Start the file with properties between two `---` lines, then write the text. In Obsidian, insert the template `post` (`_templates/post.md`); it fills in today's date.

- `title`: the title. Left empty, the file name is used.
- `date`: the day it was written, like `2026-12-25`. Posts are listed newest first. Left out, the day of the last site build is used.
- `updated`: the day it was last edited, changed by hand. Shown next to the date when the two differ.
- `tags`: a list, shown under the title as `#tag`. There are no tag pages.
- `description`: one line for search engines and link previews.
- `published`: `false` keeps the post off the site. The file can still be read in this public repository.
- `lang: en` for a post in English (the default is `ko`). Not in the template; add it when needed.

Math: wrap LaTeX in `$$ … $$` (inline inside a sentence, or alone in a paragraph for a centred block). A single `$` does not work.
A post dated in the future is shown right away. Both `/blog/` and `/ko/blog/` list every post.
On github.com: open `_blog`, Add file → Create new file, write, Commit.

## Editing the site

- Show or hide a module (lion, research, publications, news, seminars, gallery, people, join): `_data/modules.yml`
- Text (en, ko): `_data/t.yml`
- Publications: `_data/publications.yml`, people: `_data/people.yml`
- Sheet id, gallery folder id, API key: `_config.yml`.
  The key only works for the Drive API from this site's address, so the gallery cannot be tested on localhost.
- Home modules: `_includes/home.html`, `_includes/drive.html`. Sub-pages: `_includes/publications.html`, `_includes/gallery.html`
- Script that reads the sheet and the folders: `_includes/drive-js.html`
- Styles: `assets/style.css`. Light and dark colours are the variables at the top.
- Seasonal lions: `assets/lions/lion-MM.svg` (preview with `?m=7`)
