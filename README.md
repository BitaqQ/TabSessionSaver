# Tab Session Saver

Safari tab session save/restore extension for iPhone (personal use).

- 日本語の利用手順: [USAGE.ja.md](USAGE.ja.md)

## Build

Push to `main` → GitHub Actions builds an unsigned `.ipa` (XcodeGen + xcodebuild) → download the `TabSessionSaver-ipa` artifact → sign and install with iMazing or a similar tool.

## Features

- Save the current window's tabs as named sessions (multiple sessions)
- Restore a session as new tabs
- Import / export as CSV or JSON
