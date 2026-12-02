# Nika Skills

여러 프로젝트의 pi·Codex 세션에서 사용하는 개인 공통 스킬을 설치·업데이트하는 패키지.
기존 Learning Wiki의 Go CLI, npm 플랫폼 패키지, CI/CD를 재사용합니다.

현재 소스(다음 릴리스)는 **learning-capture**, **knowledge-lookup**, **build-learning-materials**를 포함합니다. npm `0.4.0`에는 learning-capture만 있습니다. 지식 조회·사전 허용된 자발적 수집은 스킬과 사용자 지침으로 연결하며, DB·서버·세션 훅·자동 ingest는 추가하지 않습니다. [가벼운 지식 활용·수집 흐름](docs/knowledge-workflow.md)과 [시각적 학습 자료 제작](docs/learning-materials.md)을 참고하세요.

## 설치

Node.js 22 이상. Linux/WSL x64와 macOS arm64 지원. 최종 사용자에게 Go·mise는 불필요합니다.

새 npm 패키지 `0.4.0` 발행 후:

```bash
npx @suyoung9137/nika-skills@0.4.0 init
# 비대화형
npx @suyoung9137/nika-skills@0.4.0 wiki init --vault "$HOME/Documents/LearningWiki" --create
```

수집·조회 스킬을 위한 init의 기존 Vault 연결 마법사를 유지합니다. 학습 자료 제작 스킬 자체는 Vault나 binding이 필요하지 않지만, 이번 변경에서 별도의 Vault 없는 번들 설치 명령을 추가하지는 않습니다.
`wiki init`은 동일 기능의 명시적 진입점입니다. `--plugin`은 별도 설치 동의이며 기본값은 꺼짐입니다.

발행 여부: `npm view @suyoung9137/nika-skills version`.
발행 전에는 [로컬 패키징](docs/npm.md)으로 검증합니다.

## 업데이트

```bash
npx @suyoung9137/nika-skills@latest status
npx @suyoung9137/nika-skills@latest update
```

- npm 최신 버전 실행과 설치된 스킬 파일 갱신은 별개입니다. `update`를 실행해야 설치본이 갱신됩니다.
- 설치 시 스킬별 `.nika-skills.json`에 배포 파일의 SHA-256을 기록합니다.
- 이전 설치본을 수정하지 않았다면 새 패키지의 파일로 갱신합니다.
- 로컬 수정·삭제·심볼릭 링크·손상된 설치 기록은 충돌로 중단합니다. 강제 덮어쓰기는 제공하지 않습니다.
- `binding.json`, Vault 설정·템플릿·학습 노트·Obsidian 파일은 업데이트하지 않습니다.
- 기존 learning-wiki 설치는 현재 배포본과 같은 스킬 파일만 안전하게 관리 대상으로 편입합니다. 다른 내용이면 보존하고 중단합니다.
- 현재 소스의 update는 기존 스킬 묶음이 있으면 새 번들 스킬도 설치합니다. 모든 스킬이 없는 새 환경은 init이 필요합니다. 사용자 세션 지침·자동 저장 허용은 활성화하지 않습니다.
- status는 실행 중인 패키지에 포함된 스킬과 비교한 JSON을 출력합니다. 레지스트리를 직접 조회하지 않습니다.
- 갱신 후 pi는 `/reload`, Codex는 필요하면 재시작합니다.

자세한 충돌 처리·이전 방법: [마이그레이션](docs/migration.md).

## 구조

```text
skills/learning-capture/    # 저장 스킬·스크립트·선택적 세션 지침 예시
skills/knowledge-lookup/    # 기존 파일 도구로 Vault를 읽는 스킬
skills/build-learning-materials/ # 학습 설계 지침·독립형 교재 제작 도구
templates/                 # 기본 학습 노트 템플릿
cmd/nika-skills/           # Go CLI 진입점
internal/                  # 설치·업데이트·Vault·Obsidian 지원
npm/nika-skills/           # 얇은 Node 런처
npm/nika-skills-*/         # 플랫폼별 Go 바이너리 메타데이터
scripts/                   # 패키징·배포·종단 간 검증
.github/workflows/         # Linux/macOS CI 및 태그 배포
```

스킬과 템플릿은 각 디렉터리의 Go embed로 바이너리에 직접 포함합니다. 배포용 사본을 수동 관리하지 않습니다.
수정 원본은 이 저장소이며 `~/.agents/skills/`는 설치본입니다.

학습 자료 제작 도구는 새 프로젝트로 복사해서 사용합니다. 주제 원고·시뮬레이션·영상·피드백은 프로젝트 소유이며 스킬 업데이트로 덮어쓰지 않습니다. HTML 빌드에는 작성 환경의 Python 3.10 이상이 필요합니다. 완성 HTML 열람에는 Python이 필요하지 않습니다.

## Learning Wiki의 책임 경계

- 수집 스킬: 명시적 요청 또는 사전 허용된 프로젝트/세션에서 새 학습을 근거·예시·불확실성과 함께 정제해 저장
- 조회 스킬: sessions/와 wiki/의 관련 Markdown을 기존 파일 도구로 읽어 활용. 생성 위키는 원본·적용 조건과 대조
- 공통 세션 지침: 설치된 `learning-capture/references/session-guidance.md`를 검토한 뒤 사용자가 실제 적용 지침에 추가. 기존 AGENTS.md 등을 자동 수정하지 않음. 모델의 호출·중복 판단·민감정보 검토는 코드로 보증하지 않음
- Vault `sessions/`: 원본 학습 Markdown
- Obsidian LLM Wiki: 수동 ingest 후 `wiki/` 생성·통합·연결
- 동기화: 사용자가 선택한 도구 담당

원문 전체 로그·시크릿을 수집하지 않습니다. 위키의 정확성, 클라우드 동기화, Obsidian ingest 성공을 로컬 저장만으로 보증하지 않습니다.

## 개발·배포

```bash
mise trust
mise install
mise exec -- go test ./...
mise exec -- go vet ./...
mise exec -- npm ci --ignore-scripts --no-audit --no-fund
mise exec -- npm test
mise exec -- npm run pack:local
mise exec -- npm run test:package
```

CI는 Linux x64·macOS arm64에서 검사합니다. 안정 버전 `vX.Y.Z` 태그는 검증된 동일 tarball을 Environment 승인 후 npm OIDC로 배포합니다.
저장소 이름과 npm 패키지 이름 변경에 필요한 **Trusted Publisher 재설정·최초 패키지 발행**은 별도 운영 작업입니다.

- [학습 노트 수집](docs/capture.md)
- [npm 패키지·배포 설정](docs/npm.md)
- [기존 설치 마이그레이션](docs/migration.md)
- [개발 환경](docs/development.md)
- [Obsidian 연결](docs/obsidian.md)

npm scope: `@suyoung9137` · Go module: `github.com/twotwobread/nika-skills` · [MIT](LICENSE)
