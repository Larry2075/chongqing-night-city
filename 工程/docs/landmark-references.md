# 桥梁与核心地标

[返回玩法](../README.md)　·　[地形和误差](./relief.md)　·　[桥头、步道和街区](./streets.md)　·　[实机验证](./verification.md)

以 2026 年 12 月 14 日的游戏为准。影像用于核对桥位、江岸和体量。索距、塔形和桥墩主要依据设计资料。游戏按驾驶、步行和列车通行需要调整净空，不能据此推断真实工程尺寸。

## 朝天门长江大桥

- [ARCH’10 论文图 2](https://arch-bridges.fzu.edu.cn/__local/B/1F/9F/6C658C6089180FD531EED5F92C3_D789A559_7B1B6.pdf#page=2)给出 190 + 552 + 190 米的主桥布置。游戏将上弦、下弦、吊杆和横撑放在同一套 [70 个节间节点](../src/arch-plan.js)上。横梁与拱脚的形状参考[孟乙民等《重庆朝天门长江大桥工程设计创新要点》](https://sygc.com.cn/sygcen/article/pdf/2013S124#page=2)。主墩使用双肢、横梁和支座，桥墩与水上碰撞共用平面坐标。日常红色夜景参考[市城市管理局报道](https://cgj.cq.gov.cn/zwxx_173/bmdt/mtkd/202512/t20251217_15250813.html)。
- 沿[上层道路](https://www.openstreetmap.org/way/137405981)和[下层道路](https://www.openstreetmap.org/way/919616006)投影，对照了[两期 Sentinel-2](./relief.md)的真彩色影像。取 UTM 48N 东坐标 651980–653410 米、北坐标 3273910–3274510 米。结合上游一侧突出江面的亮部和主跨长度，将主墩的场景 X 从约 −48、157 调至 −19.80、178.18。十米像元不能分辨支座，坐标保留小数是为了复算。
- 两拱肋在游戏中相距约 37 米，刻意留宽，让上层车流、下层公路与环线、外挑步道和观光梯能分别通行。横撑、内外节点板、灯具、反光片、分缝和螺栓为近景演绎。[引桥改造资料](https://fzggw.cq.gov.cn/zwgk/zfxxgkml/sphzbaxx/202002/t20200212_5164589.html)和[对山隧道报道](https://www.cq.gov.cn/ywdt/jrcq/202406/t20240630_13335004.html)用于梳理两岸高差。游戏内可从五红路穿过对山隧道走下层，也能从上层分流至江溉大道。
- 弹子石一侧按[道路分支](https://www.openstreetmap.org/way/1537557907)和现有线形处理弯道、分流口和桥下两处回头弯。桥面、地面的高程分别计算，门架的支腿避开下层车道。详见[东引桥](../src/danzishi.js)和[通行检测](../scripts/check-bridges.mjs)。

## 千厮门与东水门

- [TYLin 项目说明](https://www.tylin.com/work/projects/twin-river-bridges)及[重庆市地方志办公室](https://dfz.cq.gov.cn/zqlswh/rwby_417819/202406/t20240605_13267997.html)用于确认单塔和双塔、中央索面及双层公轨结构。塔位参考 [千厮门](https://www.openstreetmap.org/way/1416554080)、[东水门西塔](https://www.openstreetmap.org/way/1499776091)和[东塔](https://www.openstreetmap.org/way/1499776092)。曲面双肢、顶部开口和锚箱参考[重庆桥梁景观导则图 5.10、5.11](https://zfcxjw.cq.gov.cn/zwxx_166/gsgg/202012/P020201225648564621192.pdf#page=26)。
- 千厮门采用 [10 对拉索](https://news.sina.com.cn/o/2015-04-21/061931740853.shtml)，游戏把首对索脚放在距塔 64 米处。东水门每塔 [9 对](https://www.10kn.com/dongshuimen-bridge/)，首对距塔 54.5 米。按桥面以上约 106 米和 [96.4 米](https://m.fx361.com/news/2016/1028/18671228.html)设置塔顶，沿桥面每 16 米布一组锚点。塔端竖向间距统一近似为 3.4 米。两座桥共 56 根拉索，每根使用独立方向的圆形套筒和带垫片的底座，套筒共用一份三维截面。
- [桁梁研究](https://doi.org/10.4028/www.scientific.net/AMM.405-408.3113)用于约束标准断面。两片主桁间距按 15 米、弦杆高差按 11.74 米建模。6 号线桥下轨道与下弦同步定位。详见[几何参数](../src/twin-plan.js)、[桥塔](../src/spindle.js)、[桁梁](../src/twin-truss.js)和[索座](../src/bridge-details.js)。
- 千厮门北端的[匝道分流](https://news.sina.com.cn/o/2015-04-29/081431774979.shtml)和[跨线关系](https://news.ifeng.com/c/7fppOh5c3t3)用于衔接引道和金沙门路。游戏在 [230585722](https://www.openstreetmap.org/way/230585722) 和 [464522015](https://www.openstreetmap.org/way/464522015) 处保留下穿通路，上方轨道洞口、桥面和人行绕道各有支承。东水门的渝中端按[南侧](https://www.openstreetmap.org/way/533423647)和[北侧](https://www.openstreetmap.org/way/533423652)道路拟合两条弯曲的合流段。

## 黄花园大桥与城市高架

黄花园以[连续刚构桥的截面变化](https://syzhaoln-stack.github.io/bridge-engineering-digital-textbook/interactive/girder-proportions-20261019/index.html)为参考。游戏按三段 250 米主跨布置四组江中桥墩，箱梁在支点附近加深，梁高由跨中的 4.3 米过渡到支点的 13.8 米。[梁底曲线](../src/haunch.js)与墩顶使用同一函数。

其他高架按道路层级、同一接头的坡度和下方道路位置[拟合桥面](../scripts/fit-flyovers.mjs)。先生成地形，再[排布支座](../scripts/seat-plan.mjs)。墩身从梁底延伸入脚下的地面，路口使用横梁跨过车道。脚本抽检上下层交叉口和桥下净空。支座位置和挡墙形式都是模拟。
## 朝天门广场和来福士

- [古渝雄关设计资料](https://www.cctc.cn/xwzx/qydt/2025/98916.shtml)和[市住房城乡建委报道](https://zfcxjw.cq.gov.cn/zwxx_166/zwyw/202512/t20251209_15221671_jlb.html)用于区分临水的 180 米层和上方的 196 米层。游戏下层采用一个约 7 米宽、12.8 米高的券洞，上方设置石碑。城门内部、照明、阶数及下到江滩的路线为场景设计。
- [凯德项目说明](https://www.capitaland.com/en/about-capitaland/newsroom/news-releases/international/2021/may/RCCQ-scores-hat-trick-at-the-2021-CTBUH-Awards.html)用于核对八栋塔楼和 300 米水晶连廊。[Safdie Architects](https://www.safdiearchitects.com/projects/raffles-city-chongqing)展示了连接广场与屋顶花园的室外大梯道、玻璃天窗和屋顶绿地。[Arup 结构说明](https://www.arup.com/en-us/projects/raffles-city-chongqing/)和[技术期刊](https://www.arup.com/globalassets/downloads/arup-journal/the-arup-journal-2021-issue-1.pdf#page=4)用于核对连廊主体桁架与支承关系。
- 游戏从码头引出步道，经过上层广场，沿八段大梯道登上花园。西端电梯通往可走的水晶连廊。建筑下方保留通车净空，塔座和连廊有各自的[支承与碰撞](../src/raffles-plan.js)。高空连桥、观景电梯、休息区、天窗和入口的尺寸为近似。

## 解放碑周边

- **环球金融中心**　[重庆市设计院](https://www.cqadi.com.cn/page/news-center/zhjz/20230516/524597.html)和[地图轮廓](https://www.openstreetmap.org/way/1314075403)用于定位民族路侧的塔楼。[照明设计资料](https://www.shonelighting.com/cn/case/chongqing-world-financial-center/)用于核对 339 米塔顶、折面塔冠和幕墙竖向灯带。观景层参考[会仙楼介绍](https://www.worthyland.com/index.php?c=article&id=1065)及[人民网重庆频道](https://cq.people.com.cn/n2/2020/0825/c367668-34248574.html)。游戏把可走的玻璃观景厅设在 74 楼，配有分档望远镜，层高及电梯行程时间为估算。
- **国泰艺术中心**　按[国泰主体](https://www.openstreetmap.org/way/412612156)和[广场周边](https://www.openstreetmap.org/way/815777216)定位。[中国建筑设计研究院](https://cadg.com.cn/cn/works/572/)、[建筑师项目说明](https://www.archiposition.com/items/20190703074424)、[落成报道](https://news.sina.com.cn/o/2012-09-29/033925278937.shtml)和[国泰广场设计资料](https://www.cqadi.com.cn/page/news-center/syjz/20221221/524612.html)用于核对红黑方杆的方向、架空剧场、西侧重庆美术馆入口和逐级上升的广场。各来源对杆件统计口径不同。游戏生成 32 层共 1,320 根方杆，走廊和展品为原创布置。
- **世贸天台 131**　按[世贸中心](https://www.openstreetmap.org/way/64902246)及[塔楼](https://www.openstreetmap.org/way/1430534886)区分裙楼和主体。[市政府报道](https://www.cq.gov.cn/ywdt/jrcq/202608/t20260831_16004063.html)与[渝中区政府资料](https://www.cqyz.gov.cn/zwgk_229/jytabl/rddbjy/202205/t20220519_10734638.html)用于复核天台、外挂观光梯和商业裙楼。按[建筑高度](https://www.skyscrapercenter.com/building/chongqing-world-trade-center/616)和[灯饰资料](https://www.xzzm.com/Cases/info/id/236.html)区分 262 米屋面和 283.1 米顶端。游戏简化了乘梯中转，能从街边入口直达天台。
- **洪崖洞**　沿用[洪崖洞与朝天门的原始核对](./hongya-chaotian-reference.md)中的实名招牌依据，补充回廊栏杆、木构斜撑、檐下托木、灯笼和屋瓦分缝。市集互动、楼层路径和外挑平台见[街区说明](./streets.md)。

## 重庆大剧院

按 [OSM 主体轮廓](https://www.openstreetmap.org/way/486221629)、[gmp 建筑设计](https://www.gmp.de/en/projects/472/chongqing-grand-theater)和 [sbp 结构资料](https://www.sbp.de/zh-hans/project/%E9%87%8D%E5%BA%86%E5%A4%A7%E5%89%A7%E9%99%A2/)核对双厅、连接空间和钢玻璃外壳。[游戏剖面](../src/theatre-plan.js)沿两厅长轴逐段改变檐口和屋脊，最高点按 64 米计算。夜景参考[市政府改造报道](https://www.cq.gov.cn/ywdt/jrcq/201909/t20190921_8635303.html)与[幕墙照明资料](https://www.cqciig.com/content/1338881496040333312/web/content_1338881496040333312.html)，沿玻璃分格呈现变化的色光。

玩家可由滨江步道上行到四号门外，走到观江台或坐下看桥。停车区可开车进出。游戏只开放外部平台、步道和临江休息区。厅内布局、节目和售票功能均未模拟。周边地形估算见[地形说明](./relief.md)。

## 重庆科技馆与明玉珍睿陵

- **重庆科技馆**　按 [OSM 关系 9817953](https://www.openstreetmap.org/relation/9817953) 区分两片轮廓。[科技馆介绍](https://www.cqkjg.cn/web/column/col5000337.html)和[重庆市设计院的项目图文](https://www.cqadi.com.cn/page/news-center/whcg/20230516/524473.html)用于核对扇形体量、幕墙、石材切缝、天窗和中庭。A 区采用 24 至 57 米的高度范围，坡向为推断。B 区玻璃主体按照片估为 24 米。门厅内的球体随视线变化，门廊和花池为场景设计。馆内展厅未开放。
- **明玉珍睿陵**　位置对照[市文物局名录](https://whlyw.cq.gov.cn/zwxx_221/bmdt/tzgg/202502/t20250220_14324640.html)和[建筑轮廓](https://www.openstreetmap.org/way/1379109699)。参考 [iChongqing 入口照片](https://www.ichongqing.info/2019/05/23/fantastic-museums-in-chongqing/)与[改扩建报道](https://www.sohu.com/a/524977185_120388781)做红墙、门匾、立柱、石栏和檐下彩绘。游戏只还原外景，窗格、台阶数量和殿顶高度均有简化。

| 两馆之间的广场 | 来福士连廊 |
| --- | --- |
| ![重庆科技馆](../实机/重庆科技馆.webp) | ![水晶连廊](../实机/水晶连廊.webp) |
