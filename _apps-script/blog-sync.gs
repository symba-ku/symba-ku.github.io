// symba 블로그 동기화 (Google Apps Script)
// Drive 의 blog 폴더에 쓴 글(.md)을 공개 시트의 blog 탭으로 옮겨 적고, 글에 쓰인 사진은 공개 폴더(blog-public)에 사본을 만든다.
// 사이트는 blog 탭만 읽는다 (_includes/drive-js.html). blog 탭은 매번 통째로 다시 쓰므로 손으로 고치지 않는다.
//
// 설치 (한 번): script.google.com → 새 프로젝트 → 이 파일 내용을 붙여 넣기
//   → 왼쪽 "서비스 +" 에서 Drive API (v3) 추가 → 함수 setup 을 골라 실행하고 권한 승인
// 글 규칙: blog 폴더 바로 아래의 .md 파일 하나, 또는 하위 폴더 하나(.md 와 사진)가 글 하나.
//   이름이 _ 로 시작하거나 글 머리에 draft: true 가 있으면 내보내지 않는다.
//   날짜는 글 머리의 date:, 없으면 이름 앞의 2026-12-25, 그것도 없으면 파일을 만든 날.
//   제목은 글 머리의 title:, 없으면 첫 줄의 "# 제목", 그것도 없으면 이름.
const SHEET_ID = '1HV8oUBjwAgKT9Pvc-DYEjkEOfRQlKwYnQxKKTOdOu8s';
const FOLDER = 'application/vnd.google-apps.folder';
const IMG = /\.(png|jpe?g|gif|webp|svg|avif|heic)$/i;
const nfc = s => String(s).normalize('NFC').trim();  // 맥에서 올린 한글 파일 이름은 자모가 풀려 있음

function setup() {
  const home = DriveApp.getFileById(SHEET_ID).getParents().next();  // 시트가 들어 있는 폴더
  const dir = name => { const it = home.getFoldersByName(name); return it.hasNext() ? it.next() : home.createFolder(name); };
  const pub = dir('blog-public');
  pub.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  PropertiesService.getScriptProperties().setProperties({home: home.getId(), src: dir('blog').getId(), pub: pub.getId(), sig: ''});
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sync').timeBased().everyMinutes(5).create();
  sync();
}

function list(q) {
  const out = [];
  let pageToken;
  do {
    const r = Drive.Files.list({q: q + ' and trashed = false', pageSize: 1000, pageToken: pageToken,
      fields: 'nextPageToken, files(id, name, mimeType, parents, modifiedTime, createdTime)'});
    if (!r.files) throw new Error('Drive API v3 서비스가 필요합니다');  // 빈 목록으로 잘못 읽어 글을 다 지우지 않게
    out.push(...r.files);
    pageToken = r.nextPageToken;
  } while (pageToken);
  return out;
}

// 글 하나를 {title, date, draft, body} 로. image(이름) 은 공개 주소를 주거나, 못 찾으면 null
function render(text, image) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const fm = {}, m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (m) {
    text = text.slice(m[0].length);
    m[1].split('\n').forEach(l => { const k = /^([\w-]+):\s*(.*)$/.exec(l); if (k) fm[k[1]] = k[2].trim().replace(/^(["'])(.*)\1$/, '$2'); });
  }
  if (/^(true|yes)$/i.test(fm.draft || '')) return {draft: true};  // 사진 사본을 만들기 전에 돌아감
  const h = !fm.title && /^\s*#[ \t]+(.+)\n?/.exec(text);
  if (h) text = text.slice(h[0].length);  // 제목으로 쓴 첫 줄은 본문에서 뺌
  const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  // shortcut: 코드 안에 적은 사진 문법도 실제 파일 이름과 같으면 바뀜. 그런 글이 생기면 코드 구간을 건너뛰게 고침
  const body = text
    .replace(/!\[\[([^\]|]+?)(?:\|(\d+))?\]\]/g, (all, name, w) => { const u = IMG.test(name) && image(name); return u ? '![' + (w ? '|' + w : '') + '](' + u + ')' : all; })
    .replace(/!\[([^\]]*)\]\((?!https?:)<?([^)>]+?)>?\)/g, (all, alt, name) => { const u = IMG.test(name) && image(dec(name)); return u ? '![' + alt + '](' + u + ')' : all; });
  return {title: fm.title || (h ? h[1].trim() : ''), date: (/^\d{4}-\d{2}-\d{2}/.exec(fm.date || '') || [''])[0], body: body.trim()};
}

function sync() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const P = PropertiesService.getScriptProperties(), p = P.getProperties();
    const keep = f => /\.md$/i.test(f.name) || IMG.test(f.name);
    const top = list("'" + p.src + "' in parents").filter(f => !/^[_.]/.test(f.name));
    const dirs = top.filter(f => f.mimeType == FOLDER);
    // 홈페이지 폴더 바로 아래는 사진만 봄: 시트 파일까지 보면 이 스크립트가 시트를 쓸 때마다 "바뀜"이 되어 끝없이 돈다
    const files = list("'" + p.home + "' in parents and mimeType != '" + FOLDER + "'").filter(f => IMG.test(f.name))
      .concat(top.filter(f => f.mimeType != FOLDER && keep(f)));
    for (let i = 0; i < dirs.length; i += 40)
      files.push(...list('(' + dirs.slice(i, i + 40).map(d => "'" + d.id + "' in parents").join(' or ') + ") and mimeType != '" + FOLDER + "'").filter(keep));

    // 지난번과 같으면 아무것도 하지 않음. shortcut: 하나라도 바뀌면 모든 글을 다시 읽음, 글이 수백 편이 되면 바뀐 글만 읽게 고침
    const state = JSON.stringify([dirs.map(d => [d.id, d.name]).sort(), files.map(f => [f.id, f.name, f.modifiedTime, f.parents]).sort()]);
    const sig = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, state, Utilities.Charset.UTF_8));
    if (sig == p.sig) return;

    const copies = {}, used = {};
    list("'" + p.pub + "' in parents").forEach(c => copies[c.name] = c.id);
    const inDir = id => files.filter(f => f.parents && f.parents[0] == id);
    // 사진은 같은 글 폴더 → blog 폴더 → 홈페이지 폴더 순으로 찾음. 사본 이름은 "원본 ID + 고친 시각"이라 원본을 고치면 새로 만듦
    const image = (name, mine) => {
      const base = nfc(name.split('/').pop());
      const hit = [mine, inDir(p.src), inDir(p.home)].map(a => a.filter(f => nfc(f.name) == base).sort((a, b) => a.modifiedTime < b.modifiedTime ? 1 : -1)[0]).filter(Boolean)[0];
      if (!hit) return null;
      const key = hit.id + ' ' + hit.modifiedTime;
      const id = copies[key] || (copies[key] = Drive.Files.copy({name: key, parents: [p.pub]}, hit.id).id);
      used[id] = true;
      return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w2000';
    };
    const isPost = f => /\.md$/i.test(f.name) && !/^_| \(\d+\)\.md$|conflict/i.test(f.name);
    const posts = dirs.map(d => { const mine = inDir(d.id), mds = mine.filter(isPost).sort((a, b) => a.name < b.name ? -1 : 1);
        return {name: d.name, mine: mine, md: mds.filter(f => f.name == 'post.md')[0] || mds[0]}; })
      .concat(inDir(p.src).filter(isPost).map(f => ({name: f.name.replace(/\.md$/i, ''), mine: [], md: f})));
    const rows = posts.filter(x => x.md).map(x => {
      const r = render(DriveApp.getFileById(x.md.id).getBlob().getDataAsString('UTF-8'), name => image(name, x.mine));
      if (r.draft) return null;
      const name = nfc(x.name), day = /^\d{4}-\d{2}-\d{2}/.exec(name);
      // shortcut: 시트 한 칸은 5만 자까지라 49,000자에서 자름. 그렇게 긴 글이 생기면 칸을 나눠 적게 고침
      return [name, r.date || (day ? day[0] : Utilities.formatDate(new Date(x.md.createdTime), 'Asia/Seoul', 'yyyy-MM-dd')),
        r.title || name.replace(/^\d{4}-\d{2}-\d{2}[-_\s]*/, '') || name, r.body.slice(0, 49000)];
    }).filter(Boolean).sort((a, b) => a[1] < b[1] ? 1 : -1);

    const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('blog');
    if (!sh) throw new Error('시트에 blog 탭이 없습니다');
    const out = [['slug', 'date', 'title', 'body']].concat(rows);
    sh.clearContents();
    sh.getRange(1, 1, out.length, 4).setNumberFormat('@').setValues(out);  // 글자 서식: 날짜나 = 로 시작하는 글이 바뀌지 않게
    // 어느 글에도 안 쓰이는 사본(숨긴 글, 지운 사진, 옛 판)은 휴지통으로. 시트를 먼저 쓴 뒤에 지움
    Object.keys(copies).forEach(k => { if (!used[copies[k]]) Drive.Files.update({trashed: true}, copies[k]); });
    P.setProperty('sig', sig);
  } finally {
    lock.releaseLock();
  }
}
