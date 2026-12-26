// node _apps-script/blog-sync.test.js — Apps Script 서비스를 흉내 내어 blog-sync.gs 를 돌려 봄
const assert = require('assert'), fs = require('fs'), vm = require('vm');
const D = 'application/vnd.google-apps.folder';
let drive, props, sheet, copied, trashed;
const kids = id => drive.filter(f => f.parents[0] == id && !f.trashed);
const ctx = vm.createContext({
  Drive: {Files: {
    list: ({q}) => ({files: drive.filter(f => !f.trashed && [...q.matchAll(/'([^']+)' in parents/g)].some(m => m[1] == f.parents[0])
      && (!/mimeType != /.test(q) || f.mimeType != D))}),
    copy: (res, id) => { const f = {id: 'copy' + (++copied), name: res.name, parents: res.parents, mimeType: 'image/png'}; drive.push(f); return f; },
    update: (res, id) => { drive.find(f => f.id == id).trashed = true; trashed.push(id); }}},
  DriveApp: {getFileById: id => ({getBlob: () => ({getDataAsString: () => drive.find(f => f.id == id).text})})},
  PropertiesService: {getScriptProperties: () => ({getProperties: () => Object.assign({}, props), setProperty: (k, v) => { props[k] = v; }})},
  LockService: {getScriptLock: () => ({tryLock: () => true, releaseLock: () => {}})},
  SpreadsheetApp: {openById: () => ({getSheetByName: () => ({clearContents: () => { sheet = null; },
    getRange: () => ({setNumberFormat: () => ({setValues: v => { sheet = JSON.parse(JSON.stringify(v)); }})})})})},  // vm 안에서 만든 배열은 바깥 배열과 종류가 달라 그대로는 비교가 안 됨
  Utilities: {computeDigest: (a, s) => s, base64Encode: s => s, DigestAlgorithm: {}, Charset: {}, formatDate: d => d.toISOString().slice(0, 10)},
});
vm.runInContext(fs.readFileSync(__dirname + '/blog-sync.gs', 'utf8') + '\nthis.render = render; this.sync = sync;', ctx);
const f = (id, name, parent, extra) => Object.assign({id, name, parents: [parent], mimeType: 'text/plain', modifiedTime: 't1', createdTime: '2027-01-02T00:00:00Z'}, extra);

// render: 글 머리, 제목 줄, 사진 문법
let r = ctx.render('---\ntitle: "제목"\ndate: 2027-03-01\n---\n본문 ![[a b.png|120]] ![설명|80](a%20b.png) ![x](https://e.com/y.png) ![[없음.png]] `![[코드.png]]`', n => n == 'a b.png' ? 'U' : null);
assert.deepStrictEqual([r.title, r.date], ['제목', '2027-03-01']);
assert.strictEqual(r.body, '본문 ![|120](U) ![설명|80](U) ![x](https://e.com/y.png) ![[없음.png]] `![[코드.png]]`');
r = ctx.render('# 첫 줄 제목\r\n\r\n글', () => null);
assert.deepStrictEqual([r.title, r.body], ['첫 줄 제목', '글']);
assert.strictEqual(ctx.render('---\ndraft: true\n---\n![[a.png]]', () => { throw new Error('초안은 사진을 찾지 않아야 함'); }).draft, true);

// sync: 폴더 글 + 파일 글, 숨김, 사본 만들기·다시 쓰기·치우기
drive = [
  f('d1', '2027-01-05-폴더 글', 'SRC', {mimeType: D}), f('m1', 'post.md', 'd1', {text: '---\ntitle: 폴더 글\n---\n![[사진.png]] ![[뿌리.png]]'}),
  f('i1', '사진.png'.normalize('NFD'), 'd1'), f('i0', '뿌리.png', 'HOME'), f('s', 'symba-homepage', 'HOME'),
  f('m2', '파일 글.md', 'SRC', {text: '본문만'}), f('m3', '_숨김.md', 'SRC', {text: '![[뿌리.png]]'}),
  f('d2', '_쓰는 중', 'SRC', {mimeType: D}), f('m4', 'post.md', 'd2', {text: '숨김'}),
  f('old', 'i9 t0', 'PUB'),
];
props = {home: 'HOME', src: 'SRC', pub: 'PUB', sig: ''}; copied = 0; trashed = [];
ctx.sync();
assert.deepStrictEqual(sheet[0], ['slug', 'date', 'title', 'body']);
assert.deepStrictEqual(sheet.slice(1), [
  ['2027-01-05-폴더 글', '2027-01-05', '폴더 글', '![](https://drive.google.com/thumbnail?id=copy1&sz=w2000) ![](https://drive.google.com/thumbnail?id=copy2&sz=w2000)'],
  ['파일 글', '2027-01-02', '파일 글', '본문만']]);
assert.deepStrictEqual([copied, trashed], [2, ['old']]);  // 숨긴 글의 사진은 복사하지 않고, 안 쓰는 옛 사본은 치움
sheet = 'same'; ctx.sync();
assert.strictEqual(sheet, 'same', '바뀐 것이 없으면 시트를 다시 쓰지 않아야 함');
drive.find(x => x.id == 's').modifiedTime = 't2'; ctx.sync();
assert.strictEqual(sheet, 'same', '시트 파일이 바뀐 것은 무시해야 함 (끝없이 도는 것 방지)');
drive.find(x => x.id == 'i1').modifiedTime = 't2'; ctx.sync();
assert.deepStrictEqual([copied, trashed], [3, ['old', 'copy1']]);  // 원본 사진을 고치면 새 사본, 옛 사본은 치움
drive.find(x => x.id == 'd1').name = '_2027-01-05-폴더 글'; ctx.sync();
assert.deepStrictEqual([sheet.length, trashed.length], [2, 4]);  // 글을 숨기면 줄이 빠지고 사본 둘도 치움
console.log('ok');
