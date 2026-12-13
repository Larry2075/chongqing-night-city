# 重庆山城的地形、道路与误差

2026 年 12 月 13 日更新。[看两江交汇](https://larry2075.github.io/chongqing-night-city/?explore=1&place=basin&light=dusk) · [沿半岛看山脊](https://larry2075.github.io/chongqing-night-city/?explore=1&place=relief&light=dusk) · [从嘉滨路看洪崖洞](https://larry2075.github.io/chongqing-night-city/?explore=1&place=river)

## 山势和河道是怎么定的

[渝中区自然地理](https://www.cqyz.gov.cn/zjyz/yzgk/zrdl/202302/t20230223_11646635.html)与[渝中区规划材料](https://www.cqyz.gov.cn/zwxx_229/gggs/202501/P020250124353352402531.pdf#page=4)描述了半岛中部的山脊和向东北降低的地势。建模保留这条主脊，以及山脊往两江下切的不对称坡面。观察两江交汇时，视线由东北朝西南，左侧是长江，右侧是嘉陵江。两侧江水颜色参考夏季影像，混色、雨雾和暮光是美术效果。

- 平面依据为 [OpenStreetMap](https://www.openstreetmap.org/copyright) 的 WGS84 岸线、道路和建筑轮廓。原点为东经 106.57512184239037°、北纬 29.5649409009097°，场景 X 向东、Y 向上、Z 向北。沿用旧数据的经纬度换算，显示与路程计算分别给 X、Z 乘 0.97267、0.99849，在本地范围内近似等比例。校正了原画面的水平镜像，地图、文字、镜头与左右操作同步。
- 地形源为 [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) 的 N29 E106 图幅，原始采样间距约 1 角秒。取像素中心，先剔除水面，再对建成区使用形态学开运算与局部低分位估计地面，植被密集的山脊少削减。高楼、林冠和桥面仍可能造成偏差。核心区以 10 个场景单位（约 28.6 米）采样，外围逐渐降采样，远山起伏来自同一模型。
- 两期 Sentinel-2 L2A 使用 [2026-07-21](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_48RXT_20260721_0_L2A) 和 [2026-11-28](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_48RXT_20261128_0_L2A) 的 48RXT 瓦片。绿光、红光、近红外各取 10 米分辨率的 760 × 840 像素，坐标为 UTM 48N（EPSG:32648）。红光与近红外提供植被指数，绿光与近红外帮助排除水面。三维场景只加载处理后的地形与覆盖信息。
- 水面是统一的 170 米场景基准，1 米为 0.35 个场景单位。此处没有把水尺、不同年代的地形、平台名称与地方工程高程做精确基准转换。江滩、水边台阶、桥梁净空与挡墙均为近似。此模型仅供视觉漫游。

### 同范围俯视图

[卫星与地形对照](https://larry2075.github.io/chongqing-night-city/terrain.html)为单独加载的静态页面。两张卫星图从上述日期的 TCI 真彩色产品裁出，范围为 UTM 48N 东坐标 650810–655290 米、北坐标 3270480–3273460 米。每张 448 × 298 像素，经 WebP 压缩。原始栅格没有打进游戏。

模型俯视图来自 2026 年 12 月 13 日的暮色场景。镜头朝下，按水面和投影格网北向对准同一区域。相机在场景坐标 (169.0332, 900, 122.5994)，垂直视场为 2 × atan(521.50 / 900)。楼顶与山坡仍受透视影响，三维模型的明暗和水色没有按冬季卫星图重新配色。

剖面由 `scripts/terrain-sections.mjs` 从实际场景的高度函数按不超过 8 米的间距采样，按水平距离绘制。平面与立面使用不同缩放。更新地形后 `npm run mesh` 同步生成剖面数据。如需更新两岸俯视截图或建筑覆盖缩略图，应按相同范围重拍或重新生成，并更换对应的文件名。全区水面统计使用下文的较大范围，区别于俯视图的局部展示。

### 水面轮廓对照

在核心区裁剪边框内，以每个像素中心判断其落在模型陆地还是水面。对每期卫星数据单独用 B03 − B08 > 100 DN 提取疑似水域，做一次十字形闭运算，保留大于 200 个像素的四连通区域。用水域交集除以并集（IoU），结果如下。

| Sentinel-2 日期 | 相交像素 | 并集像素 | 水域交并比 |
| --- | ---: | ---: | ---: |
| 2026-07-21 | 45,051 | 51,029 | 88.29% |
| 2026-11-28 | 48,921 | 53,452 | 91.52% |

[逐项统计与边界](./shore-audit.json)由地形脚本生成。影像也参与了地形处理，这项对照用于发现整体错位，不能用来声称独立测绘精度。水位、桥影、船只、浑水和岸边建筑阴影都会影响交并比。两期影像不提供楼高、地形高程或道路层级真值。

## 高差和地标

| 场景位置 | 依据与处理 |
| --- | --- |
| 洪崖洞与戴家巷 | [重庆市政府资料](https://www.cq.gov.cn/ywdt/jrcq/202603/t20260325_15564274.html)给出嘉滨路至沧白路约 40 米高差。模型以约 187 米、227 米作为两条路的工作标高，参考[戴家巷崖壁步道](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202204/t20220428_10666879.html)和[洪崖滴翠](https://dfz.cq.gov.cn/zqlswh/fjms_417821/202311/t20231102_12510878.html)表现之字梯、石壁与落水。具体梯级、落差位置与材质经过设计。 |
| 朝天门 | 参考[重庆市住房城乡建委](https://zfcxjw.cq.gov.cn/zwxx_166/zwyw/202512/t20251209_15221671.html)公开的 180 米滨江层和 196 米瓮城层。电梯入口和中间连廊按可通行空间接驳。 |
| 千厮门与东水门 | [两桥一隧资料](https://dfz.cq.gov.cn/zqlswh/rwby_417819/202406/t20240605_13267997.html)和 [OSM 隧道中心线](https://www.openstreetmap.org/way/804790930)约束走向。分别处理桥面、下层轨道、进洞坡道、洞口和山体。断面与纵坡为推算。黄花园大桥参考[桥梁资料](https://www.cbi360.net/hyjd/20161219/60407.html)。 |
| 长江索道 | 平面参照 OSM 的 [129498052](https://www.openstreetmap.org/way/129498052) 与 [1499802147](https://www.openstreetmap.org/way/1499802147)。[运营方](https://www.cqsuodao.com/)公布的 1,166 米为运营长度。模型包含站内进出段，站台工作标高约 267 米与 225 米，垂度、速度和停站时间为模拟。 |
| 解放碑 | [重庆市政府](https://www.cq.gov.cn/zjcq/cycq/jplyxl/dsy/dsjp/202608/t20260826_15982337.html)、[重庆市地方志办公室](https://dfz.cq.gov.cn/zqlswh/fjms_417821/202311/t20231102_12511619.html)与[碑址](https://www.openstreetmap.org/way/589752618)约束约 27.5 米高的八角碑体、题字和四面钟。按周围道路估计广场地面约 257.5 米。屏幕画面、室内、灯光、行人和花坛为场景设计。 |

核心区保留原建筑数据。4 处影像提取轮廓与实有道路或步道相交，跳过实体生成，编号见 [waterfront-model.js](https://github.com/Larry2075/chongqing-night-city/blob/main/src/waterfront-model.js)。索道沿线限制 15 栋估算楼高，另将 2 处站房处理成有开口的站台，见 [rope-route.js](https://github.com/Larry2075/chongqing-night-city/blob/main/src/rope-route.js)。建筑数量和历史调查时间分别见[地图核对记录](./geography-audit.json)。

核心区外由 Overture Maps 2026-11-18.0 的 56 个瓦片选出 13,100 个远景体量，用简化的有向包围盒近似轮廓。489 个有高度或层数记录，其余参考 [GHSL 2018 年建筑净高](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE)的 100 米网格，并按占地和长宽比调整。这一层主要用于远景天际线，不支持逐栋辨识。

## 驾驶和步行

6 条驾驶中心线按三维折线长度合计约 21.54 公里，10 个起点包含不同方向。相同路线反向行驶只统计一次。里程取整会有尾差。

| 路线 | 约长 | 体验 |
| --- | ---: | --- |
| 黄花园、江北城、千厮门、东水门 | 4,808 米 | 过嘉陵江、穿隧道、过长江 |
| 渝中半岛滨江路 | 5,162 米 | 由嘉滨路沿朝天门到长江滨江路 |
| 朝天门大桥 | 1,313 米 | 沿主桥面跨江 |
| 南滨路 | 5,343 米 | 从南岸看渝中半岛 |
| 北滨二路与接道 | 2,906 米 | 由桂花街一带接江北城路口 |
| 解放碑商圈 | 2,003 米 | 中华路、临江路、临江支路、八一路、邹容路、五一路环行 |

车辆可在已建模的路幅内操控，在江北城指定路口切换路线。商圈为游戏中设计的单向环线。车流、路口转向、路权与车道数量都有简化，不用于实际出行。下车时根据当前高度寻找可步行落点。高架、隧道和临江路重叠时优先选安全步行层，可能接驳到洞口或桥头。

## 重建与验证

常规开发只需要仓库内已处理的数据和 Node.js。修改地形或道路参数后按顺序执行以下命令，构建器会核对网格与输入文件的指纹。

```sh
npm ci
npm run mesh
node scripts/map-audit.mjs
npm run check
npm run check:corridor
npm run check:one-take
npm run check:landmarks
npm run build
```

只有需要从栅格与矢量源重新生成数据时才需要 Python 和联网。使用独立缓存目录，每个 Overture 版本单独存放。远端瓦片与下载地址由数据提供方管理，网页的正常运行不依赖这些接口。

```sh
cache="$(mktemp -d)"
python3 -m venv "$cache/venv"
. "$cache/venv/bin/activate"
python -m pip install numpy rasterio scipy pyproj 'shapely>=2' requests pmtiles mapbox-vector-tile
python scripts/prepare-relief.py "$cache/satellite"
python scripts/prepare-horizon.py "$cache/region"
npm run mesh
node scripts/map-audit.mjs
npm run check
npm run build
```

精细区与远山使用同一自适应三角网，在岸线、护坡、步道和道路处加密。网格共 167,857 个三角形，87 个分块。坐标与顶点索引采用整数编码，内部三角形复用相邻边。构建时解码核对，浏览时逐块展开，静态数据上传后回收 CPU 副本。采样量化精度和三角形密度不代表测量精度。各数据源的使用与修改声明见[来源与许可](../THIRD_PARTY_NOTICES.md)。
