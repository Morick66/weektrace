# WeekTrace · 周迹

[![Release](https://img.shields.io/github/v/release/Morick66/weektrace?display_name=tag)](https://github.com/Morick66/weektrace/releases)
[![Build and Release](https://github.com/Morick66/weektrace/actions/workflows/release.yml/badge.svg)](https://github.com/Morick66/weektrace/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

WeekTrace（周迹）是一款本地优先的工作日志与周期总结桌面应用。它帮助你记录每天真正完成的工作，持续提醒公司 OA 中的周任务和月任务，并从真实记录生成周总结与月总结。

> This is a **vibe coding project created with OpenAI Codex**. The product design, implementation, debugging, tests, documentation, and release workflow were developed through iterative collaboration with Codex.

## Features

- 一个仓库就是一个普通本地文件夹，可创建和切换多个仓库。
- 快速记录工作内容，并关联项目、工作类型和周期任务。
- 根据历史使用频率动态显示 4 个常用工作类型。
- 周视图、月视图、日历和历史记录筛选。
- 周任务和月任务常驻提醒，适合手动录入公司 OA 任务。
- 自动整理可编辑的周总结和月总结，支持复制为 Markdown。
- 项目与工作类型的统一组织管理。
- 无需账号，不上传云端，不自动同步。

## Download

前往 [GitHub Releases](https://github.com/Morick66/weektrace/releases) 下载最新版本：

| 系统 | 处理器/发行版 | 下载文件 |
| --- | --- | --- |
| Windows | x64 | `.exe` 安装程序 |
| macOS | Apple Silicon（M1/M2/M3/M4） | `aarch64.dmg` |
| macOS | Intel | `x86_64.dmg` |
| Linux | 通用 | `.AppImage` |
| Linux | Debian / Ubuntu | `.deb` |
| Linux | Fedora / RHEL | `.rpm` |

每个版本均由 GitHub Actions 自动构建，附件名称会明确包含平台和架构，例如 `WeekTrace-v0.1.1-windows-x86_64-setup.exe`。

> 当前构建未使用 Apple Developer 或 Windows 代码签名证书。首次打开时，操作系统可能要求额外确认。

## Local-first data

每个仓库都是用户选择的普通文件夹，核心数据直接保存在仓库根目录：

```text
<repository>/
├── repository.json
├── tasks.json
├── records/YYYY/YYYY-MM.json
└── summaries/YYYY/<periodKey>.json
```

仓库格式版本为 `schemaVersion: 2`。应用使用临时文件和原子替换写入数据，卸载应用不会删除用户仓库。

## Development

Requirements:

- Node.js 22+
- Rust stable
- Tauri 2 system dependencies for your platform

```bash
npm ci
npm run dev
```

Run the native desktop app:

```bash
npm run tauri dev
```

Tests and production build:

```bash
npm test
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
npm run tauri build
```

## Release

The workflow in [`.github/workflows/release.yml`](.github/workflows/release.yml) runs when a tag matching `v*` is pushed. Keep the versions in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json` aligned before creating a new tag.

```bash
git tag v0.1.1
git push origin v0.1.1
```

## Tech stack

- Tauri 2
- React 19 + TypeScript
- Vite 7
- Zustand
- Rust

## Vibe coding note

WeekTrace started as a personal workflow idea and was implemented through conversational, iterative development with **OpenAI Codex**. Codex wrote the application code and tests under human direction and review. This repository intentionally documents that origin rather than presenting the project as conventionally hand-coded software.

## License

[MIT](LICENSE)
