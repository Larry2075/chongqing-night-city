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

## 桥头、城墙和会馆

从「地图 → 步行」可以走以下路线。主跨的结构参考见[三桥与地标](./landmark-references.md)。标高和换乘时间按游戏估算，游戏里的出入口和开放范围不能用作实地出行指引。

- 东水门大桥在[渝中](https://www.openstreetmap.org/node/13448014958)和[南岸](https://www.openstreetmap.org/node/13451889408)各有一处乘梯点。井道和停层参考[市政府实景报道](https://www.cq.gov.cn/ywdt/tpxw/202211/t20221104_11265915.html)与[市规划自然资源局答复](https://ghzrzyj.cq.gov.cn/zwgk_186/jytablqk/202508/t20250805_14876960_wap.html)。游戏沿[景观步道](https://www.cqyz.gov.cn/zjyz/lyyz/lswh/tk/202110/t20211012_9797281.html)用楼梯衔接长滨路和观光梯，保留桥头下穿段，未逐台建模扶梯。
- 东水门按 [966988452](https://www.openstreetmap.org/way/966988452) 的位置重建，券洞宽、高、进深取[渝中区政府资料](https://www.cqyz.gov.cn/zjyz/lyyz/lswh/lsww/202210/t20221005_11164493.html)的 3.2、5 和 6.7 米。人行路线改走券洞。桥下的人行通道和上层车道各有独立的通行高度。
- 城墙一侧的[步道](https://www.openstreetmap.org/way/866088554)与[梯道](https://www.openstreetmap.org/way/866088555)在 [8072620704](https://www.openstreetmap.org/node/8072620704) 相交。游戏把梯道下端收在人行道边，上端设转身平台，沿临江石墙接入会馆门前。两处侧门、梯级数、灯具、石材、植物和花池为美术设计。规划背景见[渝中区基础设施规划](https://www.cqyz.gov.cn/zwgk_229/fdzdgknr/ghjh/zxgh/202207/t20220721_10942759.html)。
- 湖广会馆的门楼以[地图景点](https://www.openstreetmap.org/node/14067600701)为定位参考。院落、封火山墙和木构造型参考[重庆市文旅委](https://whlyw.cq.gov.cn/zjwl/yzq/cqwlzy/zqwwzy/202405/t20240507_13182428.html)、[市地方志办公室](https://dfz.cq.gov.cn/zqlswh/fjms_417821/202311/t20231102_12510896.html)和[厦门大学建筑与土木工程学院调研](https://archt.xmu.edu.cn/info/1161/19704.htm)。长墙随坡起伏，短墙采用弧顶或平直墙头。具体轮廓、对应院落、花窗、木廊和布灯为近似，未逐栋实测。[梯道与街巷坐标](../src/dong-plan.js)和[山墙轮廓](../src/fire-walls.js)可独立检查。
- 朝天门大桥的[两岸观光梯](https://admin.cq.gov.cn/ywdt/bmts/202304/t20230403_11842383.html)衔接大桥人行道、北滨路和弹子石。南岸走[复兴街桥头](https://www.openstreetmap.org/way/1381166544)，经过两处过街线到[桥下公园](https://www.openstreetmap.org/way/1177490191)。球场位置参照 [1380818545](https://www.openstreetmap.org/way/1380818545) 和 [1380818546](https://www.openstreetmap.org/way/1380818546)。地图将两块场地标为篮球场，游戏根据[市政府建成报道](https://admin.cq.gov.cn/ywdt/tpxw/202311/t20231101_12502233.html)与[公园介绍](https://www.cq.gov.cn/ywdt/bmts/202307/t20230707_12133312.html)按羽毛球场演绎，场线参考[羽毛球场地尺寸](https://www.cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/badminton)。跑道、座椅和运动人物按游玩需要布置。

## 解放碑地下环道

在「地图 → 驾车 → 洪崖洞」选「洪崖门入口」可从嘉滨路开入。游戏的[路网坐标](../data/ring-axes.js)保留 OSM 道路编号。[市住房城乡建委](https://zfcxjw.cq.gov.cn/zwxx_166/zwyw/202505/t20250506_14582134.html)和[渝中区政府](https://www.cqyz.gov.cn/bm_229/qgafj/zwxx_97154/dt/202604/t20260429_15643671.html)的材料用于核对出入口。游戏取四进三出，入口为洪崖门、临江门、储奇门、千厮门，出口为洪崖门、太平门、东水门。主环、石灰市绕行段、合流灯和引导带为适应驾驶做了简化。地下标高以避让地面和挡墙为约束，未按工程图逐段复原。

渝中地面街巷保留五一路、正阳街、筷子街、打铜街等局部连接。遇到建筑压路时先核对[道路中心线](https://www.openstreetmap.org/way/1413835644)，再裁剪冲突轮廓。路面和地下层单独判定车轮接触。详见[环道纵断面](../src/ring-plan.js)、[车辆判定](../src/ring-contact.js)和[过渡段测试](../scripts/check-ring.mjs)。

## 溉澜溪与九号线

- 从[两条高架线](https://www.openstreetmap.org/way/1026750590)沿[南端衔接段](https://www.openstreetmap.org/way/1026750588)和[另一股道](https://www.openstreetmap.org/way/1026750589)接入山体，北端按[洞段](https://www.openstreetmap.org/way/1027041540)收口。站内将两条轨道平顺接入直线站台。靠近南洞口时，江溉大道的游戏路线沿东侧车道绕开箱梁。桥墩、轨道梁和沿线屏障参考[工程资料](https://m.fx361.com/news/2022/1021/11232213.html)与[市生态环境局材料](https://sthjj.cq.gov.cn/ztzl_249/rdzl/hbdc/xxgk/202406/P020240613603642150172.pdf#page=12)。列车运行、开门和控制室为游戏设计。
- [水面](https://www.openstreetmap.org/way/809964487)对照两期 Sentinel-2 真彩色影像和[临近道路](https://www.openstreetmap.org/way/458576590)定位。[市城市管理局资料](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202211/t20221109_11278519.html)和[江北区公开材料](https://www.cqjb.gov.cn/IGI/upload/file/2022/12/02/20221202030126697uud.pdf#page=12)用于了解公园与泄水关系。游戏按[本地水面轮廓](../data/gailan-basin.js)单独生成岸坡，保持池面与两江水面分离。下站后的[步道](../data/creek-paths.js)、六处座椅、桥下植物及庭园照明沿游戏地形布置。

## 大剧院滨江段

[临江建筑](./landmark-references.md)与停车区一带重新分层。东侧园路参考 [1291766648](https://www.openstreetmap.org/way/1291766648)、[1291766651](https://www.openstreetmap.org/way/1291766651) 和 [1291766654](https://www.openstreetmap.org/way/1291766654)。[临江步桥](../src/theatre-approach.js)与台阶沿地势接入四号门。停车场出入口用两块斜面让车轮从主路进入车位区，斜面与碰撞共用顶点。江边码头的浮桥打开护栏缺口，两端楼梯、站牌与植物避让沿同一条步行线布置。

## 中央公园和科技馆

桂花街一侧的[长步道](https://www.openstreetmap.org/way/1263143548)接[两区之间的楼梯](https://www.openstreetmap.org/way/1263143543)和[东段](https://www.openstreetmap.org/way/1263143542)。园内对照[圆形广场](https://www.openstreetmap.org/way/1263143549)、[连接线](https://www.openstreetmap.org/way/1263143550)、[西侧小径](https://www.openstreetmap.org/way/1330375360)和[馆外弧线](https://www.openstreetmap.org/way/1416554068)。[园路坐标](../data/science-paths.js)保留 OSM 编号，编号为 0 的短路、引桥一侧的局部平移、坡度和楼梯级数由游戏拟合。

从桂花街下车，可步行到 A 区和 B 区之间。三段石阶有四处平台，扶手和踏面跟随同一条轴线。两处路沿补了短坡，顶面的三角形同时用于显示和角色落脚。[科技馆和睿陵外观依据](./landmark-references.md)另列。

## 朝天门隧道

嘉滨路和长滨路之间有[往嘉滨路](https://www.openstreetmap.org/way/59146740)和[往长滨路](https://www.openstreetmap.org/way/176330527)两条洞线。通行组织参考[市住房城乡建委答复](https://zfcxjw.cq.gov.cn/zwgk_166/zfxxgkmls/jytablqk/rdjy/202509/t20250901_14954692.html)。从洞内选地点时先沿本洞行至出口，再接地面路线。洞门、洞内坡度、拱顶、灯带和引桥依据本地地形与道路净空推算。游戏把它与解放碑地下环道分开处理。

## 千厮门北岸与江滩公园

在「步行」里选「江滩漫步道」可以直达。也可以从千厮门大桥北端下车，沿折返梯道到达公园。地面路线包括亲水步道、园路、林间小径和骑行道，地图在放大后以橙色标出骑行道。越野赛沿用既有的游戏路线，现实中的绿道不等同于机动车道。

- [公开地图线位](../data/park-paths.js)取自 [嘉陵江北岸](https://www.openstreetmap.org/#map=17/29.57045/106.57165)的 19 个 OSM 要素，按路面分为 20 段。使用[亲水步道](https://www.openstreetmap.org/way/923516026)、[衔接段](https://www.openstreetmap.org/way/1430301266)、[骑行道](https://www.openstreetmap.org/way/809715464)、[园路](https://www.openstreetmap.org/way/1211293842)等，部分只截取与已有栈道相连的区段。水平中心线合计约 3.04 公里，含多条并行路线。铺装按 146 条直线段在现有地表上着色，角色、轮胎和植被直接使用同一组三角面。四处栈道交叉口留出平台，栏杆、灯具和碰撞边界同步收口。
- 行走层次、岸线和植物参考[市城市管理局关于公园建设的报道](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202204/t20220422_10646559.html)和[市政府关于岸线治理的报道](https://www.cq.gov.cn/ywdt/jrcq/202510/t20251027_15112416.html)。模拟了蓝花楹、蒲苇、紫叶狼尾草和水边砾石。座椅、照明、步道宽度、标高和坡度是游戏设计，不能据此推断真实设施位置、水位或可达性。
- 另查看[两期卫星影像](./relief.md)的 UTM 48N 窗口，东坐标 651260–653290 米、北坐标 3271790–3272880 米。公园边缘的四个无名轮廓原先按邻近建筑推算，其中两栋估高 108.9 米、两栋估高 39.6 米。沿用[楼高复核](./relief.md)的三像素边缘，两份模型读到的最高值分别为 5.9 米和 25.7 米。结合其靠近低滩步道的位置，保留轮廓，暂按 6.6 米的低层体量处理。四处的取样值单列于[水岸估高表](../data/waterfront-survey.js)，独立于批量调整的 87 处。小型建筑的真实层数无法从 10 米像元确定。

## 水路

参考[重庆市交通局资料](https://jtj.cq.gov.cn/zwgk_240/zfxxgkml/jytablgs/202307/W020230719395640017439.pdf#page=2)与五处公共地图要素，分别为[洪崖洞](https://www.openstreetmap.org/way/1430569103)、[朝天门](https://www.openstreetmap.org/way/534924938)、[江北嘴](https://www.openstreetmap.org/way/881898884)、[弹子石](https://www.openstreetmap.org/way/1314121095)和[南滨路](https://www.openstreetmap.org/way/881884544)。浮桥、快艇、航线和竞赛浮标专为游戏设置，河道采用固定参考水位。请勿用于实际航行。

## 实现

建筑轮廓、分块网格和运行时纹理均在本地处理。纹理编码参考 [BC7 模式说明](https://learn.microsoft.com/en-us/windows/win32/direct3d11/bc7-format-mode-reference)及 [RGTC 扩展](https://registry.khronos.org/webgl/extensions/EXT_texture_compression_rgtc/)。显卡不支持这些压缩格式时保留常规纹理路径。天空图、地图及依赖许可见[来源与许可](../THIRD_PARTY_NOTICES.md)。
