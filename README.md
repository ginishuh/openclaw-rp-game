# OpenClaw RP Game Engine — 김서연과의 하루

텍스트 기반 인터랙티브 롤플레잉 게임 엔진. OpenClaw + Discord에서 동작합니다.

## 구조

```
openclaw-rp-game/
├── README.md                    # 이 파일
├── skills/rp-game/
│   └── SKILL.md                 # OpenClaw 스킬 정의 (AI 에이전트 운영 가이드)
└── scripts/rp-game/
    ├── engine.js                # 상태 관리 CLI (load/update/reset/scene/history)
    ├── state.json               # 게임 상태 저장소
    ├── scenes/                  # 시나리오 JSON 파일들
    │   ├── office-001.json      # Ch.1 오프닝 — 사무실 오후
    │   ├── office-002.json      # Ch.1 저녁 식사 초대
    │   ├── cafe-001.json        # 주말 카페 (친밀도 21+)
    │   └── beach-001.json       # 여름 바다 (친밀도 60+)
    └── README.md                # 시스템 아키텍처 설명
```

## 기능

- **장면 기반 인터랙티브 스토리** — 선택지 버튼 + 자유 텍스트 입력
- **친밀도 시스템** (0~100) — 행동에 따라 ±변동, 6단계 관계 진화
- **기분/체력/신뢰** — 상태 변수에 따른 서연 반응 변화
- **Discord Components v2 UI** — Embed 상태창 + 버튼 선택지
- **NovelAI 이미지 자동 생성** — 장면 전환 시 캐릭터 일러스트

## 요구사항

- OpenClaw (Discord 채널 연동)
- NovelAI 구독 (이미지 생성 시)
- Node.js v18+ (engine.js 실행용)

## 설치

1. `skills/rp-game/SKILL.md`를 OpenClaw 워크스페이스 `skills/` 아래에 배치
2. `scripts/rp-game/` 전체를 워크스페이스 `scripts/` 아래에 배치
3. `state.json`는 첫 실행 시 자동 생성됨

## 게임 명령어

| 명령어 | 동작 |
|--------|------|
| `/rp start` | 게임 시작/재개 |
| `/rp status` | 상태창 표시 |
| `/rp reset` | 진행도 초기화 |
| `/rp end` | 게임 종료 |

## 라이선스

MIT
