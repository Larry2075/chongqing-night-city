# 重庆街头的实景参考

坐标使用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 数据及本地网格。原点、基准水面、两期卫星影像、建筑高度来源与限制见[地形说明](./relief.md)。下表区分参考依据和游戏中的处理方式。网页图片用于观察，未用作游戏贴图。

## 街道和立体步行

- 嘉滨路、洪崖洞与戴家巷保留江边低层、临崖梯道和上层街面的关系。参考[重庆文旅集团](https://www.ccqctg.com/m/html/1356290314453135360/h5/content_1356290314453135360.html)和[渝中文旅资料](https://www.cqyz.gov.cn/zwgk_229/jytabl/rddbjy/202107/t20210702_9447691.html)，可以在滴翠瀑布、四楼市集、九楼回廊和十一楼城市阳台间步行。梯段、店铺、摊主、小吃和室内通道按游戏设计。
- 戴家巷的折返梯道和坡坎绿化参考[重庆市住房城乡建委](https://zfcxjw.cq.gov.cn/zjzj/tszj/scbd/202211/t20221128_11339975.html)及[市城市管理局](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202204/t20220413_10612998.html)。嘉滨路洪崖洞站参照[市政府步道介绍](https://wap.cq.gov.cn/ywdt/bmts/202205/t20220505_10681671.html)和 [OSM 站区 21479614](https://www.openstreetmap.org/relation/21479614)。站牌位于 [14246875723](https://www.openstreetmap.org/node/14246875723) 和 [14246875724](https://www.openstreetmap.org/node/14246875724) 附近。站棚、灯光和花池为场景设计，公交停靠时间为模拟。
- 魁星楼的楼上广场、连廊和下层入口参考[华龙网](https://h5.cqliving.com/info/detail/66266092.html?cid=66266092&cqxhlwdc=3f)及[渝中区政府](https://www.cqyz.gov.cn/zwgk_229/jytabl/rddbjy/202206/t20220622_10841270.html)。电梯位置、轿厢、可走层和视角做了适合游戏的调整。
- 千厮门大桥南端分流参考[重庆地理信息中心交通导向图报道](https://politics.people.com.cn/n/2015/0514/c70731-27000536.html)及 [OSM 引道](https://www.openstreetmap.org/way/345984422)。连接道路的来源编号在 [connectors.js](../data/connectors.js) 里。开放道路有边界，单行组织与现实可能不同。
- 江北嘴道路、绿地与观景平台参考[重庆市城市管理局滨江公园报道](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202204/t20220422_10646559.html)和[五江路等道路改造资料](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202206/t20220607_10782652.html)。南滨路护坡和步道参考[南岸区公开的项目资料](https://www.cqna.gov.cn/bm/qsthjj/zwgk_59968/zfxxgkml/jczwgk/zdxm/jsxmhpspqk/202207/P020220720364107120544.pdf)。
- 重庆国金中心的五栋塔楼和平台道路参照[设计单位王欧阳](https://www.wongtung.com/cn/projects/chongqing-ifs-2/)与 [OSM 建筑关系](https://www.openstreetmap.org/relation/17548510)。聚贤街的招牌及前场设计参考[江北区户外广告设置详细规划](https://www.cqjb.gov.cn/zwgk_190/zfxxgkml/ghjh/zxgh/202509/W020250911398352454312.pdf#page=9)。玻璃、灯光和门厅按视距绘制。
- 九号线溉澜溪站的曲线、高架段和站体范围参考 [OSM 站体](https://www.openstreetmap.org/way/1026750586)、[线路一](https://www.openstreetmap.org/way/1026750590)与[线路二](https://www.openstreetmap.org/way/1026750591)。列车、进站减速和停站节奏为模拟。公交蓝色涂装参考[重庆市政府报道](https://www.cq.gov.cn/ywdt/bmts/202208/t20220808_10984919.html)。

## 水路

参考[重庆市交通局资料](https://jtj.cq.gov.cn/zwgk_240/zfxxgkml/jytablgs/202307/W020230719395640017439.pdf#page=2)与五处公共地图要素，分别为[洪崖洞](https://www.openstreetmap.org/way/1430569103)、[朝天门](https://www.openstreetmap.org/way/534924938)、[江北嘴](https://www.openstreetmap.org/way/881898884)、[弹子石](https://www.openstreetmap.org/way/1314121095)和[南滨路](https://www.openstreetmap.org/way/881884544)。浮桥、快艇、航线和竞赛浮标专为游戏设置，河道采用固定参考水位。请勿用于实际航行。

## 实现

建筑轮廓、分块网格和运行时纹理均在本地处理。纹理编码参考 [BC7 模式说明](https://learn.microsoft.com/en-us/windows/win32/direct3d11/bc7-format-mode-reference)及 [RGTC 扩展](https://registry.khronos.org/webgl/extensions/EXT_texture_compression_rgtc/)。显卡不支持这些压缩格式时保留常规纹理路径。天空图、地图及依赖许可见[来源与许可](../THIRD_PARTY_NOTICES.md)。
