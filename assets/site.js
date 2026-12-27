/* symba 사이트 스크립트 (한 파일).
   _layouts/default.html 이 <head> 에서 불러오고, 그 바로 앞에서 SITE = {sheet, key, root, co} 를 넣어 둠.
   화면에 그리기 전에 끝나야 하는 일은 그 자리에서 바로 부름: symba.nav() · symba.lion() · symba.post()
   나머지(소식, 논문, 갤러리 사진 …)는 문서를 다 읽은 뒤, 해당 칸이 있는 페이지에서만 돎. */
window.symba = (function () {
  // ── 공통 ──────────────────────────────────────────────────────────────
  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  // 공개 시트의 탭 하나를 표({cols, rows})로 읽음
  function sheet(name) {
    return fetch('https://docs.google.com/spreadsheets/d/' + SITE.sheet + '/gviz/tq?tqx=out:json&headers=1&sheet=' + name)
      .then((r) => r.text())
      .then((s) => JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)).table);
  }
  // 유튜브 주소(watch, youtu.be, shorts, live, embed)에서 영상 ID 를 꺼냄. 아니면 null
  function ytId(u) {
    const m = /(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u);
    return m && m[1];
  }
  const ytSrc = (id) => 'https://www.youtube-nocookie.com/embed/' + id;
  // 16:9 영상 칸
  function player(src, title) {
    const d = el('div', '', 'yt');
    const f = el('iframe');
    f.src = src;
    f.title = title;
    f.loading = 'lazy';
    f.allow = 'fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    d.append(f);
    return d;
  }
  // Drive 파일의 미리보기 그림 ("링크가 있는 모든 사용자" 공개여야 보임)
  const thumb = (id, w) => 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w;
  const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';
  const https = (u) => /^https:\/\//.test(u); // 시트에서 온 링크는 https 주소만 씀

  // ── 상단 메뉴 ─────────────────────────────────────────────────────────
  function nav() {
    const n = document.querySelector('nav');
    const l = n.querySelector('.links');
    // 좁은 화면: 내리면 메뉴 줄을 접고 올리면 바로 펼침 (모양은 style.css 의 nav.min)
    let y = 0;
    addEventListener(
      'scroll',
      () => {
        const s = scrollY;
        if (Math.abs(s - y) < 6) return;
        n.classList.toggle('min', s > y && s > 80);
        y = s;
      },
      { passive: true },
    );
    // 메뉴 줄을 옆으로 밀어 둔 자리를 기억해, 다른 페이지로 가도 그 자리에서 시작함 (탭을 닫으면 잊음). 화면에 그리기 전에 맞추므로 튀지 않음
    // 저장 공간을 막아 둔 브라우저에서는 기억만 건너뜀
    try {
      l.scrollLeft = +sessionStorage.getItem('nav') || 0;
    } catch (e) {}
    // 메뉴 줄이 넘칠 때, 더 있는 쪽 끝만 흐리게 (--l, --r 을 style.css 가 씀)
    function fade() {
      try {
        sessionStorage.setItem('nav', l.scrollLeft);
      } catch (e) {}
      l.style.setProperty('--l', l.scrollLeft > 2 ? '72px' : '0px');
      l.style.setProperty('--r', l.scrollLeft + l.clientWidth < l.scrollWidth - 2 ? '72px' : '0px');
    }
    l.addEventListener('scroll', fade, { passive: true });
    addEventListener('resize', fade);
    fade();
    addEventListener('load', () => {
      fade();
      // 글꼴이 늦게 와 어긋난 #자리 를 다시 맞춤
      const e = document.getElementById(location.hash.slice(1));
      if (e && scrollY > 0) e.scrollIntoView();
      // 부드러운 스크롤은 다 불러온 뒤에 켬. 처음부터 켜면 다른 페이지에서 #research 로 올 때 불러오는 도중에 끊겨 맨 위에 멈춤
      document.documentElement.style.scrollBehavior = 'smooth';
    });
  }

  // ── 홈: 계절 사자 · 첫 문구의 낱말 바꾸기 ─────────────────────────────
  // 달마다 계절 사자(달력 그림)로 바뀜. 주소 끝에 ?m=7 을 붙이면 그 달 그림을 미리 봄
  function lion() {
    let m = +new URLSearchParams(location.search).get('m');
    if (!(m >= 1 && m <= 12)) m = new Date().getMonth() + 1;
    const i = document.getElementById('lion');
    i.className = 'season';
    i.src = SITE.root + 'assets/lions/lion-' + ('0' + m).slice(-2) + '.svg';
  }
  // 첫 문구의 낱말(.rot)을 data-words 순서로 바꿈. 움직임 줄이기 설정이면 첫 낱말 그대로
  function rotate() {
    const s = document.querySelector('.rot');
    if (!s || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const words = s.dataset.words.split(',');
    let i = 0;
    setInterval(() => {
      s.classList.add('out');
      setTimeout(() => {
        s.textContent = words[(i = (i + 1) % words.length)];
        s.classList.remove('out');
      }, 350);
    }, 2600);
  }

  // ── 소식 (시트 news 탭: 날짜, 내용, 링크, 보이기) ─────────────────────
  // '보이기' 체크가 꺼진 칸인지. 체크박스가 없는 빈 칸은 켜진 것으로 봄
  function off(c) {
    const v = c && c.v;
    return v === false || String(v).toUpperCase() == 'FALSE';
  }
  // 날짜 칸을 2026-12-25 로. 시트에서 날짜 서식이면 값이 Date(2026,11,25)(달은 0부터)로, 글자면 쓴 그대로 옴
  function day(c) {
    if (!c) return '';
    const m = /^Date\((\d+),(\d+),(\d+)/.exec(c.v);
    return m ? m[1] + '-' + ('0' + (+m[2] + 1)).slice(-2) + '-' + ('0' + m[3]).slice(-2) : String(c.f || c.v || '');
  }
  function news() {
    const dv = document.getElementById('dv'); // 미리보기 창 (index.html)
    const frame = dv && dv.querySelector('iframe');
    if (dv)
      dv.addEventListener('close', () => {
        frame.src = 'about:blank';
        dv.className = '';
      });
    // Drive·Docs 링크와 유튜브 링크는 새 창 대신 이 페이지 안의 창에서 엶
    function link(a, url) {
      if (!https(url)) return;
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      const v = ytId(url);
      const src = v
        ? ytSrc(v) + '?autoplay=1'
        : /^https:\/\/(drive|docs)\.google\.com\/.*\/d\/[\w-]+/.test(url) && url.replace(/(\/d\/[\w-]+).*$/, '$1/preview');
      if (src && dv)
        a.onclick = (e) => {
          e.preventDefault();
          frame.src = src;
          dv.className = v ? 'yt' : '';
          dv.showModal();
        };
    }
    document.querySelectorAll('[data-sheet]').forEach((ul) => {
      const hide = () => (ul.closest('section').hidden = true); // 못 읽거나 보여 줄 줄이 없으면 칸을 숨김
      (SITE.sheet ? sheet(ul.dataset.sheet) : Promise.reject())
        .then((table) => {
          // 내용이 빈 줄과 '보이기'가 꺼진 줄은 빼고, 날짜가 최신인 줄이 위로. 같은 날짜면 시트에서 아래에 있는 줄이 먼저
          const rows = table.rows
            .reverse()
            .filter((r) => r.c[1] && r.c[1].v && !off(r.c[3]))
            .map((r) => {
              const c = r.c.map((x) => (x ? String(x.f || x.v || '') : ''));
              return { d: day(r.c[0]), t: c[1], u: c[2] };
            })
            .sort((p, q) => (p.d < q.d ? 1 : p.d > q.d ? -1 : 0))
            .slice(0, +ul.dataset.limit || 6);
          if (!rows.length) return hide();
          rows.forEach((i) => {
            const li = el('li');
            const d = el('div');
            const a = el(https(i.u) ? 'a' : 'span', i.t); // 링크가 없는 줄은 글자만 (올려도 밑줄이 생기지 않게)
            link(a, i.u);
            d.append(a);
            li.append(el('span', i.d, 'venue'), d);
            ul.append(li);
          });
        })
        .catch(hide);
    });
  }

  // ── 갤러리 글의 source: 사진 격자(#gal) · 갤러리 카드(.gc) ────
  // 갤러리: 글의 source 에 적은 Drive 폴더 안의 사진을 이름 순서로 읽음. 첫 사진이 표지
  // 폴더 링크는 두 꼴: 브라우저의 …/folders/ID, 컴퓨터용 Drive 의 '링크 복사'가 주는 …/open?id=ID
  function folderId(s) {
    const m = /(?:\/folders\/|[?&]id=)([\w-]+)/.exec(s || '');
    return m && m[1];
  }
  // 지난번에 받은 목록이 있으면 먼저 그리고, 새로 받은 것이 다르면 다시 그림. 못 받으면 지난번 것 그대로
  // shortcut: 폴더 하나에 사진 100장까지만 읽음. 더 넣게 되면 nextPageToken 으로 이어 받기
  function photos(id, draw) {
    const k = 'pics:' + id;
    let old = '';
    try {
      old = localStorage.getItem(k) || '';
      if (old) draw(JSON.parse(old));
    } catch (e) {
      old = '';
    }
    if (!SITE.key) return;
    const q = encodeURIComponent("'" + id + "' in parents and trashed=false");
    fetch(DRIVE_API + '?pageSize=100&fields=files(id,mimeType,imageMediaMetadata(width,height,rotation))&orderBy=name&key=' + SITE.key + '&q=' + q)
      .then((r) => r.json())
      .then((j) => {
        if (!j.files) throw 0; // 오류 응답(키 거부 등)을 '사진 없음'으로 읽어 지난번 것을 지우지 않게
        const v = j.files
          .filter((f) => f.mimeType.indexOf('image/') == 0)
          .map((f) => {
            const s = f.imageMediaMetadata || {};
            // 세로로 찍은 사진(rotation 이 홀수)은 Drive 가 돌리기 전의 가로·세로를 알려 주므로 맞바꿈
            return s.rotation % 2 ? { id: f.id, w: s.height, h: s.width } : { id: f.id, w: s.width, h: s.height };
          });
        const s = JSON.stringify(v);
        if (s != old) draw(v);
        try {
          localStorage.setItem(k, s);
        } catch (e) {}
      })
      .catch(() => {});
  }
  // 사진 크기를 알면 넣어 둠 (게시물에서는 원래 비율대로 자리를 잡음)
  function pic(f) {
    const i = el('img');
    i.loading = 'lazy';
    i.alt = '';
    if (f.w) {
      i.width = f.w;
      i.height = f.h;
    }
    i.onerror = () => (i.style.visibility = 'hidden'); // 못 받으면 깨진 그림 표시 대신 빈 자리
    i.src = thumb(f.id, 800);
    return i;
  }
  function gallery() {
    // 카드(목록·홈): 표지와 사진 장수를 채움. 사진이 없거나 못 읽으면 자리 칸 그대로
    function cover(a) {
      const id = folderId(a.dataset.src);
      const small = a.lastElementChild;
      const date = small.textContent;
      if (!id) return;
      photos(id, (imgs) => {
        if (!imgs.length) return;
        const f = imgs[0];
        const i = pic(f);
        if (f.h > f.w * 1.2) i.className = 'tall'; // 세로로 긴 표지는 자르지 않고 통째로
        a.firstElementChild.replaceWith(i);
        small.textContent = date + (imgs.length > 1 ? ' · ' + imgs.length : '');
      });
    }
    document.querySelectorAll('.gc:not([hidden])').forEach(cover);
    // 갤러리 페이지: 9개씩 보이고, 나머지는 '더 보기'로 이어서 보임
    const more = document.getElementById('more');
    if (more)
      more.onclick = () => {
        [].slice.call(document.querySelectorAll('.gc[hidden]'), 0, 9).forEach((a) => {
          a.hidden = false;
          cover(a);
        });
        if (!document.querySelector('.gc[hidden]')) more.remove();
      };
    // 글 화면: 사진 격자. 누르면 PhotoSwipe 로 크게 봄 (밀어서 넘기기·확대·키보드·닫기). 큰 사진이 오기 전에는 격자의 작은 사진을 보여 줌
    const grid = document.getElementById('gal');
    const id = grid && folderId(grid.dataset.src);
    if (!id) return;
    let pics = [];
    const zoom = (n) =>
      new PhotoSwipe({
        index: n,
        bgOpacity: 0.85,
        padding: { top: 56, bottom: 32, left: 16, right: 16 },
        dataSource: pics.map((f) => ({ src: thumb(f.id, 2000), msrc: thumb(f.id, 800), width: f.w || 1600, height: f.h || 1200, alt: '' })),
      }).init();
    // 벽돌 쌓기: 칸 수(style.css 의 --cols)만큼 칸을 만들고, 사진을 차례로 그때 가장 짧은 칸에 넣음. 창 폭이 바뀌어 칸 수가 달라지면 다시 쌓음
    let links = [];
    let n = 0;
    const count = () => +getComputedStyle(grid).getPropertyValue('--cols') || 2;
    function lay() {
      n = count();
      const cols = Array.from({ length: n }, () => el('div'));
      const h = cols.map(() => 0);
      links.forEach((a, i) => {
        const k = h.indexOf(Math.min(...h));
        cols[k].append(a);
        h[k] += (pics[i].h || 3) / (pics[i].w || 4); // 크기를 모르는 사진은 4:3 으로 침
      });
      grid.replaceChildren(...cols);
    }
    addEventListener('resize', () => count() != n && lay());
    photos(id, (imgs) => {
      pics = imgs;
      links = imgs.map((f, n) => {
        const a = el('a');
        a.href = thumb(f.id, 2000);
        a.setAttribute('aria-label', grid.dataset.title + ' ' + (n + 1) + ' / ' + imgs.length);
        a.onclick = (e) => {
          if (!window.PhotoSwipe || e.metaKey || e.ctrlKey) return; // 도구를 못 받았거나 새 탭으로 열 때는 큰 사진 주소로 그냥 감
          e.preventDefault();
          zoom(n);
        };
        a.append(pic(f));
        return a;
      });
      lay();
    });
  }

  // ── 논문 목록 · 공저자 카드 ───────────────────────────────────────────
  // 논문 목록을 시트의 publications 탭에서 읽어 다시 그림. 그 탭은 비공개 시트 '실적 대장'에서 공개할 칸과 게재 표시한 줄만 비춘 것.
  // Liquid 로 그려 둔 목록(_data/publications.yml)은 시트를 못 읽을 때 보이는 예비본이고, 시트와 같으면 건드리지 않음
  function pubs() {
    const boxes = document.querySelectorAll('[data-pubs]');
    if (!boxes.length) return;
    // 공저자: 시트 coauthors 탭(ID, 약칭, Full name, 한글 이름, 소속, 홈페이지, Google Scholar, ORCID, 보이기)과 논문의 '저자 ID' 칸을 순서대로 짝지음.
    // 약칭이 같은 사람(Kim, K.)이 있어 이름이 아니라 ID 로 찾음. 사람 수와 ID 수가 다르면 그 논문은 글자만 보임
    const people = {};
    let papers = [];
    function authors(s, p) {
      const re = /[A-Z][A-Za-z'’-]+, (?:[A-Z]\.(?: (?=[A-Z]\.))?)+/g;
      const ms = [];
      let m;
      let at = 0;
      while ((m = re.exec(p.a))) ms.push(m);
      const ok = ms.length == p.ids.length;
      ms.forEach((m, i) => {
        s.append(p.a.slice(at, m.index));
        at = m.index + m[0].length;
        const c = ok && people[p.ids[i]];
        let e;
        if (m[0] == 'Ryu, J.') e = el('b', m[0]);
        else if (c) {
          e = el('span', m[0], 'co');
          e.tabIndex = 0;
          e.setAttribute('role', 'button');
          e.dataset.co = p.ids[i];
          e.setAttribute('aria-describedby', 'cocard');
        }
        s.append(e || m[0]);
      });
      s.append(p.a.slice(at));
    }
    // 이름에 올리거나 키보드로 옮기면 뜨는 카드 하나를 돌려 씀. 이름을 누르면 다른 곳으로 가지 않고 카드가 고정되어 그 안의 링크를 누를 수 있음. 다시 누르거나 바깥을 누르면 닫힘
    const card = el('div', '', 'cocard');
    let cur;
    let pin = false;
    card.id = 'cocard';
    card.setAttribute('role', 'tooltip');
    card.hidden = true;
    document.body.append(card);
    function show(e) {
      const id = e.dataset.co;
      const c = people[id];
      const ps = papers.filter((p) => p.ids.indexOf(id) >= 0);
      const ul = el('ul');
      card.replaceChildren(el('b', c.n + (c.k ? ' ' + c.k : '')));
      if (c.af) card.append(el('span', c.af, 'af'));
      card.append(el('span', SITE.co.n.replace('N', ps.length), 'cap'), ul);
      ps.slice(0, 5).forEach((p) => {
        const li = el('li', p.t);
        li.prepend(el('i', p.v));
        ul.append(li);
      });
      if (ps.length > 5) ul.append(el('li', SITE.co.more.replace('N', ps.length - 5)));
      if (c.u) {
        const a = el('a', c.ul + ' ↗');
        a.href = c.u;
        a.target = '_blank';
        a.rel = 'noopener';
        card.append(a);
      }
      card.hidden = false;
      cur = e;
      const r = e.getBoundingClientRect();
      const h = card.offsetHeight;
      const w = card.offsetWidth;
      card.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
      // 아래에 자리가 없으면 위로, 위에도 없으면 화면 안에 들어오는 데까지 올림 (화면보다 긴 카드는 style.css 의 max-height 안에서 스크롤)
      const below = r.bottom + 8;
      card.style.top = Math.max(8, below + h <= innerHeight ? below : r.top - 8 - h > 0 ? r.top - 8 - h : innerHeight - h - 8) + 'px';
    }
    function hide() {
      card.hidden = true;
      cur = null;
      pin = false;
      card.classList.remove('tap');
    }
    const co = (e) => e.target.closest && e.target.closest('.co');
    document.addEventListener('click', (e) => {
      const c = co(e);
      if (c) {
        if (pin && c == cur) hide();
        else {
          show(c);
          pin = true;
          card.classList.add('tap');
        }
      } else if (!card.contains(e.target)) hide();
    });
    document.addEventListener('mouseover', (e) => {
      const c = co(e);
      if (c && !pin) show(c);
    });
    document.addEventListener('mouseout', (e) => {
      if (co(e) && !pin) hide();
    });
    document.addEventListener('focusin', (e) => {
      const c = co(e);
      if (c && !pin) show(c);
    });
    document.addEventListener('focusout', (e) => {
      if (co(e) && !pin) hide();
    });
    document.addEventListener('keydown', (e) => {
      const c = co(e);
      if (e.key == 'Escape') {
        // 카드 안에 있던 포커스는 이름으로 돌려놓고 닫음
        if (cur && card.contains(document.activeElement)) cur.focus();
        hide();
      } else if (c && (e.key == 'Enter' || e.key == ' ')) {
        e.preventDefault();
        c.click();
        const a = pin && card.querySelector('a'); // 키보드로 고정하면 카드 안의 링크로 옮겨 감
        if (a) a.focus();
      }
    });
    addEventListener('scroll', hide, { passive: true });

    // 논문 한 줄. full 이면 저자까지
    function row(p, full) {
      const li = el('li');
      const d = el('div');
      const a = el('a', p.t);
      if (https(p.u)) a.href = p.u;
      d.append(a);
      if (p.n) d.append(' · ', p.aw ? el('b', p.n) : el('span', p.n, 'kind'));
      if (full) {
        const s = el('small');
        authors(s, p);
        d.append(s);
      }
      li.append(el('span', p.v, 'venue'), d);
      return li;
    }
    // 두 목록이 같은지 볼 때 쓰는 지문: 글자, 링크, 공저자 이름 수
    const sig = (n) =>
      n.textContent.replace(/\s+/g, '') +
      [].map.call(n.querySelectorAll('a'), (a) => a.getAttribute('href')).join() +
      n.querySelectorAll('.co').length;
    const cell = (r, i) => (r.c[i] && r.c[i].v != null ? String(r.c[i].v).trim() : ''); // 시트 한 칸의 글자
    // 공저자 탭을 못 읽어도 논문 목록은 그대로 그림 (이름이 글자로만 보임)
    Promise.all([sheet('publications'), sheet('coauthors').catch(() => ({ cols: [], rows: [] }))])
      .then(([pubTab, coTab]) => {
        // 없는 탭을 부르면 구글이 첫 탭을 돌려주므로 머리글이 ID 인지 확인
        if ((coTab.cols[0] || {}).label == 'ID')
          coTab.rows.forEach((r) => {
            const g = (i) => cell(r, i);
            const u = [
              [g(5), 'Homepage'],
              [g(6), 'Google Scholar'],
              [g(7), 'ORCID'],
            ].filter((l) => https(l[0]))[0];
            if (g(0) && g(8).toUpperCase() == 'TRUE') people[g(0)] = { n: g(2) || g(1), k: g(3), af: g(4), u: u && u[0], ul: u && u[1] };
          });
        // 칸 순서: 연도, 종류, 세부 구분, 제목, 저자, 학회 약칭, 학회 정식 명칭, 수상, 링크, 랩 홈페이지, 개인 홈페이지, 저자 ID
        papers = pubTab.rows
          .map((r) => {
            const g = (i) => cell(r, i);
            const sub = g(2);
            return {
              ids: g(11)
                .split(',')
                .map((i) => i.trim().replace(/\*$/, '')), // 공동 제1저자 표시 * 는 뗌
              aw: !!g(7),
              y: g(0),
              poster: g(1) == '포스터·초록',
              n: g(7) || (sub == 'Full paper' || sub == 'Findings' ? '' : sub),
              t: g(3),
              a: g(4),
              v: g(5),
              u: g(8),
              lab: g(9).toUpperCase() == 'TRUE',
            };
          })
          .filter((p) => p.lab && p.t && /^\d{4}$/.test(p.y));
        if (!papers.length) return;
        boxes.forEach((box) => {
          const f = el('div');
          const limit = +box.dataset.pubs;
          // 홈: 포스터를 뺀 최신 몇 편. 논문 페이지: 연도별 전부
          if (limit)
            papers
              .filter((p) => !p.poster)
              .slice(0, limit)
              .forEach((p) => f.append(row(p)));
          else {
            [...new Set(papers.map((p) => p.y))]
              .sort()
              .reverse()
              .forEach((y) => {
                const d = el('div', '', 'yr');
                const ul = el('ul', '', 'pubs');
                d.append(el('h2', y), ul);
                papers.forEach((p) => {
                  if (p.y == y) ul.append(row(p, true));
                });
                f.append(d);
              });
          }
          if (sig(f) == sig(box)) return;
          box.replaceChildren(...f.childNodes);
        });
      })
      .catch(() => {});
  }
  // ── 글 본문: Obsidian 문법 ────────────────────────────────────────────
  // kramdown 이 모르는 것을 여기서 바꿈: ![[사진.png|폭]], [[다른 글|표시]], > [!note] 콜아웃, ==강조==, %%메모%%, ![설명|폭](…), Drive 공유 링크, 유튜브 주소, $$수식$$
  // posts = {노트 이름 또는 제목: 주소}, files = {그림 파일 이름: 주소} (_layouts/post.html 이 넣어 줌)
  const post = (posts, files) => {
    document.querySelectorAll('.md').forEach((md) => obsidian(md, posts, files));
    thumbs(files);
  };
  // 목록 카드의 그림(글의 thumbnail 속성): 유튜브 주소는 영상 그림, Drive 파일 주소는 첫 쪽 그림, 그 밖에는 그림 주소나 저장소의 그림 파일 이름.
  // 못 읽는 주소면 자리를 없앰
  function thumbs(files) {
    document.querySelectorAll('.fthumb').forEach((a) => {
      const s = a.dataset.src.replace(/^!?\[\[|\]\]$/g, '').trim();
      const v = ytId(s);
      const d = /^https:\/\/(?:drive|docs)\.google\.com\/.*(?:\/d\/|[?&]id=)([\w-]+)/.exec(s);
      const i = el('img');
      i.alt = '';
      i.onerror = () => a.remove();
      // 세로로 긴 그림(문서 첫 쪽)은 제목이 보이게 위쪽을 보여 줌
      i.onload = () => i.naturalHeight > i.naturalWidth && (i.style.objectPosition = 'top');
      i.src = v
        ? 'https://i.ytimg.com/vi/' + v + '/hqdefault.jpg'
        : d
          ? thumb(d[1], 800)
          : /^https?:/.test(s)
            ? s
            : files[s.replace(/^.*\//, '')] || SITE.root + s.replace(/^\/+/, '');
      a.append(i);
    });
  }
  function obsidian(md, posts, files) {
    // 코드 밖의 글자 조각들
    const textNodes = () => {
      const walker = document.createTreeWalker(md, NodeFilter.SHOW_TEXT);
      const out = [];
      let n;
      while ((n = walker.nextNode())) if (!n.parentElement.closest('code,pre')) out.push(n);
      return out;
    };
    // %%메모%% 는 맨 먼저 통째로 지움: 안에 굵게·링크가 있거나 문단을 넘어가도. 닫는 %% 가 없으면 Obsidian 처럼 글 끝까지 메모로 봄
    for (;;) {
      let a, ai, b, bi;
      for (const n of textNodes()) {
        let i = n.textContent.indexOf('%%');
        if (i < 0) continue;
        if (!a) {
          a = n;
          ai = i;
          i = n.textContent.indexOf('%%', i + 2);
          if (i < 0) continue;
        }
        b = n;
        bi = i + 2;
        break;
      }
      if (!a) break;
      const r = document.createRange();
      r.setStart(a, ai);
      if (b) r.setEnd(b, bi);
      else r.setEndAfter(md.lastChild);
      r.deleteContents();
      md.querySelectorAll('p').forEach((p) => !p.textContent.trim() && !p.children.length && p.remove()); // 메모뿐이던 문단
      if (!b) break;
    }
    // Obsidian 기본 설정은 사진을 폴더 없이 파일 이름만으로 적음. 사이트의 그림 파일을 이름으로 찾아 줌
    function byName(s) {
      try {
        return !/[\/:]/.test(s) && files[decodeURIComponent(s)];
      } catch (e) {}
    }
    // ![342](사진.png) 처럼 설명 자리에 숫자만 있거나 ![설명|342](…) 이면 폭
    md.querySelectorAll('img').forEach((i) => {
      const m = /^(?:(.*)\|)?(\d+)$/.exec(i.alt);
      const f = byName(i.getAttribute('src') || '');
      if (m) {
        i.alt = m[1] || '';
        i.style.width = m[2] + 'px';
      }
      if (f) i.src = f;
    });
    // 콜아웃: > [!note] 제목
    // shortcut: 콜아웃 제목 줄에 굵게·링크 같은 꾸밈이 있으면 제목이 잘릴 수 있음. 그런 글이 생기면 고침
    md.querySelectorAll('blockquote').forEach((q) => {
      const p = q.firstElementChild;
      const t = p && p.firstChild;
      const re = /^\[!(\w+)\][+-]?[ \t]*([^\n]*)\n?/;
      const m = t && t.nodeType == 3 && re.exec(t.textContent);
      if (!m) return;
      t.textContent = t.textContent.replace(re, '');
      q.className = 'callout';
      q.prepend(el('b', m[2].trim() || m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase()));
      if (!p.textContent.trim() && !p.children.length) p.remove();
    });
    // kramdown 은 | 가 든 줄을 표로 바꿔 버림. 머리글 없는 표 안에 [[ 나 ![ 가 있으면 원래 글줄로 되돌림
    // shortcut: 그런 글자가 든 진짜 표는 머리글 줄을 넣어야 표로 남음
    md.querySelectorAll('table').forEach((t) => {
      if (t.tHead || !/\[\[|!\[/.test(t.textContent)) return;
      const p = el(t.parentElement.closest('li') ? 'span' : 'p');
      t.querySelectorAll('tr').forEach((r, i) => {
        if (i) p.append(' ');
        [].forEach.call(r.cells, (c, j) => {
          if (j) p.append('|');
          p.append(...c.childNodes);
        });
      });
      p.normalize();
      t.replaceWith(p);
    });
    // 글자 속 문법: ![[사진|폭]], [[글|표시]], ==강조==, ![설명|폭](주소). 코드 안은 건드리지 않음
    // ==강조== 는 == 바로 안쪽이 빈칸이 아닐 때만 (a == b 같은 비교식은 그대로 둠)
    const re =
      /!\[\[([^\]|]+\.(?:png|jpe?g|gif|webp|svg|avif))(?:\|(\d+))?\]\]|\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]|==(\S(?:[^=\n]*\S)?)==|!\[([^\]|]*)\|(\d+)\]\(([^)\s]+)\)/gi;
    // ==_기울임_== 처럼 강조 안에 다른 꾸밈이 있으면 여는 ==와 닫는 ==가 서로 다른 글자 조각에 놓임: 그 사이를 통째로 감쌈
    textNodes().forEach((a) => {
      if (a.textContent.split('==').length % 2) return; // ==가 홀수 개일 때만 짝 없는 여는 표시가 있음
      if (/\s/.test(a.textContent[a.textContent.lastIndexOf('==') + 2] || '')) return; // 뒤가 빈칸이면 비교식
      let b = a.nextSibling;
      while (b && !(b.nodeType == 3 && b.textContent.includes('=='))) b = b.nextSibling;
      if (!b) return;
      const r = document.createRange();
      r.setStart(a, a.textContent.lastIndexOf('=='));
      r.setEnd(b, b.textContent.indexOf('==') + 2);
      const mark = el('mark');
      mark.append(r.extractContents());
      mark.firstChild.textContent = mark.firstChild.textContent.slice(2);
      mark.lastChild.textContent = mark.lastChild.textContent.slice(0, -2);
      r.insertNode(mark);
    });
    textNodes().forEach((n) => {
      const s = n.textContent;
      re.lastIndex = 0;
      if (!re.test(s)) return;
      re.lastIndex = 0;
      const f = document.createDocumentFragment();
      let at = 0;
      let m;
      while ((m = re.exec(s))) {
        f.append(s.slice(at, m.index));
        at = re.lastIndex;
        if (m[1]) {
          // ![[사진.png|폭]]: 이름만 있으면 사이트에서 찾고, 없으면 assets/blog/ 에서
          const i = el('img');
          const u = m[1].trim().replace(/^\//, '');
          i.src = byName(u) || SITE.root + encodeURI(u.indexOf('/') < 0 ? 'assets/blog/' + u : u);
          i.alt = '';
          if (m[2]) i.style.width = m[2] + 'px';
          f.append(i);
        } else if (m[3]) {
          // [[다른 글|표시]]: 그런 글이 없으면 글자만 남김
          const k = m[3].trim().replace(/\.md$/, '').replace(/^.*\//, '');
          const a = el('a', m[4] || m[3]);
          if (posts[k]) {
            a.href = posts[k];
            f.append(a);
          } else f.append(m[4] || m[3]);
        } else if (m[5]) f.append(el('mark', m[5]));
        else if (m[8]) {
          // ![설명|폭](주소)
          const g = el('img');
          g.src = /^https?:/.test(m[8]) ? m[8] : byName(m[8]) || SITE.root + m[8].replace(/^(?:\.\.\/|\/)+/, '');
          g.alt = m[6];
          g.style.width = m[7] + 'px';
          f.append(g);
        }
      }
      f.append(s.slice(at));
      n.replaceWith(f);
    });
    // Drive 공유 링크: ![설명](링크) 는 사진으로. 링크만 적힌 줄은 사진이면 사진, 영상이면 재생기, 문서면 첫 쪽 그림으로 바꿈
    // 파일이 "링크가 있는 모든 사용자" 공개여야 보임. 안 보이면 링크 글자로 남김
    const DRIVE = /^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#\s]*&)?id=)([\w-]+)/;
    md.querySelectorAll('img').forEach((i) => {
      const m = DRIVE.exec(i.getAttribute('src') || '');
      if (m) i.src = thumb(m[1], 2000);
    });
    md.querySelectorAll('p').forEach((p) => {
      const t = p.textContent.trim();
      if (p.querySelector('img') || !/^\S+$/.test(t)) return;
      // 유튜브 주소만 있는 줄은 영상으로
      const v = ytId(t);
      if (v) return p.replaceWith(player(ytSrc(v), 'YouTube'));
      const m = DRIVE.exec(t);
      if (!m) return;
      const a = el('a');
      const i = el('img');
      a.href = t;
      a.target = '_blank';
      a.rel = 'noopener';
      i.src = thumb(m[1], 2000);
      i.alt = '';
      i.onerror = () => (a.textContent = t);
      a.append(i);
      p.replaceChildren(a);
      // 영상인지는 Drive 에 물어봄 (링크만으로는 알 수 없음). 못 물어보면 위의 그림 그대로 둠
      if (SITE.key)
        fetch(DRIVE_API + '/' + m[1] + '?fields=mimeType&key=' + SITE.key)
          .then((r) => r.json())
          .then((j) => {
            if (String(j.mimeType).indexOf('video/') == 0) p.replaceWith(player('https://drive.google.com/file/d/' + m[1] + '/preview', 'video'));
          })
          .catch(() => {});
    });
    // 수식: 글에 $$ … $$ 로 쓰면 kramdown 이 \( \) · \[ \] 로 바꾸고 MathJax 가 그림. $ 하나는 수식으로 보지 않음 ($5 같은 금액 표기가 깨지므로)
    // 수식 표시가 하나도 없는 글에서는 MathJax 를 불러오지 않음
    if (!window.MathJax && /\\[(\[]/.test(md.textContent)) {
      window.MathJax = {}; // 목록에서 글마다 다시 불러오지 않게 자리만 잡아 둠
      const js = el('script');
      js.async = true;
      js.src = 'https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-mml-chtml.js';
      document.head.append(js);
    }
  }

  // 펼친 글 목록(_includes/feed.html): 미리 보기 높이를 넘는 글만 끝을 흐리고 Read more 를 보임. 사진이 늦게 뜨거나 창 폭이 바뀌면 높이가 달라지므로 그때 다시 잼
  function feed() {
    const cut = () =>
      document.querySelectorAll('.clip').forEach((c) => {
        const over = c.scrollHeight > c.clientHeight + 4;
        c.classList.toggle('cut', over);
        c.nextElementSibling.hidden = !over;
        // 잘려서 안 보이는 링크·영상에는 키보드 포커스가 들어가지 않게
        const end = c.getBoundingClientRect().top + c.clientHeight - 8;
        c.querySelectorAll('a[href],iframe').forEach((e) => (e.tabIndex = e.getBoundingClientRect().top > end ? -1 : 0));
      });
    cut();
    addEventListener('load', cut);
    addEventListener('resize', cut);
  }

  document.addEventListener('DOMContentLoaded', () => {
    feed();
    rotate();
    news();
    gallery();
    pubs();
  });
  return { nav, lion, post };
})();
