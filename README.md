# 🎹 AI 리듬 게임 (AI Rhythm Game)

> **Google AI Studio · Gemini API**로 만든 무료 4키 리듬 게임
> 원하는 분위기를 한 줄로 적으면 **Gemini가 곡을 작곡**(BPM·조성·코드 진행·드럼 패턴·베이스·멜로디)하고, 브라우저의 **WebAudio 신시사이저가 즉석에서 연주**합니다. 노트(비트맵)는 곡의 멜로디·킥·스네어에서 **자동 생성**됩니다. 음원 파일은 하나도 없습니다.

**🔗 바로 플레이:** https://djai32521.github.io/AI_Rhythm_Game/
**🧪 데모 모드(API 키 없이 모든 기능):** https://djai32521.github.io/AI_Rhythm_Game/?demo

![AI 리듬 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| ✨ Gemini 작곡 | 분위기 한 줄 → 구조화 출력(JSON)으로 곡 명세: BPM, 조성, 섹션(인트로·벌스·코러스·브리지·아웃트로), 마디별 코드, 16스텝 드럼, 베이스, 4마디 멜로디 |
| 🎛️ WebAudio 합성 | 킥·스네어·하이햇(노이즈)·베이스(톱니파+필터)·패드(디튠 삼각파)·리드(파형 선택)를 실시간 합성, 컴프레서 마스터 |
| 🗺️ 자동 비트맵 | 멜로디의 음높이 방향으로 레인 이동, 긴 음은 롱노트, HARD는 킥·스네어까지 노트화 |
| 🎚️ 난이도 3단계 | EASY / NORMAL / HARD — 같은 곡에서 노트 밀도와 간격이 달라짐 |
| 🎯 판정 | PERFECT ±45ms · GREAT ±90ms · GOOD ±135ms · MISS, 콤보·정확도·S~D 랭크 |
| 🎙️ Gemini 코치 | 판정 분포·평균 타이밍 오차(빠름/늦음)·구간별 실수를 보고 연습 팁 |
| 🎵 기본 곡 3개 | 신스웨이브·칩튠·로파이 (키 없이 플레이) |
| ⏱️ 싱크 보정 | 오디오/입력 지연 보정(ms) 설정 |
| 📱 모바일 | 화면 아래 4개 터치 레인 |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |

## 사용 방법

1. 키 없이도 **기본 곡 3개**로 바로 플레이할 수 있습니다.
2. AI 작곡을 쓰려면 [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key → Create API key**로 무료 키를 발급합니다.
3. 오른쪽 위 **API 키** 버튼에 붙여넣고 모델을 고른 뒤 저장합니다. (기본 모델: `gemini-4-neon` · 최고 성능 `gemini-4-carbon` · 가벼운 `gemini-helium` · 직접 입력)
4. 분위기를 적고 **✨ AI 작곡** → 난이도 선택 → **▶ 플레이**.
5. 조작: `D` `F` `J` `K` (롱노트는 끝까지 누르고 있기). 모바일은 화면 아래 레인을 터치.

## 핵심 코드 — Gemini가 곡을 '악보 데이터'로 쓴다

```js
const SONG_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" }, bpm: { type: "INTEGER" },
    key: { type: "STRING" }, mode: { type: "STRING", enum: ["major", "minor"] },
    sections: { type: "ARRAY", items: { type: "OBJECT", properties: {
      type: { type: "STRING", enum: ["intro", "verse", "chorus", "bridge", "drop", "outro"] },
      bars: { type: "INTEGER" }, chords: { type: "ARRAY", items: { type: "STRING" } },
      kick: { type: "STRING" }, snare: { type: "STRING" }, hat: { type: "STRING" },  // "x...x...x...x..."
      bass: { type: "STRING" }, energy: { type: "NUMBER" }, melody: { type: "BOOLEAN" } } } },
    melody: { type: "ARRAY", items: { type: "OBJECT", properties: {
      bar: { type: "INTEGER" }, step: { type: "INTEGER" }, deg: { type: "INTEGER" }, len: { type: "INTEGER" } } } }
  }
};
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: SONG_SCHEMA } })
});
```

받은 명세는 검증(BPM 80~160, 16칸 패턴 정리, 총 44마디 이하) 후 `arrange()`가 시간순 이벤트로 펼치고, `chart()`가 같은 이벤트에서 노트를 뽑습니다. 소리와 노트가 같은 데이터에서 나오므로 싱크가 어긋나지 않습니다.

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS 앱입니다.

```bash
git clone https://github.com/djai32521/AI_Rhythm_Game.git
cd AI_Rhythm_Game
npx serve .
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD
app.js       곡 명세·음악 이론(코드/음계), 편곡→이벤트, 비트맵 생성, WebAudio 합성, 판정, Gemini 작곡·코치, 캔버스 렌더링
i18n.js      한국어/영어 문구 + 데모 코치 문구
styles.css   스타일 (반응형, 모바일 터치 레인)
```

## 시리즈: AI Studio 게임 31선

11번째 게임입니다. 전체 목록과 다른 게임은 블로그와 [GitHub 프로필](https://github.com/djai32521)에서 확인하세요.

## 라이선스

MIT

---

### English

**AI Rhythm Game** — a free 4-key rhythm game built with Google AI Studio (Gemini API). Describe a mood and Gemini composes a song as structured JSON (BPM, key, sections, chords, 16-step drums, bass and a 4-bar melody); a WebAudio synth plays it live and the note chart is generated from the same events, so audio and notes never drift. Three difficulties, PERFECT/GREAT/GOOD/MISS judgments, combos and ranks, plus a Gemini coach that reads your timing data. Three built-in songs work without a key; `?demo` shows every AI feature. Default model `gemini-4-neon`. Korean by default, English via the top-right toggle.
