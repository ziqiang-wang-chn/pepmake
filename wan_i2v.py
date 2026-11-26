# -*- coding: utf-8 -*-
"""万相 2.2 图生视频最小调用示例（阿里云百炼 / DashScope）
只用 Python 标准库，不需要 pip install 任何东西。

用法：
    set DASHSCOPE_API_KEY=sk-xxxxxxxx        # Windows CMD
    export DASHSCOPE_API_KEY=sk-xxxxxxxx     # macOS / Linux / Git Bash

    python wan_i2v.py 图片路径或URL "提示词"
"""
import os
import sys
import time
import json
import base64
import pathlib
import mimetypes
import urllib.request

BASE = "https://dashscope.aliyuncs.com"      # 北京地域；新加坡用 https://dashscope-intl.aliyuncs.com
CREATE_URL = BASE + "/api/v1/services/aigc/video-generation/video-synthesis"
TASK_URL = BASE + "/api/v1/tasks/"

MODEL = "wan2.2-i2v-flash"   # 480P 最便宜档；换 wan2.6-i2v-flash 支持 1080P / 最长 15 秒 / 带声音
RESOLUTION = "480P"
DURATION = 5                  # wan2.2 系列固定 5 秒


def post_json(url, payload, key, extra=None):
    headers = {"Authorization": "Bearer " + key, "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"),
                                 headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_json(url, key):
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + key})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def to_img_url(src):
    if src.startswith(("http://", "https://", "oss://", "data:")):
        return src
    p = pathlib.Path(src)
    if not p.exists():
        raise SystemExit("找不到图片文件: " + src)
    mime = mimetypes.guess_type(p.name)[0] or "image/png"
    return "data:%s;base64,%s" % (mime, base64.b64encode(p.read_bytes()).decode())


def main():
    key = os.environ.get("DASHSCOPE_API_KEY")
    if not key:
        raise SystemExit("请先设置环境变量 DASHSCOPE_API_KEY")

    img = sys.argv[1] if len(sys.argv) > 1 else "demo.png"
    prompt = sys.argv[2] if len(sys.argv) > 2 else "镜头缓慢推进，人物自然眨眼呼吸，自然光，真实纪录片质感"

    body = {
        "model": MODEL,
        "input": {
            "prompt": prompt,
            "img_url": to_img_url(img),
            "negative_prompt": "模糊, 变形, 多余手指, 塑料感, 低质量, 画面抖动",
        },
        "parameters": {
            "resolution": RESOLUTION,
            "duration": DURATION,
            "prompt_extend": True,
            "watermark": False,
            "seed": 12345,
        },
    }

    try:
        data = post_json(CREATE_URL, body, key, {"X-DashScope-Async": "enable"})
    except urllib.error.HTTPError as e:
        raise SystemExit("HTTP %s: %s" % (e.code, e.read().decode("utf-8", "ignore")))

    task_id = (data.get("output") or {}).get("task_id")
    if not task_id:
        raise SystemExit("创建任务失败: " + json.dumps(data, ensure_ascii=False))

    print("task_id :", task_id)
    print("计费参考: %s x %ss ≈ $0.075（约 0.5 元）" % (RESOLUTION, DURATION))

    for i in range(120):
        time.sleep(5)
        t = get_json(TASK_URL + task_id, key)
        st = (t.get("output") or {}).get("task_status")
        print("[%3ds] %s" % ((i + 1) * 5, st))
        if st == "SUCCEEDED":
            url = t["output"]["video_url"]
            print("视频地址（24 小时有效）:", url)
            out = pathlib.Path("out_%s.mp4" % task_id)
            with urllib.request.urlopen(url, timeout=300) as r, open(out, "wb") as f:
                f.write(r.read())
            print("已保存:", out.resolve())
            return
        if st in ("FAILED", "CANCELED", "UNKNOWN"):
            raise SystemExit("任务失败: " + json.dumps(t, ensure_ascii=False))

    raise SystemExit("超时，可用 task_id 继续查询: " + task_id)


if __name__ == "__main__":
    main()
