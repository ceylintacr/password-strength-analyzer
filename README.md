# Password Strength Analyzer

[![Tests](https://github.com/ceylintacr/password-strength-analyzer/actions/workflows/test-and-publish.yml/badge.svg)](https://github.com/ceylintacr/password-strength-analyzer/actions/workflows/test-and-publish.yml)
[![Live demo](https://img.shields.io/badge/live%20demo-open-D97757)](https://ceylintacr.github.io/password-strength-analyzer/)
![JavaScript](https://img.shields.io/badge/JavaScript-no%20dependencies-F0DB4F)

**English** · [Türkçe](README.tr.md)

Shows a password the way an attacker would read it: split into known words, keyboard runs, repeats and dates, with an estimate of how long guessing it would take.

**[Open the live demo](https://ceylintacr.github.io/password-strength-analyzer/)**: your password never leaves the page.

![Typing passwords and watching them split into guessable parts](docs/demo.gif)

<sub>`P@ssw0rd` passes every rule of a typical sign-up form, yet it is one of the first guesses.</sub>

## Why rules are not enough

A sign-up form counts character types. An attacker starts with lists.

| Password | By length and characters | After patterns | Guessed from a stolen MD5 database |
|---|---|---|---|
| `Bilgisayar2025` | 83 bits | 15 bits | instantly |
| `P@ssw0rd` | 53 bits | 4 bits | instantly |
| `1k9$Lm2!qZ` | 66 bits | 66 bits | 95 years |

Each extra bit doubles the number of guesses. *Bilgisayar* is Turkish for computer.

## How it works

1. **By length and characters:** `length × log2(size of the character pool)`. This assumes a random password.
2. **Known parts:** the analyzer looks for common passwords and words in Turkish and English, swaps such as `@` for `a`, keyboard and alphabet runs, repeats and dates. Each one costs as many bits as an attacker needs to reach it.
3. **Cheapest split:** parts can overlap, so dynamic programming picks the split that is cheapest for the attacker. `passwordpassword` is one word written twice, not sixteen random letters.
4. **Time:** half of all possibilities, divided by the guesses per second in three kinds of attack.

The idea comes from [zxcvbn](https://github.com/dropbox/zxcvbn). This is a much smaller version, written from scratch.

## Security choices

- A content security policy blocks network requests from the page.
- What you type is added with `textContent`, never as HTML, so it cannot run as code.
- Random passwords come from `crypto.getRandomValues`, with rejection sampling so that every character is equally likely.

## Limits

- The word list is small. A real word or a name that is not in it counts as random letters, and the page tells you so.
- The times are rough. They depend on the attacker's hardware and on how the site stores passwords.

## Run it

Open `index.html` in a browser. Nothing to install. Run the tests with `node --test`.

```
├── index.html
├── css/style.css
├── js/
│   ├── common.js      common passwords and words
│   ├── analyzer.js    patterns, cheapest split, time
│   ├── generator.js   random passwords
│   ├── texts.js       English and Turkish texts
│   └── app.js         the page
└── tests/
```
