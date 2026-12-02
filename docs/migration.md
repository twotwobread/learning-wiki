# Learning Wiki → Nika Skills

## 변경과 호환성

- GitHub 목표 이름: `twotwobread/nika-skills`.
- 새 npm 이름: `@suyoung9137/nika-skills`와 `-linux-x64`, `-darwin-arm64`.
- 버전: 기존 0.3.0 다음인 0.4.0. 기존 npm 패키지가 자동으로 새 이름을 가리키지는 않습니다.
- Go module과 기본 실행 명령은 nika-skills로 변경합니다.
- 새 메인 패키지는 `learning-wiki` 실행 명령도 호환 별칭으로 제공합니다. 기존 패키지와 전역 설치를 혼용하면 bin 충돌이 날 수 있으므로 npx 사용을 권장합니다.
- 스킬 이름·설치 경로는 `~/.agents/skills/learning-capture` 그대로입니다.
- 원본 세션·위키·사용자 템플릿·Obsidian 설정을 이동하거나 갱신하지 않습니다.
- 과거 설계 기록인 `docs/superpowers/`는 당시 이름을 유지합니다.

## 설정 선택

Linux는 XDG_CONFIG_HOME (기본 ~/.config), macOS는 ~/Library/Application Support 아래를 사용합니다.

1. 기존 `learning-wiki/config.json`이 있으면 같은 파일을 그대로 사용합니다.
2. 없으면 `nika-skills/config.json`을 사용합니다.
3. 손상되었거나 심볼릭 링크인 기존 설정도 임의로 무시하지 않고 기존 검증 규칙으로 오류를 냅니다.
4. 기존 `binding.json`은 update에서 수정하지 않습니다.

두 경로가 모두 있으면 레거시 설정을 우선합니다. 다른 Vault로 재연결하는 자동 마이그레이션은 제공하지 않습니다.

## 사용자 실행 순서

새 패키지 발행 후:

```bash
npx @suyoung9137/nika-skills@0.4.0 status
npx @suyoung9137/nika-skills@0.4.0 update
```

레거시 설치에 기록 파일이 없어도 모든 배포 파일이 현재 패키지와 같다면 관리 기록을 생성합니다.
내용이 다르면 이전 배포본인지 사용자 수정본인지 추측하지 않고 중단합니다.
필요하면 해당 스킬 디렉터리 전체를 관리 경로 밖에 백업한 다음 기존 Vault를 지정해 init으로 다시 설치하고 변경점을 비교합니다.
Vault와 설정 디렉터리는 삭제하지 않습니다.

설치 기록을 도입한 이후에는 이전 배포 SHA-256과 일치하는 파일만 갱신합니다.
삭제·이름 변경된 배포 파일은 자동 제거하지 않고 명시적 마이그레이션이 필요하다는 충돌을 냅니다.
파일 집합 전체를 먼저 검사하고 일반적인 쓰기 오류에는 변경을 롤백합니다.
동시 init/update·외부 편집, 프로세스 강제 종료·전원 장애에 대한 다중 파일 원자성은 보장하지 않습니다.
패키지 다운그레이드도 배포 파일 변경으로 처리되므로 정확한 npm 버전을 선택해야 합니다.

## 다음 릴리스: 조회 스킬과 세션 지침

현재 소스의 update는 기존 설치가 있으면 새 knowledge-lookup도 함께 추가합니다. fresh 환경은 init이 필요합니다. 기존 스킬의 로컬 수정·binding·템플릿·사용자 AGENTS.md는 계속 보존합니다. 자동 수집 동의는 업데이트로 활성화하지 않습니다. [연결 방법과 한계](knowledge-workflow.md)를 참고하세요.

## 운영자 체크리스트

1. GitHub 저장소 이름 변경 후 origin URL과 외부 링크를 확인합니다.
2. 새 npm 패키지 세 개의 사용 가능 여부·소유권을 확인합니다.
3. 새 이름의 세 패키지에서 Trusted Publisher를 설정합니다. GitHub 저장소 이름을 바꾸면 기존 publisher의 Repository도 자동 변경된다고 가정하지 않습니다.
4. 신규 패키지는 npm UI에서 등록 가능한지 확인합니다. 최초 수동 발행이 필요하면 검증된 동일 tarball을 사용하고 이후 OIDC를 연결합니다.
5. GitHub `npm-release` Environment의 승인자·태그 규칙을 확인합니다.
6. main의 CI가 Linux/macOS 모두 통과한 뒤 v0.4.0 태그를 배포합니다.
7. 새 환경에서 npx 설치·수집·update를 확인한 뒤 기존 패키지에 npm deprecate로 이전 안내를 추가할 수 있습니다.

이 문서는 운영 절차입니다. 코드 변경이나 로컬 검증만으로 GitHub rename, npm 최초 발행, publisher 설정이 완료되는 것은 아닙니다.
