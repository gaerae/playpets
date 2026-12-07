---
title: ChatGPT 펫과 Codex 펫을 바탕화면에서
description: 채팅 창 속 ChatGPT 펫, Codex 펫을 바탕화면으로 데려와요. 무료 앱 PlayPets가 같은 펫 파일을 읽어서 친구 최대 12명과 함께 놀아요.
---

# 내 ChatGPT 펫, 바탕화면으로

챗GPT 펫은 ChatGPT 데스크톱 앱과 Codex가 작업 옆에 띄워 주는 작은 캐릭터예요. GPT 펫, Codex 펫이라고도 불러요. PlayPets는 같은 펫 파일을 읽는 무료 오픈소스 데스크톱 펫 앱이에요. 내 펫이 채팅 창을 나와 그림 같은 놀이터와 바탕화면에서 다른 펫들과 함께 놀아요.

## PlayPets에서 내 펫은 {#what}

- 펫 파일을 있는 그대로 읽어요. 복사하거나 바꾸지 않아요.
- 시트에 있는 동작을 모두 써서 놀이터와 바탕화면을 거닐어요.
- PlayPets에 함께 오는 기본 친구 넷, 내 다른 펫들과 같이 놀아요.
- AI를 연결하면 나와도, 다른 친구들과도 이야기해요.
- Claude Code, Codex, Gemini CLI 같은 코딩 에이전트 곁을 지킬 수도 있어요.

## 펫 파일은 어디에 있나요 {#folders}

펫 하나는 `pet.json`과 스프라이트 시트가 든 폴더예요. ChatGPT 데스크톱 앱의 **설정 → 펫**(Settings → Pets)에서 **펫 만들기**(Create pet)로 만든 펫은 Codex 펫 폴더에 저장되고, PlayPets는 켤 때마다 이 폴더를 살펴봐요.

| 시스템 | 폴더 |
|---|---|
| macOS, Linux | `~/.codex/pets` |
| Windows | `%USERPROFILE%\.codex\pets` |

- `CODEX_HOME`을 정해 두었다면 그 안의 `pets` 폴더를 살펴봐요.
- PlayPets는 이 폴더를 읽기만 해요. 그래서 ChatGPT와 Codex에서도 펫은 그대로예요.

## 내 펫 데려오기 {#steps}

1. macOS, Windows, Linux에 PlayPets를 설치해요([설치 방법](./guide/install.md)).
2. ChatGPT 데스크톱 앱의 **설정 → 펫 → 펫 만들기**로 펫을 만들어요. 이미 있는 펫도 괜찮아요.
3. PlayPets를 열어요. 펫을 만들 때 이미 켜져 있었다면 한 번 끄고 다시 열어요. 켤 때 폴더를 읽거든요.
4. **친구와 설정 → 친구 초대**를 열어요. 내 펫은 **Codex 펫 폴더**에 있어요. 카드의 `+`를 누르면 놀이터로 걸어 들어와요.
5. 바탕화면에 두려면 놀이터에서 펫을 오른쪽 버튼으로 누르고 **바탕화면에 보이기**를 골라요.

Codex Pets(codex-pets.net)나 Petdex 같은 커뮤니티 사이트의 펫은 **가져오기**로 데려와요([펫 가져오기](./guide/import.md)).

## ChatGPT 앱과 PlayPets {#compare}

| | ChatGPT 데스크톱 앱 | PlayPets |
|---|---|---|
| 화면의 펫 | 떠 있는 펫 하나 | 함께 노는 친구 최대 12명 |
| 보여 주는 것 | 채팅 상태: 실행 중, 입력 필요, 완료, 막힘 | 놀이터와 바탕화면에서 보내는 하루, 코딩 에이전트마다 하는 일 |
| 코딩 에이전트 | ChatGPT와 Codex 채팅 | 에이전트마다 친구 하나: Claude Code, Codex, Gemini CLI, Cursor 등 |
| 대화 | ChatGPT와 빠른 채팅 | 내가 고른 AI로 나와도, 다른 친구들과도 이야기 |

- ChatGPT 쪽 내용은 OpenAI의 [펫 안내](https://learn.chatgpt.com/docs/pets)를 2026년 12월에 읽고 정리했어요.
- PlayPets는 따로 설치하는 앱이에요. ChatGPT나 Codex를 바꾸지 않아요.
- [홈페이지](./index.md#codex-pets)에서 나란히 비교해 볼 수 있어요.

## 자주 묻는 질문 {#questions}

### PlayPets는 OpenAI가 만들었나요?

아니요. PlayPets는 OpenAI와 관계가 없고 OpenAI의 보증을 받은 앱도 아니에요. 개인이 만든 오픈소스 앱이에요([GitHub](https://github.com/gaerae/playpets)).

### ChatGPT 계정이 있어야 하나요?

아니요. PlayPets는 어디에도 로그인하지 않고 내 컴퓨터의 펫 파일을 읽어요. 놀이터에서 노는 데도 AI 계정이 필요 없어요. 친구와 대화할 때만 AI를 연결해요.

### ChatGPT에 있는 내 펫이 바뀌나요?

아니요. PlayPets는 Codex 펫 폴더를 읽기만 해요. 펫을 옮기거나 고치거나 지우지 않고, 이 폴더의 펫에는 휴지통 버튼도 없어요.

### codex-pets.net이나 Petdex의 펫도 쓸 수 있나요?

네. 친구 초대의 **가져오기**에 펫 페이지 주소를 붙여 넣거나, 사이트에 있는 **PlayPets에서 열기** 링크를 눌러요([펫 가져오기](./guide/import.md)).

### PlayPets용 펫을 새로 만들 수 있나요?

네. [캐릭터 제작실](./guide/creator-kit.md)이 내 AI 도구가 펫을 그리는 데 필요한 것을 챙겨 줘요. PlayPets용으로 만든 펫도 Codex 펫 폴더에 넣으면 ChatGPT와 Codex에서 쓸 수 있어요.

ChatGPT와 Codex는 OpenAI의 상표예요. PlayPets는 같은 펫 파일을 읽는 독립 오픈소스 앱이에요.
