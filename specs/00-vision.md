# 00 — Vision: 每日成语 (Daily Idiom)

## Problem
An advanced learner (HSK 5+) reads far more Chinese than they write. Recognition stays strong while active recall of
characters — which components they're built from, which near-identical character is the right one — slowly fades.
Flashcard apps feel like chores and rarely make you *produce* characters.

## Idea
A short daily puzzle: guess today's four-character idiom (成语) in six tries. Each guess must be a real idiom you type
yourself. Feedback works at the level of **characters and their components (部件)**, so a near miss like 清 for 晴
is rewarded and teaches you what the characters are made of. Each day ends with a short writing exercise: use the idiom
in a sentence of your own.

## Who it's for
- First user: one advanced learner of Simplified Chinese, playing on phone and desktop.
- Typing uses the player's own Chinese IME (pinyin, handwriting or other); the game has no input method of its own.

## Goals
1. **Daily habit:** one puzzle a day, 3–5 minutes, same puzzle for every player that day.
2. **Active written recall:** every guess is typed characters; feedback draws attention to character structure.
3. **Real writing:** a sentence journal turns each day's idiom into productive practice.
4. **Zero friction:** works offline, installs to the home screen, no account, no server.
5. **Traceable build:** every behaviour is a numbered requirement with at least one test.

## Non-goals (v1)
- Traditional characters, pinyin/tone feedback, audio.
- Accounts, sync between devices, leaderboards.
- Automatic grading of journal sentences (possible later with an LLM; see "Later").
- Stroke-order / handwriting recognition inside the app.

## Success measures
- The player keeps a streak of 30+ days.
- The journal holds one sentence per day played.
- Every requirement in `01-requirements.md` is covered by a passing test.

## Later (out of scope, recorded so we don't lose them)
- LLM feedback on journal sentences (grammar, natural usage of the idiom).
- Practice mode with unlimited random idioms.
- Review mode: replay idioms you failed.
- Traditional-character toggle.
