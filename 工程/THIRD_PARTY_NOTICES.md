# 来源与许可

- 部分镜头与插画渲染方法改编自 [Simcraft](https://github.com/dotslashsimran/simcraft)，Copyright (c) 2026 Simran Sachdeva，MIT；完整许可见 [LICENSE.simcraft](./LICENSE.simcraft)。
- [Three.js](https://github.com/mrdoob/three)，MIT；本地 HTML 包含完整许可，另见 [LICENSE.three](./LICENSE.three)。
- [fflate 0.8.2](https://github.com/101arrowz/fflate) 用于解压地形数据，随 Three.js 分发，许可见 [LICENSE.fflate](./LICENSE.fflate)。
- 建筑、道路与河岸数据：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 和 [Overture Maps](https://docs.overturemaps.org/attribution/#buildings)，ODbL；派生数据及来源说明保存在 data/。
- 卫星影像提取建筑轮廓：[Qian Shi et al.](https://zenodo.org/records/8174931)，CC BY 4.0，已做区域裁剪与场景坐标转换。
- 核心区建筑源自 Overture 2026-10-21.0，外围简化建筑源自 [Overture 2026-11-18.0](https://docs.overturemaps.org/attribution/#buildings)。地图派生数据依据 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，本工程附带[处理后的数据](./data/)和[构建脚本](./scripts/)。
- [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) 的裁剪、滤波和网格重建结果用于场景地形。produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) 的红光、绿光与近红外数据用于植被估计、河道辨识和水域对照。另有 2026 年 7 月 21 日和 11 月 28 日真彩色影像（TCI）的裁剪与压缩版本用于工程内岸线核对。Contains modified Copernicus Sentinel data (2026).
- [GHS-BUILT-H R2023A](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE)，Pesaresi, Martino & Politis, Panagiotis (2023)。© European Union, European Commission, Joint Research Centre (JRC)。2018 年 100 米网格建筑净高经重投影与体量调整，仅用于估计外围缺失的楼高。
- [CNBH-10 m](https://doi.org/10.5281/zenodo.7923866) © Wanben Wu，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用 2020 年重庆所在图幅，裁剪、重投影定位并计算邻域统计。[高度表](./data/height-review.js)保留了复核用数值，原图不随包分发。
- [Building Volume Panel of 106 Chinese Cities 2018–2023](https://doi.org/10.7910/DVN/3LTFEW)，Sebastiano Papini 等，Harvard Dataverse V4，[CC0](https://creativecommons.org/publicdomain/zero/1.0/)。重庆栅格取后三个年度的中位数，仅用于复核匿名建筑的估算高度。
- [Delaunator](https://github.com/mapbox/delaunator) 与 [robust-predicates](https://github.com/mourner/robust-predicates) 用于离线构建网格，无运行时依赖。地形制作和误差说明见 [docs/relief.md](./docs/relief.md)。

- 天空亮度来自 Greg Zaal 和 Jarod Guest 的 [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，按 [Poly Haven CC0](https://polyhaven.com/license) 使用。已降采样并转换为单通道亮度图，天空与天气由程序计算。
- 本地游戏使用随包的派生地理数据，额外的地标和街景依据见[实景参考](./docs/streets.md)。车流、玩法、人物、照明、招牌和摊位经过创作或简化。

单文件内可按 M 进入「设置 → 地图与素材来源」。
