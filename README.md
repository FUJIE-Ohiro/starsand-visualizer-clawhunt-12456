# 星砂下落谱

中文困难级音乐可视化编程题。星砂按三路合成包络成批落下，能量余量和粒子寿命跨帧延续。定位任意帧均可复现，成片无音轨。

[原始需求](brief.md) · [输入](input/) · [参考成片](evidence/starsand.mp4) · [评分表](rubric.md) · [验证记录](evidence/report.md) · [方法差异](comparison.md) · [来源与授权](rights.md)

![主谱第 144 帧的交互预览](evidence/preview-144.png)

## 出题与看样

给答题人 **brief.md 和整个 input/** 即可。其余部分是参考实现、评判材料和授权说明。index.html 载入 reference/ 内的原生模块，无打包、安装包或联网步骤。直接看视频可打开 evidence/starsand.mp4。

## 启动

使用有中文字体的桌面系统。复测基线为 Node.js 24.13.0、Chrome 158.0.8127.108，以及含 libx264 的 FFmpeg 和 ffprobe N-127043-g5a54fcf75e-20260930。详见[依赖清单](rights.md)。浏览网页只需前两项。命令在本目录执行，以下以 PowerShell 为例。

```powershell
node tools/browser.mjs 8080
```

打开 [本地页面](http://127.0.0.1:8080/)，不用双击 HTML。端口占用可换成 8090 并相应更换网址。Ctrl+C 停止服务。预览初始为暂停的主谱第 144 帧，应看到 231 粒，三行本帧新生值为 +2、+2、+0。

点「校准谱」，输入 2 再点「定位」，单步向右，定位 5，撤销，复位，再播放。依次应见 4、7、3、0、3、4、0 粒。点击或拖动底部三色谱条也可定位。输入框外可用空格播放或暂停、左右键单步、Ctrl+Z 撤销。「保存 PNG」暂停并下载画布，不含控制条。

## 重建和复测

以下命令可另开终端执行。脚本会启动独立的本机回环服务及临时无头浏览器，无需保持手动服务运行。导出和截图目录须尚不存在，避免覆盖旧结果。建议预留 2 GB 空间。自动检测不到浏览器时将 CHROME 环境变量设为可执行文件路径。ffmpeg 和 ffprobe 需在 PATH 中，也可分别设 FFMPEG、FFPROBE 指向可执行文件。

```powershell
node tools/check.mjs
node tools/export.mjs render
node tools/ui-check.mjs shots render
```

1. check 按累计能量独立验算全部 366 帧，核对批内身份，最后打印预期被拒的错误版本和失败帧 3、5。
2. export 按帧号生成 render/frames/000.png 至 359.png，核对解码后的像素，写入 render/rgba.json 和 render/starsand.mp4。看到 RGBA OK 360、MP4 OK 和 PTS OK 360 即完成。帧率由输入及编码参数固定，导出耗时与片长无关。
3. ui-check 用浏览器事件操作页面，写入 shots/。传入 render 时对照本轮下载文件，再乱序遍历全部 360 帧，核对像素、存活量、三带新生和帧号。只检交互也可单独运行 `node tools/ui-check.mjs shots`。出现 UI OK 即通过。
4. 输入已提供。如需重建，请在副本中执行 `node input/generate.mjs`，它会覆写 input/bands.json。核对用的 SHA-256 见[记录](evidence/report.md)。

## 实现索引

| 需求 | 参考位置 | 判分 |
|---|---|---|
| A、B　跨帧余量和回收 | [model.js](reference/model.js) 按谱预计算各帧三批新生量，按最大寿命回看并复用槽 | Q1–Q5 |
| B、C　色形、运动、读数 | [scene.js](reference/scene.js) 用固定整数散列决定每粒起点与漂移，按年龄重绘拖尾 | V1–V4 |
| D、E　定位、重播、撤销 | [app.js](reference/app.js)、[控制区](index.html)、[样式](reference/style.css) | F1–F6 |
| F　静帧与视频 | [逐帧导出](tools/export.mjs)、[本地服务](tools/browser.mjs)、[交互检查](tools/ui-check.mjs)、[复算](tools/check.mjs) | X1–X3 |

同环境比较画布的 RGBA 字节。系统字体、浏览器版本或平台改变会影响字形和抗锯齿，跨环境请在当地重新导出作对照。MP4 是有损编码，不能用文件哈希代替逐帧的内容检查。
