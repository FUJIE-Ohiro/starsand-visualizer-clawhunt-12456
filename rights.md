# 来源、运行依赖与授权

## 自制内容

本题为 AI 工程代理围绕本地动效制作、剪辑定位和逐帧交片流程新拟并实际实现的项目题。题面采用制作需求口吻，无真实委托访谈或真人资历主张。

| 文件 | 来源及生成方式 |
|---|---|
| brief.md、rubric.md、comparison.md、README.md、本文和验证记录 | 围绕本题的输入、制作和复测编写。对比只描述通用方法 |
| input/generate.mjs、input/bands.json | 自写整数下降包络，三路脉冲间隔 16、12、8 帧，固定分段强度，288 起归零。校准段手列两次满幅脉冲。无真实音频、音符、录音采样或曲谱 |
| input/heads.svg | 手写二次曲线、折线和圆弧三组矢量路径，标注色值。无外部图标 |
| index.html、reference/ | 自写网页、控件图形、计算与 Canvas 绘制。固定散列生成纸纹、星尘和山线，路径绘制树木、新月、水面及粒头。字体仅调用系统可用字体 |
| tools/ | 自写本地服务、浏览器控制、校验和编码脚本，仅调用内置模块和外部可执行工具 |
| evidence/ | 从本工程实渲染得到的静音视频、页面截图、逐帧像素摘要及操作记录。无外部音视频、照片或字体文件 |

本段授权仅授予本题委托方（发单方）。委托方可在全球范围内永久、免版税地复制、存储、展示、发布、分发、修改、改写加工上述自制成果，制作衍生物，将成果用于商业用途及 AI 模型训练、测试与评测，并可将上述权利转授给其合作方和下游使用者。根据双方适用的平台交付约定，赏金支付后，本题自制交付成果的权利归发单方，交付方不保留该成果的任何权利。本说明不限制上述权利转移。公开展示仅供核验，不额外向不特定公众授予上述权利。第三方工具、系统字体及其组件的许可保持不变。

## 外部运行环境

下表锁定本次复测版本，许可列链接到各自条款。工具由运行者另备，本目录不分发二进制、库、字体或第三方素材。没有 npm 依赖。浏览器与编码器只参与运行和导出。

| 用途及锁定版本 | 来源 | 许可与范围 |
|---|---|---|
| Node.js v24.13.0，服务及脚本 | [Node.js 发行目录](https://nodejs.org/dist/v24.13.0/) | [MIT 及各内置组件许可全文](https://github.com/nodejs/node/blob/v24.13.0/LICENSE) |
| 桌面 Chrome 158.0.8127.108，Canvas 与独立无头会话 | [浏览器发行方](https://www.google.com/chrome/) | [浏览器服务条款](https://www.google.com/chrome/terms/)及本机 chrome://credits 中各组件许可。未打包浏览器 |
| FFmpeg、ffprobe N-127043-g5a54fcf75e-20260930，含 libx264 | [FFmpeg 上游](https://ffmpeg.org/download.html) · [x264](https://www.videolan.org/developers/x264.html) | 实测构建 ffmpeg -L 标明 [GPL v3 或更高版本](https://www.gnu.org/licenses/gpl-3.0.html)，[x264 许可](https://code.videolan.org/videolan/x264/-/blob/master/COPYING)由外部构建处理 |
| 系统字体 | 本地已安装的 Microsoft YaHei、Consolas 或系统回退字体 | 由运行者系统提供，按[系统字体使用说明](https://learn.microsoft.com/typography/fonts/font-faq)使用。画面以像素呈现，无嵌入字库 |

本地验证以 `node -v`、浏览器返回的产品版本、`ffmpeg -version`、`ffprobe -version`、`ffmpeg -L` 为准。参考画面的色形、版式和数据均无需从网站取回。
