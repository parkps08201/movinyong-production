# 무비뇽 프로덕션

영화 정보, 예고편, 예매 순위를 보여 주는 홈페이지입니다. 영화 본편은 제공하지 않습니다.

## 실행

1. Node.js 24 이상을 설치합니다. 다른 패키지는 필요 없습니다.
2. TMDB API 키를 `~/Library/Application Support/Mova/tmdb-key` 파일에 저장합니다. 키는 이 저장소에 없습니다.
3. `node server.mjs`를 실행하고 http://127.0.0.1:4291 을 엽니다. 맥에서는 `무비뇽 실행.command`를 두 번 눌러도 됩니다.

## 저장소에 없는 것

TMDB 키와 회원 데이터베이스(`movinyong.sqlite`)는 각자의 컴퓨터에만 있습니다. 제외 목록은 `.gitignore`에 있습니다.

## 자료 출처

- 영화 정보와 이미지: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
- 예매 순위: 영화진흥위원회 KOBIS
- 시청 정보: JustWatch

포스터, 예고편, 상표의 권리는 각 권리자에게 있습니다.
