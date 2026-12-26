---
title: 블로그 글 쓰는 법
date: 2026-12-25
updated: 2026-12-26
tags:
  - 안내
description: symba 블로그에 글을 쓰는 방법과 쓸 수 있는 문법
published: false
---

이 글은 모양을 보기 위한 샘플입니다. `_blog/sample.md` 파일을 지우면 사라집니다.

## 글 하나는 파일 하나

- `_blog/` 폴더에 파일을 만듭니다. 파일 이름은 아무렇게나 지어도 되고, 그 이름이 글 주소가 됩니다(`sample.md` → `/blog/sample/`).
- 맨 위 `---` 사이(properties)에 제목 `title`, 쓴 날 `date`, 고친 날 `updated`, 태그 `tags`, 한 줄 소개 `description`을 적고, 그 아래에 글을 씁니다. Obsidian에서 템플릿 `post`를 넣으면 제목·태그·소개 칸이 생기고, `date`와 `updated`는 Linter 플러그인이 채웁니다(플러그인이 없으면 직접 적습니다).
- `published`를 끄면 사이트에 나오지 않습니다.
- **굵게**, [링크](https://symba-ku.github.io), 목록, 사진을 마크다운으로 씁니다.

## 수식과 기호

수식은 `$$` 두 개로 감쌉니다. 글줄 안에서는 $$ e^{i\pi} + 1 = 0 $$ 처럼 쓰고, 따로 한 줄로 띄우면 가운데에 크게 나옵니다.

$$ \mathcal{L}(\theta) = -\frac{1}{N} \sum_{i=1}^{N} \log p_\theta(y_i \mid x_i) $$

기호는 그대로 적으면 됩니다. → ± ≤ ≠ α β ∑ ✓

## 사진

Obsidian에서 사진을 붙여 넣으면 `assets/blog/` 폴더에 저장되고 아래처럼 한 줄이 들어갑니다.

![symba|305](assets/logo/symba-app-icon-512.png)

![symba1|299](assets/logo/symba-wordmark.svg)

큰 사진은 Google Drive에 올리고 공유 링크를 넣습니다. 파일(또는 그 폴더)의 공유를 "링크가 있는 모든 사용자"로 해 두어야 보입니다.

![굿즈|480](https://drive.google.com/file/d/1NYETTZOiHklSkAx9pTj4DLt-bSXeI2Fc/view?usp=sharing)

## 영상

유튜브 주소만 한 줄로 적으면 영상이 됩니다. Google Drive에 올린 영상도 공유 링크만 한 줄로 적으면 글 안에서 재생됩니다.

https://youtu.be/jNQXAC9IVRw

## Obsidian 문법

Obsidian에서 쓰던 문법 가운데 아래 것들은 그대로 통합니다.

> [!note] 콜아웃
> 인용문 첫 줄에 `[!note]`를 적으면 상자가 됩니다.

- ==형광펜 강조==
- 다른 글로 가는 링크: [[sample|이 글 자신]]
- 달러 하나로 감싼 글줄 수식: $a_i + b_i = c_i$
- 폭을 정한 사진: `![[사진.png|300]]` 또는 `![설명|300](assets/blog/사진.png)` (아래 두 장)
- 사이트에 안 보이는 메모: %%이 부분은 보이지 않습니다%%

![[assets/logo/symba-app-icon-512.png|120]]

![symba|80](assets/logo/symba-app-icon-512.png)
