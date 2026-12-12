# 雨夜重庆 · 两江夜游

[打开在线城市](https://larry2075.github.io/chongqing-night-city/) · [直接自由探索](https://larry2075.github.io/chongqing-night-city/?explore=1)

基于 Three.js 的重庆雨夜虚拟城市，覆盖戴家巷、洪崖洞、朝天门、来福士与两江沿岸。包括 12 秒江岸夜景、自由行走与飞行、桥上车流及轨道交通，以及 105 秒一镜到底路线（朝天门大桥 → 东水门大桥 → 来福士水晶连廊 → 千厮门大桥与 6 号线 → 洪崖洞）。

## 操作

- 电脑：WASD 移动，拖动画面转头，滚轮缩放；飞行时空格上升、Q 下降。
- 手机：选择「自由探索」，按住方向按钮移动，单指拖动转头，双指或 ＋／− 缩放；横向滑动地标列表选地点。
- 「一镜到底 · 1:45」支持播放、暂停、拖动时间轴与章节定位。[洪崖洞近景](https://larry2075.github.io/chongqing-night-city/?flight=1&t=85)可直接从第 85 秒看起，网址中的 t 以秒计。

现代浏览器需支持 WebGL 2。手机默认降低渲染分辨率以控制 GPU 负载，保留完整城市与雨夜夜景。真实手机的流畅度取决于设备性能。场景依据地图和影像资料建模，普通楼高、部分坡面、门店外观和灯光仍有估算。地图与楼高的具体依据及估算范围见网页的「街景、建筑与地图依据」。

## 夜景渲染与内存

- 江面由反射相机采集同一场景的桥梁、岸灯和城市轮廓，水波影响倒影宽度。路面积水采用屏幕空间反射，画面外的物体可能缺少倒影。
- 重复构件共用几何体。路灯与店面照明写入一张静态光照图，手机使用较小的纹理和较少的反射采样。
- 发布时将地形划分成带索引的网格，坐标按万分之一场景单位量化、差分和压缩。构建会解码复核坐标误差、索引与三角面总数。开发模式直接使用原始坐标，评估内存和下载体积请使用构建后的预览。

## 开发与发布

```sh
npm ci
npm start
```

默认本地地址为 `http://127.0.0.1:8773/`。

```sh
npm run check
npm run check:corridor
npm run check:one-take
npm run check:landmarks
npm run build
PORT=8776 npm run preview
```

`dist/` 是可部署的静态网站，依赖与源代码打包为带内容哈希的文件。推送到 `main` 后，GitHub Actions 自动检查、构建并发布到 GitHub Pages；仓库 Settings → Pages 的 Source 使用 GitHub Actions。

此公开仓库由 Larry2075 管理，未授权其他协作者写入。公开访问意味着他人可以查看、Fork 或提交 Pull Request；这些操作不赋予对本仓库的直接写入权限。

本地视频成片、参考音频、音频虚拟环境及渲染缓存不属于网站发布包。

## 来源与许可

保留 Simcraft（MIT）与 Three.js（MIT）的许可；地图与地形数据来源见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) 及各数据文件中的说明。
