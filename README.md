# 重庆街头

**[在线游玩](https://larry2075.github.io/chongqing-night-city/?v=20261214b)**　·　[晴天开上千厮门](https://larry2075.github.io/chongqing-night-city/?place=qian&sky=0)　·　[雨夜骑摩托](https://larry2075.github.io/chongqing-night-city/?place=hongya&bike=1&sky=2)　·　[离线 HTML](./重庆街头.html)

沿嘉滨路开到洪崖洞，停车去四楼吃碗小面，再上九楼看千厮门大桥。听到桥下有列车驶过，也可以按 **L**，从驾驶室看两江。

![嘉滨路夜雨，游戏实机画面](./工程/实机/嘉滨路夜雨.jpg)

## 选一条路出发

| [朝天门大桥 · 上层开车](https://larry2075.github.io/chongqing-night-city/?place=arch&sky=2) | [溉澜溪 · 走到高架下面](https://larry2075.github.io/chongqing-night-city/?place=gailan&sky=2) |
| --- | --- |
| ![朝天门大桥](./工程/实机/朝天门大桥.webp) | ![溉澜溪绿道](./工程/实机/溉澜溪绿道.webp) |
| [**北滨浅滩 · 离开公路**](https://larry2075.github.io/chongqing-night-city/?place=bank&sky=0) | [**重庆大剧院 · 拾级到观江台**](https://larry2075.github.io/chongqing-night-city/?place=theatre&sky=0) |
| ![北滨浅滩](./工程/实机/北滨浅滩.webp) | ![重庆大剧院](./工程/实机/重庆大剧院.webp) |
| [**千厮门 · 按 C 换到驾驶舱**](https://larry2075.github.io/chongqing-night-city/?place=qian&sky=0) | [**洪崖洞 · 九楼回廊看日落**](https://larry2075.github.io/chongqing-night-city/?place=gallery&sky=1) |
| ![驾驶舱](./工程/实机/千厮门驾驶舱.jpg) | ![九楼回廊](./工程/实机/九楼回廊.jpg) |

实机画面隐藏了操作界面。也可以从[朝天门大桥下层轨道](https://larry2075.github.io/chongqing-night-city/?rail=2&sky=0)、[科技馆广场](https://larry2075.github.io/chongqing-night-city/?place=science&sky=2)或[来福士水晶连廊](https://larry2075.github.io/chongqing-night-city/?place=crystal&sky=1)开始。

## 上手

| 键位 | 操作 |
| --- | --- |
| W A S D | 驾车、步行或驾驶快艇 |
| F、T | 停稳上下车、换车 |
| E | 接单、交付、乘坐、品尝或靠岸 |
| X、L | 越野选点、轨道区间 |
| C、鼠标拖动 | 换视角、环顾 |
| Shift、空格 | 加速或奔跑、手刹或跳跃 |
| M 或 Esc | 地图、任务、车库、设置 |
| N、R | 切换天气、脱困或重试 |

支持键鼠、触屏和标准手柄。低功耗设备可以在「设置 → 画质」选「省内存」。离线只需下载 [重庆街头.html](./重庆街头.html) 的原文件，约 2.73 MB，用支持 WebGL 2 的现代浏览器打开。进度保存在当前浏览器。

## 可玩范围

开放渝中半岛、江北嘴和南岸部分街区。18 条主路与连接线的三维中心线合计约 34.6 公里。可选 14 个驾车起点、34 个步行入口、2 个索道站、5 个码头和 4 段轨道，另有 22 项固定挑战和 41 处城市足迹。道路外的缓坡、江滩和开阔地可以自由驾驶，水深、陡坡、护栏和建筑会限制通行。

山势、河道和街区参考公开地理数据，楼高、坡度、建筑内部及交通规则有简化。用作游戏地图，不能用于现实导航。

[玩法与构建](./工程/README.md)　·　[桥梁与地标](./工程/docs/landmark-references.md)　·　[地形和卫星影像](./工程/docs/relief.md)　·　[街区参考](./工程/docs/streets.md)　·　[测试与内存](./工程/docs/verification.md)　·　[地图数据与许可](./工程/THIRD_PARTY_NOTICES.md)

## 本地构建与发布

使用 Node.js 24 在仓库根目录执行以下命令。改动道路轴线或地形输入后，在构建前执行 `npm run mesh`。

```sh
cd 工程
npm ci
npm run build
npm run check
```

更新源码时一并提交构建出的 `重庆街头.html`。推送到 `main` 时，GitHub Actions 校验游戏与内嵌数据，把该文件作为 `index.html` 发布到 GitHub Pages。网页和下载版使用同一个文件。
