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

## Blog (no commit needed)

Posts are Markdown files in the `blog` folder that sits next to the sheet in Drive. That folder is private; write there with Obsidian or any other editor.
A Google Apps Script (`_apps-script/blog-sync.gs`, installed once under the owner's Google account, runs every 5 minutes) copies the posts into the `blog` tab of the sheet, and the site reads that tab.
Never edit the `blog` tab by hand: it is rewritten whenever a post changes.

- One post is a `.md` file directly in `blog`, or a sub-folder holding one `.md` and its images.
- Name the file or folder `2026-12-25-some-title`. The address becomes `/blog/?p=2026-12-25-some-title`.
  Date: `date:` in the front matter, else the date in the name, else the day the file was created.
  Title: `title:` in the front matter, else a first line `# Title`, else the name.
- Hidden: a name starting with `_`, or `draft: true` in the front matter.
- Images: paste them in the editor. The script looks for the file in the post's folder, then in `blog`, then in the folder above, copies it into `blog-public` (shared by link) and points the post at that copy. Hiding or deleting a post removes its copies.
- Also understood: a line holding only a YouTube URL (video), `[[other post|label]]`, `![[image.png|width]]`, `![alt|width](image.png)`, `> [!note]` callouts, `==highlight==`, `%%comments%%`, `$inline$` and `$$block$$` math. Not understood: note embeds (`![[note]]`), links to a heading, block references, plugin syntax.
  Seminar and gallery texts go through the same code, so the same syntax works there (except links to posts).
- Text is cleaned with DOMPurify before it is shown, so raw HTML with scripts or event handlers is dropped.
- Both `/blog/` and `/ko/blog/` list every post.
- Installing the script: see the top of `_apps-script/blog-sync.gs`. Its test: `node _apps-script/blog-sync.test.js`.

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
