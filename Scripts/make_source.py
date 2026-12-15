#!/usr/bin/env python3
"""AltStore ソース (altstore/source.json) を更新する。GitHub Actions から呼ばれる。
環境変数: REPO, TAG, VERSION, BUILD, IPA_PATH, IPA_NAME
"""
import json, os, datetime

repo = os.environ["REPO"]            # 例: BitaqQ/TabSessionSaver
tag = os.environ["TAG"]
version = os.environ["VERSION"]
build = os.environ["BUILD"]
ipa_path = os.environ["IPA_PATH"]
ipa_name = os.environ["IPA_NAME"]

raw = f"https://raw.githubusercontent.com/{repo}/main"
path = "altstore/source.json"

try:
    with open(path, encoding="utf-8") as f:
        src = json.load(f)
except FileNotFoundError:
    src = {}

entry = {
    "version": version,
    "buildVersion": build,
    "date": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "localizedDescription": f"ビルド #{build}",
    "downloadURL": f"https://github.com/{repo}/releases/download/{tag}/{ipa_name}",
    "size": os.path.getsize(ipa_path),
    "minOSVersion": "15.0",
}

old_versions = []
if src.get("apps"):
    old_versions = [v for v in src["apps"][0].get("versions", []) if v.get("version") != version]

src = {
    "name": "BSTS",
    "subtitle": "BSTSタブ保存 配布用ソース",
    "description": "Safari のタブを数百単位で使っていると突然消えるなどの不具合が見られるため作成した、タブ保存拡張機能です。",
    "iconURL": f"{raw}/Icon/icon.png",
    "website": f"https://github.com/{repo}",
    "tintColor": "007AFF",
    "apps": [
        {
            "name": "BSTSタブ保存",
            "bundleIdentifier": "com.personal.bsts",
            "developerName": repo.split("/")[0],
            "subtitle": "Safari のタブをセッションとして保存・復元",
            "localizedDescription": "現在のウィンドウのタブを名前を付けて保存し、あとでまとめて開き直せる Safari 拡張機能です。CSV / JSON での書き出し・取り込みに対応しています。",
            "iconURL": f"{raw}/Icon/icon.png",
            "tintColor": "007AFF",
            "category": "utilities",
            "screenshots": [],
            "versions": [entry] + old_versions[:9],
            "appPermissions": {"entitlements": [], "privacy": {}},
        }
    ],
    "news": [],
}

os.makedirs("altstore", exist_ok=True)
with open(path, "w", encoding="utf-8") as f:
    json.dump(src, f, ensure_ascii=False, indent=2)
    f.write("\n")
print(f"source updated: {version} (build {build})")
