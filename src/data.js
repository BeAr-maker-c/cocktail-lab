/*
 * Cocktail Lab · 材料与配方数据
 * ------------------------------------------------------------
 * 每种材料的数值都是「每 30 ml」的感官强度（0–10），
 * 由引擎按实际用量换算成整杯的浓度，再进入评分。
 *   sweet 甜感 / acid 酸感 / bitter 苦感 / aroma 香气强度 / body 口感重量
 */
(function (root) {
  'use strict';

  /* ============================= 材料 ============================= */

  const ING = {
    /* ---------- 基酒 ---------- */
    rum_white: {
      name: '白朗姆', en: 'White Rum', cat: 'spirit', abv: 40,
      sweet: 1.5, acid: 0, bitter: 0, aroma: 4.2, body: 2.8,
      fam: ['甘蔗'], tags: { 甘蔗: 3.0, 香草: 1.0, 柑橘: 0.6 },
      note: '甘蔗清甜、酒体轻，几乎不抢味，是最百搭的基酒'
    },
    rum_aged: {
      name: '陈年朗姆', en: 'Aged Rum', cat: 'spirit', abv: 40,
      sweet: 2.8, acid: 0, bitter: 0, aroma: 6.2, body: 4.8,
      fam: ['甘蔗', '木质'], tags: { 甘蔗: 2.8, 香草: 3.0, 焦糖: 2.2, 香料: 1.6 },
      note: '桶陈带来香草、焦糖和酯香，是热带风格的主角'
    },
    gin: {
      name: '金酒', en: 'Gin', cat: 'spirit', abv: 40,
      sweet: 0.6, acid: 0, bitter: 0.4, aroma: 6.4, body: 2.4,
      fam: ['草本', '柑橘'], tags: { 杜松: 4.2, 草本: 2.2, 柑橘皮: 1.8 },
      note: '杜松子为主，草本与柑橘皮支撑，干型、锋利'
    },
    vodka: {
      name: '伏特加', en: 'Vodka', cat: 'spirit', abv: 40,
      sweet: 0.4, acid: 0, bitter: 0, aroma: 1.4, body: 1.8,
      fam: ['中性'], tags: { 中性: 2.0 },
      note: '中性酒精，只提供力度，风味全靠其他材料'
    },
    bourbon: {
      name: '波本威士忌', en: 'Bourbon', cat: 'spirit', abv: 45,
      sweet: 2.6, acid: 0, bitter: 0.3, aroma: 6.6, body: 4.2,
      fam: ['木质', '香草'], tags: { 香草: 4.0, 焦糖: 3.0, 橡木: 2.2 },
      note: '玉米带来甜感，新桶给香草与焦糖，酒体饱满'
    },
    rye: {
      name: '黑麦威士忌', en: 'Rye Whiskey', cat: 'spirit', abv: 45,
      sweet: 1.6, acid: 0, bitter: 0.4, aroma: 6.2, body: 4.0,
      fam: ['辛香', '木质'], tags: { 辛香: 4.0, 橡木: 2.2, 焦糖: 1.2 },
      note: '比波本更干、更辛辣，适合需要「骨架感」的酒'
    },
    scotch: {
      name: '苏格兰威士忌', en: 'Scotch', cat: 'spirit', abv: 43,
      sweet: 1.6, acid: 0, bitter: 0.3, aroma: 5.4, body: 3.6,
      fam: ['谷物', '蜂蜜'], tags: { 谷物: 2.6, 蜂蜜: 2.2, 烟熏: 0.8 },
      note: '谷物与蜂蜜，轻微烟熏，比波本更收敛'
    },
    scotch_peat: {
      name: '泥煤威士忌', en: 'Peated Scotch', cat: 'spirit', abv: 46,
      sweet: 1.0, acid: 0, bitter: 0.3, aroma: 9.2, body: 4.2,
      fam: ['烟熏'], tags: { 烟熏: 6.0, 碘: 2.6, 泥煤: 4.0 },
      note: '酚类带来的烟熏、碘味，一点点就能改变整杯酒的走向'
    },
    tequila: {
      name: '龙舌兰', en: 'Tequila', cat: 'spirit', abv: 40,
      sweet: 1.0, acid: 0, bitter: 0.2, aroma: 5.2, body: 3.0,
      fam: ['植物'], tags: { 植物: 4.0, 泥土: 2.0, 柑橘: 0.8 },
      note: '青草与泥土的植物感，和青柠、盐是天然搭档'
    },
    cognac: {
      name: '干邑', en: 'Cognac', cat: 'spirit', abv: 40,
      sweet: 2.6, acid: 0, bitter: 0.2, aroma: 7.0, body: 4.0,
      fam: ['葡萄', '木质'], tags: { 葡萄: 3.2, 橡木: 2.8, 香草: 1.8 },
      note: '葡萄与橡木，圆润优雅，适合加一点橙香'
    },
    pisco: {
      name: '皮斯科', en: 'Pisco', cat: 'spirit', abv: 40,
      sweet: 2.0, acid: 0, bitter: 0, aroma: 7.2, body: 2.8,
      fam: ['花香', '葡萄'], tags: { 花香: 4.0, 葡萄: 3.0 },
      note: '麝香葡萄的花香，未陈年、轻盈'
    },

    /* ---------- 酸 ---------- */
    lime: {
      name: '青柠汁', en: 'Lime Juice', cat: 'acid', abv: 0,
      sweet: 0.5, acid: 9.5, bitter: 0, aroma: 4.4, body: 0.8,
      fam: ['柑橘'], tags: { 青柠: 5.0, 柑橘: 3.0 }, fresh: true,
      note: '酸度最尖锐，皮油香气清亮'
    },
    lemon: {
      name: '柠檬汁', en: 'Lemon Juice', cat: 'acid', abv: 0,
      sweet: 0.8, acid: 8.6, bitter: 0, aroma: 4.2, body: 0.8,
      fam: ['柑橘'], tags: { 柠檬: 5.0, 柑橘: 2.8 }, fresh: true,
      note: '比青柠柔和一点，酸感更圆'
    },
    grapefruit: {
      name: '西柚汁', en: 'Grapefruit Juice', cat: 'acid', abv: 0,
      sweet: 2.8, acid: 3.4, bitter: 1.6, aroma: 4.0, body: 1.4,
      fam: ['柑橘', '苦'], tags: { 西柚: 5.0, 苦: 1.8 }, fresh: true,
      max: 180,
      note: '酸里带一点柚皮的苦，适合配龙舌兰'
    },
    cranberry: {
      name: '蔓越莓汁', en: 'Cranberry Juice', cat: 'acid', abv: 0,
      sweet: 4.0, acid: 5.0, bitter: 0.4, aroma: 3.0, body: 1.6,
      fam: ['莓果'], tags: { 莓果: 5.0 },
      max: 180,
      note: '红色果香，酸中带涩，用量大了会发干'
    },
    tomato: {
      name: '番茄汁', en: 'Tomato Juice', cat: 'acid', abv: 0,
      sweet: 2.6, acid: 3.0, bitter: 0, aroma: 4.4, body: 2.8,
      fam: ['鲜味'], tags: { 番茄: 5.0, 鲜味: 4.0 },
      max: 180,
      note: '谷氨酸带来的鲜味，是咸鲜型鸡尾酒的基底'
    },
    pineapple: {
      name: '菠萝汁', en: 'Pineapple Juice', cat: 'acid', abv: 0,
      sweet: 5.0, acid: 4.0, bitter: 0, aroma: 4.2, body: 1.8,
      fam: ['热带'], tags: { 热带: 5.0, 菠萝: 4.0 },
      max: 180,
      note: '甜酸都强，泡沫多，热带风格的骨架'
    },

    /* ---------- 甜 ---------- */
    syrup: {
      name: '糖浆 1:1', en: 'Simple Syrup', cat: 'sweet', abv: 0,
      sweet: 9.0, acid: 0, bitter: 0, aroma: 0.5, body: 3.0,
      fam: ['甜'], tags: { 甜: 3.0 },
      note: '最中性的甜，只做平衡、不加风味'
    },
    honey_ginger: {
      name: '蜂蜜姜糖浆', en: 'Honey-Ginger', cat: 'sweet', abv: 0,
      sweet: 8.8, acid: 0, bitter: 0, aroma: 3.8, body: 3.0,
      fam: ['蜂蜜', '姜'], tags: { 蜂蜜: 4.0, 姜: 3.0, 辛辣: 1.4 },
      note: '蜂蜜的厚度加上鲜姜的辣，适合深色烈酒'
    },
    orgeat: {
      name: '杏仁糖浆', en: 'Orgeat', cat: 'sweet', abv: 0,
      sweet: 8.8, acid: 0, bitter: 0, aroma: 5.0, body: 3.2,
      fam: ['坚果'], tags: { 坚果: 5.0, 杏仁: 4.0 },
      note: '苯甲醛的杏仁香，热带风格的标志之一'
    },
    raspberry: {
      name: '覆盆子糖浆', en: 'Raspberry Syrup', cat: 'sweet', abv: 0,
      sweet: 8.4, acid: 0.8, bitter: 0, aroma: 4.0, body: 2.6,
      fam: ['莓果'], tags: { 莓果: 4.4 },
      note: '果香浓、甜度高，容易盖住酒体'
    },
    coconut_cream: {
      name: '椰浆', en: 'Coconut Cream', cat: 'sweet', abv: 0,
      sweet: 7.0, acid: 0, bitter: 0, aroma: 5.2, body: 7.0,
      fam: ['椰奶'], tags: { 椰: 5.0, 奶香: 3.6 }, creamy: true,
      note: '甜、厚、奶香重，遇强酸容易结絮'
    },
    cream: {
      name: '淡奶油', en: 'Cream', cat: 'sweet', abv: 0,
      sweet: 3.0, acid: 0, bitter: 0, aroma: 2.0, body: 8.2,
      fam: ['奶香'], tags: { 奶香: 5.0 }, creamy: true, dairy: true,
      note: '只提供质地和奶香，几乎不甜'
    },
    espresso: {
      name: '浓缩咖啡', en: 'Espresso', cat: 'sweet', abv: 0,
      sweet: 0.6, acid: 2.6, bitter: 6.2, aroma: 9.2, body: 2.8,
      fam: ['咖啡'], tags: { 咖啡: 6.0, 烘焙: 3.4 },
      note: '烘焙苦与酸同时存在，能撑起整杯的香气'
    },

    /* ---------- 加香酒 / 利口酒 ---------- */
    cointreau: {
      name: '君度橙酒', en: 'Cointreau', cat: 'modifier', abv: 40,
      sweet: 6.4, acid: 0, bitter: 0.3, aroma: 6.2, body: 2.8,
      fam: ['柑橘'], tags: { 橙皮: 5.0, 柑橘: 3.0 },
      note: '橙皮精油香，甜度高，常做「桥」连接基酒与酸'
    },
    vermouth_sweet: {
      name: '甜味美思', en: 'Sweet Vermouth', cat: 'modifier', abv: 16,
      sweet: 6.0, acid: 0.4, bitter: 3.0, aroma: 6.8, body: 2.8,
      fam: ['草本', '甜'], tags: { 草本: 4.0, 焦糖: 2.0, 苦艾: 1.8 },
      note: '草本加焦糖，甜中带苦，是搅拌型酒的黏合剂'
    },
    vermouth_dry: {
      name: '干味美思', en: 'Dry Vermouth', cat: 'modifier', abv: 15,
      sweet: 1.6, acid: 0.6, bitter: 3.2, aroma: 7.0, body: 1.8,
      fam: ['草本'], tags: { 草本: 4.2, 苦艾: 3.0, 矿物: 1.8 },
      note: '几乎不甜，苦艾与矿物感，给马天尼加层次'
    },
    campari: {
      name: '金巴利', en: 'Campari', cat: 'modifier', abv: 20.5,
      sweet: 6.2, acid: 0.4, bitter: 8.0, aroma: 7.0, body: 2.8,
      fam: ['苦'], tags: { 苦橙: 4.0, 大黄: 3.0, 龙胆: 4.0 },
      max: 60,
      note: '苦橙、大黄与龙胆，苦得很直接，甜度也不低'
    },
    aperol: {
      name: '阿佩罗', en: 'Aperol', cat: 'modifier', abv: 11,
      sweet: 7.2, acid: 0.6, bitter: 5.4, aroma: 6.0, body: 1.8,
      fam: ['苦', '柑橘'], tags: { 苦橙: 4.2, 大黄: 3.0 },
      max: 90,
      note: '比金巴利轻、甜，微苦带橙香'
    },
    amaro: {
      name: '阿玛罗', en: 'Amaro', cat: 'modifier', abv: 29,
      sweet: 5.0, acid: 0.2, bitter: 8.0, aroma: 7.2, body: 3.4,
      fam: ['苦', '草本'], tags: { 草本: 4.2, 苦: 4.0, 焦糖: 1.8 },
      note: '草本苦味复杂，用量一大就压住其他所有味道'
    },
    coffee_liqueur: {
      name: '咖啡利口酒', en: 'Coffee Liqueur', cat: 'modifier', abv: 20,
      sweet: 8.0, acid: 0, bitter: 4.0, aroma: 8.0, body: 3.0,
      fam: ['咖啡'], tags: { 咖啡: 6.0, 焦糖: 2.2 },
      note: '甜咖啡香，是浓缩咖啡马天尼的甜味来源'
    },
    cocoa: {
      name: '可可利口酒', en: 'Crème de Cacao', cat: 'modifier', abv: 24,
      sweet: 8.0, acid: 0, bitter: 3.0, aroma: 6.0, body: 3.0,
      fam: ['可可'], tags: { 可可: 5.0, 奶香: 1.2 },
      note: '可可香与甜，适合做甜点型鸡尾酒'
    },
    absinthe: {
      name: '苦艾酒', en: 'Absinthe', cat: 'modifier', abv: 68,
      sweet: 0.6, acid: 0, bitter: 2.0, aroma: 10, body: 2.0,
      fam: ['茴香'], tags: { 茴香: 6.0, 甘草: 3.0 },
      note: '茴香脑极强，通常只用来洗杯或滴几滴'
    },
    cherry: {
      name: '樱桃利口酒', en: 'Cherry Liqueur', cat: 'modifier', abv: 24,
      sweet: 8.2, acid: 0, bitter: 0.6, aroma: 5.0, body: 2.6,
      fam: ['樱桃'], tags: { 樱桃: 5.0, 杏仁: 1.8 },
      note: '甜樱桃与一点杏仁，适合做甜香收尾'
    },

    /* ---------- 苦精 ---------- */
    angostura: {
      name: '安高天娜苦精', en: 'Angostura Bitters', cat: 'bitter', abv: 44.7,
      sweet: 0.5, acid: 0, bitter: 9.0, aroma: 9.0, body: 0.6,
      unit: 'dash', mlPerUnit: 0.5, max: 8,
      fam: ['香料'], tags: { 丁香: 4.2, 肉桂: 3.0, 苦: 3.0 },
      note: '丁香与肉桂，两三滴就能把整杯酒的香气「提起来」'
    },
    peychaud: {
      name: '佩肖苦精', en: "Peychaud's Bitters", cat: 'bitter', abv: 35,
      sweet: 2.0, acid: 0.4, bitter: 7.0, aroma: 8.2, body: 0.6,
      unit: 'dash', mlPerUnit: 0.5, max: 8,
      fam: ['香料'], tags: { 樱桃: 3.0, 甘草: 3.0, 茴香: 2.0 },
      note: '樱桃与甘草，萨泽拉克的灵魂'
    },
    orange_bitters: {
      name: '橙味苦精', en: 'Orange Bitters', cat: 'bitter', abv: 40,
      sweet: 1.5, acid: 0, bitter: 7.0, aroma: 8.4, body: 0.6,
      unit: 'dash', mlPerUnit: 0.5, max: 8,
      fam: ['柑橘'], tags: { 橙皮: 5.0, 苦: 2.0 },
      note: '橙皮香为主的苦精，比安高天娜更轻快'
    },

    /* ---------- 气泡 / 稀释 ---------- */
    soda: {
      name: '苏打水', en: 'Soda Water', cat: 'mixer', abv: 0,
      sweet: 0, acid: 0, bitter: 0, aroma: 0, body: 0,
      fam: ['气泡'], tags: { 气泡: 3.0 }, carbonated: true,
      note: '只提供气泡和稀释，让酒变轻'
    },
    tonic: {
      name: '汤力水', en: 'Tonic Water', cat: 'mixer', abv: 0,
      sweet: 2.4, acid: 1.0, bitter: 3.4, aroma: 3.0, body: 0.4,
      fam: ['苦', '气泡'], tags: { 奎宁: 4.0, 气泡: 3.0 }, carbonated: true,
      note: '奎宁的苦是主角，自带甜味'
    },
    ginger_beer: {
      name: '姜汁啤酒', en: 'Ginger Beer', cat: 'mixer', abv: 0,
      sweet: 3.6, acid: 1.0, bitter: 1.4, aroma: 5.0, body: 0.6,
      fam: ['姜', '气泡'], tags: { 姜: 5.0, 辛辣: 2.0, 气泡: 2.0 }, carbonated: true,
      note: '姜的辛辣加上气泡，配伏特加和青柠'
    },
    prosecco: {
      name: '普罗塞克', en: 'Prosecco', cat: 'mixer', abv: 11,
      sweet: 2.4, acid: 2.6, bitter: 0.4, aroma: 5.0, body: 1.2,
      fam: ['葡萄', '气泡'], tags: { 葡萄: 3.0, 气泡: 3.0, 花香: 1.8 }, carbonated: true,
      note: '气泡酒的酸度能切开甜味，酒精度低'
    },
    worcestershire: {
      name: '伍斯特酱', en: 'Worcestershire', cat: 'mixer', abv: 0,
      sweet: 1.0, acid: 1.8, bitter: 2.0, aroma: 7.0, body: 0.6,
      unit: 'dash', mlPerUnit: 0.5, max: 8,
      fam: ['鲜味'], tags: { 鲜味: 4.0, 香料: 2.0 },
      note: '凤尾鱼与罗望子，咸鲜味的来源'
    },
    hot_sauce: {
      name: '辣椒酱', en: 'Hot Sauce', cat: 'mixer', abv: 0,
      sweet: 0.6, acid: 2.0, bitter: 1.0, aroma: 7.0, body: 0.4,
      unit: 'dash', mlPerUnit: 0.5, max: 8,
      fam: ['辛辣'], tags: { 辛辣: 5.0 },
      note: '辣味刺激三叉神经，让咸鲜型酒更立体'
    },
    salt: {
      name: '盐', en: 'Salt', cat: 'mixer', abv: 0,
      sweet: 0, acid: 0, bitter: 0, aroma: 0, body: 0,
      unit: 'pinch', mlPerUnit: 0.3, max: 4,
      fam: ['咸'], tags: { 咸: 4.0 },
      note: '一小撮盐能压苦、提果香'
    },
    mint: {
      name: '薄荷叶', en: 'Mint', cat: 'mixer', abv: 0,
      sweet: 0, acid: 0, bitter: 0.6, aroma: 6.5, body: 0.2,
      unit: 'leaf', mlPerUnit: 0.25, max: 16,
      fam: ['薄荷'], tags: { 薄荷: 5.0, 清凉: 3.0 },
      note: '拍打能释放香气，捣碎则会带出叶苦'
    },

    /* ---------- 质地 ---------- */
    egg_white: {
      name: '蛋清', en: 'Egg White', cat: 'texture', abv: 0,
      sweet: 0, acid: 0, bitter: 0, aroma: 0.2, body: 6.0,
      fam: ['质地'], tags: { 质地: 5.0 },
      note: '摇出细密泡沫，让酸型酒变得绵密、圆润'
    },

    /* ---------- 扩充：基酒 / 酸 / 甜 / 加香酒 ---------- */
    rum_dark: {
      name: '黑朗姆', en: 'Dark Rum', cat: 'spirit', abv: 40,
      sweet: 3.2, acid: 0, bitter: 0.2, aroma: 7.4, body: 4.8,
      fam: ['甘蔗'], tags: { 糖蜜: 4.0, 焦糖: 3.0, 香草: 2.0, 酯香: 1.6 },
      note: '糖蜜与焦糖味更重，适合深色、带气泡的长饮'
    },
    orange_juice: {
      name: '橙汁', en: 'Orange Juice', cat: 'acid', abv: 0,
      sweet: 3.4, acid: 2.2, bitter: 0.3, aroma: 3.6, body: 1.8,
      fam: ['柑橘'], tags: { 橙: 4.4, 柑橘: 2.6 }, fresh: true,
      max: 180,
      note: '酸度低、甜感高，主要提供果肉感和圆润度'
    },
    grenadine: {
      name: '石榴糖浆', en: 'Grenadine', cat: 'sweet', abv: 0,
      sweet: 9.2, acid: 0.8, bitter: 0, aroma: 2.0, body: 2.6,
      fam: ['甜'], tags: { 石榴: 4.0, 莓果: 1.2 },
      note: '甜度极高，主要用来调色和补一点红色果香'
    },
    peach_puree: {
      name: '白桃泥', en: 'Peach Purée', cat: 'sweet', abv: 0,
      sweet: 5.6, acid: 1.2, bitter: 0, aroma: 4.2, body: 3.2,
      fam: ['桃'], tags: { 白桃: 4.6, 花香: 1.8 },
      note: '果肉感强，和起泡酒搭配时要注意会压住气泡'
    },
    amaretto: {
      name: '杏仁利口酒', en: 'Amaretto', cat: 'modifier', abv: 28,
      sweet: 8.2, acid: 0, bitter: 0.5, aroma: 6.4, body: 3.0,
      fam: ['坚果'], tags: { 杏仁: 5.2, 坚果: 3.0, 香草: 1.6 },
      note: '杏仁与香草，甜度高，是教父和教母的核心'
    },
    maraschino: {
      name: '黑樱桃利口酒', en: 'Maraschino', cat: 'modifier', abv: 32,
      sweet: 6.4, acid: 0, bitter: 0.6, aroma: 7.2, body: 2.4,
      fam: ['樱桃'], tags: { 樱桃: 5.0, 杏仁: 1.8, 花香: 1.6 },
      note: '樱桃与杏仁，几毫升就能给老派烈酒加一层香气'
    },
    benedictine: {
      name: '本笃会', en: 'Bénédictine', cat: 'modifier', abv: 40,
      sweet: 6.8, acid: 0, bitter: 2.6, aroma: 8.4, body: 3.4,
      fam: ['草本'], tags: { 草本: 4.0, 蜂蜜: 3.2, 香料: 2.4 },
      note: '草本、蜂蜜与香料，用量很小但存在感很强'
    },
    creme_de_menthe: {
      name: '绿薄荷利口酒', en: 'Crème de Menthe', cat: 'modifier', abv: 24,
      sweet: 9.0, acid: 0, bitter: 0, aroma: 7.0, body: 2.2,
      fam: ['薄荷'], tags: { 薄荷: 6.0, 清凉: 3.4 },
      note: '薄荷与清凉感，甜得很直接，适合做餐后甜酒'
    },
    sherry_dry: {
      name: '干型雪莉', en: 'Dry Sherry', cat: 'modifier', abv: 15,
      sweet: 2.2, acid: 1.2, bitter: 1.0, aroma: 6.0, body: 2.6,
      fam: ['坚果'], tags: { 坚果: 3.4, 咸鲜: 2.2, 氧化: 2.0 },
      note: '坚果与咸鲜，低酒精度，能给烈酒型酒做出干爽的骨架'
    },
    cola: {"name":"可乐","en":"Cola","cat":"mixer","abv":0,"sweet":2.2,"acid":1.2,"bitter":0.8,"aroma":3.6,"body":0.4,"fam":["焦糖"],"tags":{"焦糖":3.4,"香草":2.2,"可乐":3},"carbonated":true,"note":"甜度高、带磷酸的干酸，只能直调"},
    mezcal: {"name":"梅斯卡尔","en":"Mezcal","cat":"spirit","abv":45,"sweet":1.2,"acid":0,"bitter":0.3,"aroma":8,"body":3.4,"fam":["烟熏"],"tags":{"烟熏":4.6,"龙舌兰":3,"泥土":2.2},"note":"龙舌兰的烟熏版，比龙舌兰更粗粝"},
    lillet_blanc: {"name":"利莱白","en":"Lillet Blanc","cat":"modifier","abv":17,"sweet":5,"acid":0.8,"bitter":1.6,"aroma":6,"body":2.4,"fam":["蜂蜜"],"tags":{"蜂蜜":3.4,"柑橘":2.6,"花香":2},"note":"蜂蜜与柑橘，低酒精，比干味美思柔"},
    chartreuse_green: {"name":"绿查特","en":"Green Chartreuse","cat":"modifier","abv":55,"sweet":6,"acid":0,"bitter":3,"aroma":10,"body":3,"fam":["草本"],"tags":{"草本":5,"薄荷":2.6,"蜂蜜":2.4},"note":"一百多种草本，香气极强，通常只放 15–20 ml"},
    cassis: {"name":"黑加仑利口酒","en":"Crème de Cassis","cat":"modifier","abv":15,"sweet":8.6,"acid":1,"bitter":0.2,"aroma":5.4,"body":2.8,"fam":["莓果"],"tags":{"黑加仑":4.6,"莓果":2.6},"note":"深色莓果，甜度高，几毫升就能盖住整杯"},
    passion_fruit: {"name":"百香果糖浆","en":"Passion Fruit Syrup","cat":"sweet","abv":0,"sweet":8,"acid":2.4,"bitter":0,"aroma":5.6,"body":2.2,"fam":["热带"],"tags":{"百香果":4.6,"热带":2.8},"note":"热带酸香，自带酸度，能省掉一部分柠檬"},
    st_germain: {"name":"接骨木花利口酒","en":"St-Germain","cat":"modifier","abv":20,"sweet":7.6,"acid":0,"bitter":0,"aroma":6.4,"body":2.2,"fam":["花香"],"tags":{"花香":4.6,"蜜甜":2.6,"梨":1.8},"note":"花香与蜜甜，给起泡酒加一层香水感"},

  };

  /* ============================= 手法 ============================= */

  const TECHS = {
    shake: {
      label: '摇匀', en: 'Shake', icon: '🍸', unit: '秒', min: 6, max: 20, def: 12,
      base: 0.13, rate: 0.006, temp: 2, aeration: 1,
      desc: '加冰猛摇，快速降温并打入空气'
    },
    stir: {
      label: '搅拌', en: 'Stir', icon: '🥄', unit: '秒', min: 15, max: 45, def: 30,
      base: 0.09, rate: 0.004, temp: 3, aeration: 0,
      desc: '加冰慢搅，只降温和稀释，不进气'
    },
    build: {
      label: '直调', en: 'Build', icon: '🧊', unit: '分钟', min: 1, max: 8, def: 3,
      base: 0.06, rate: 0.035, temp: 6, aeration: 0,
      desc: '杯中加冰直接兑，保住气泡'
    },
    muddle: {
      label: '捣压', en: 'Muddle', icon: '🌿', unit: '秒', min: 5, max: 20, def: 10,
      base: 0.12, rate: 0.006, temp: 2.5, aeration: 0.8,
      desc: '先轻压香草或水果，再摇或兑'
    },
    blend: {
      label: '搅打', en: 'Blend', icon: '🌪️', unit: '秒', min: 8, max: 25, def: 12,
      base: 0.26, rate: 0.004, temp: -1, aeration: 0.6,
      desc: '与碎冰一起打成冰沙，稀释最多'
    },
    layer: {
      label: '分层', en: 'Layer', icon: '🥂', unit: '秒', min: 0, max: 10, def: 3,
      base: 0.02, rate: 0.002, temp: 8, aeration: 0,
      desc: '靠密度差叠出层次，几乎不稀释'
    }
  };

  const ICE = {
    big: { label: '大块硬冰', factor: 0.78, tempAdj: 0.5, desc: '融化慢，稀释少' },
    cube: { label: '标准方冰', factor: 1.0, tempAdj: 0, desc: '最常用' },
    crushed: { label: '碎冰', factor: 1.18, tempAdj: -1.5, desc: '降温快，稀释多' }
  };

  const GLASSES = {
    coupe: { label: '碟形杯', cap: 150, short: 'coupe' },
    martini: { label: '马天尼杯', cap: 160, short: 'martini' },
    rocks: { label: '古典杯', cap: 300, short: 'rocks' },
    highball: { label: '高球杯', cap: 340, short: 'highball' },
    copper: { label: '铜杯', cap: 380, short: 'copper' },
    tiki: { label: '提基杯', cap: 400, short: 'tiki' },
    wine: { label: '葡萄酒杯', cap: 300, short: 'wine' }
  };

  const GARNISHES = {
    none: { label: '不加装饰', aroma: 0, note: '' },
    peel: { label: '柑橘皮油', aroma: 1.6, note: '挤皮油，香气在杯口' },
    herb: { label: '香草（薄荷）', aroma: 2.2, note: '拍打后插杯，闻香更凉' },
    olive: { label: '橄榄', aroma: 0.6, note: '咸鲜，压住酒的锐角' },
    cherry: { label: '酒渍樱桃', aroma: 0.5, note: '甜香点缀' },
    salt: { label: '盐边', aroma: 0.3, note: '咸味提果香、压苦' },
    chili: { label: '辣椒', aroma: 1.2, note: '一小片辣椒，辣味停在舌尖' },
    lime_wedge: { label: '青柠角', aroma: 1.4, note: '挤在杯口，酸香最直接' },
    orange_slice: { label: '橙片', aroma: 1.0, note: '橙皮油与果肉，苦甜型的标配' },
    cucumber: { label: '黄瓜片', aroma: 1.8, note: '清香，让长饮更凉' },
    celery: { label: '芹菜', aroma: 0.8, note: '咸鲜与纤维感，血腥玛丽的骨架' },
    coffee_bean: { label: '咖啡豆', aroma: 2.0, note: '三颗就够，闻香先于喝' },
    cocoa: { label: '可可粉', aroma: 1.2, note: '撒在泡沫上，苦香收尾' },
    cinnamon: { label: '肉桂棒', aroma: 1.6, note: '一圈肉桂香，配热带与甜香' },
    bitters_dot: { label: '苦精点', aroma: 1.8, note: '点在泡沫上，苦香开场' }
  };

  /* ============================= 经典配方 ============================= */

  const P = (id, name, en, family, items, extra) => Object.assign({
    id, name, en, family, items, tech: 'shake', time: 12, ice: 'cube',
    glass: 'coupe', garnish: 'none', dry: false, onIce: false
  }, extra || {});

  const PRESETS = [
    /* 酸型 */
    P('daiquiri', '得其利', 'Daiquiri', '酸型', [['rum_white', 60], ['lime', 25], ['syrup', 15]],
      { tech: 'shake', time: 12, glass: 'coupe', note: '朗姆 + 青柠 + 糖，酸型鸡尾酒的原型' }),
    P('whiskey_sour', '威士忌酸', 'Whiskey Sour', '酸型',
      [['bourbon', 60], ['lemon', 25], ['syrup', 15], ['egg_white', 15], ['angostura', 2]],
      { tech: 'shake', time: 14, glass: 'rocks', garnish: 'peel', dry: true, note: '蛋清让酸变得绵密' }),
    P('margarita', '玛格丽特', 'Margarita', '酸型', [['tequila', 50], ['cointreau', 20], ['lime', 20]],
      { tech: 'shake', time: 12, glass: 'coupe', garnish: 'salt', note: '盐边是配方的一部分，不只是装饰' }),
    P('sidecar', '边车', 'Sidecar', '酸型', [['cognac', 50], ['cointreau', 20], ['lemon', 20]],
      { tech: 'shake', time: 12, glass: 'coupe', note: '干邑的优雅遇上橙香' }),
    P('gimlet', '吉姆雷特', 'Gimlet', '酸型', [['gin', 60], ['lime', 20], ['syrup', 15]],
      { tech: 'shake', time: 12, glass: 'coupe', note: '杜松子与青柠，干净利落' }),
    P('pisco_sour', '皮斯科酸', 'Pisco Sour', '酸型',
      [['pisco', 60], ['lime', 25], ['syrup', 20], ['egg_white', 15], ['angostura', 3]],
      { tech: 'shake', time: 14, glass: 'coupe', dry: true, note: '花香 + 泡沫 + 苦精三点' }),
    P('cosmopolitan', '大都会', 'Cosmopolitan', '酸型',
      [['vodka', 40], ['cointreau', 15], ['cranberry', 30], ['lime', 15]],
      { tech: 'shake', time: 12, glass: 'coupe', garnish: 'peel', note: '伏特加只提供力度，风味来自蔓越莓和橙' }),
    P('penicillin', '盘尼西林', 'Penicillin', '酸型',
      [['scotch', 60], ['honey_ginger', 20], ['lemon', 20], ['scotch_peat', 7.5]],
      { tech: 'shake', time: 12, glass: 'rocks', garnish: 'peel', note: '泥煤浮层是这杯酒的签名' }),

    /* 烈酒型 */
    P('martini', '干马天尼', 'Dry Martini', '烈酒型', [['gin', 60], ['vermouth_dry', 10]],
      { tech: 'stir', time: 30, glass: 'martini', garnish: 'olive', note: '温度与稀释比配方更影响体验' }),
    P('manhattan', '曼哈顿', 'Manhattan', '烈酒型',
      [['rye', 60], ['vermouth_sweet', 20], ['angostura', 2]],
      { tech: 'stir', time: 30, glass: 'coupe', garnish: 'cherry', note: '黑麦的辛香 + 味美思的草本' }),
    P('negroni', '内格罗尼', 'Negroni', '烈酒型',
      [['gin', 30], ['campari', 30], ['vermouth_sweet', 30]],
      { tech: 'stir', time: 30, glass: 'rocks', garnish: 'peel', note: '1:1:1，苦甜平衡的教科书' }),
    P('old_fashioned', '古典', 'Old Fashioned', '烈酒型',
      [['bourbon', 60], ['syrup', 7.5], ['angostura', 3]],
      { tech: 'stir', time: 25, glass: 'rocks', garnish: 'peel', note: '糖只用来磨圆，不该喝出甜' }),
    P('boulevardier', '花花公子', 'Boulevardier', '烈酒型',
      [['bourbon', 45], ['campari', 30], ['vermouth_sweet', 30]],
      { tech: 'stir', time: 30, glass: 'rocks', garnish: 'peel', note: '内格罗尼的波本版本，更圆更甜' }),
    P('sazerac', '萨泽拉克', 'Sazerac', '烈酒型',
      [['rye', 60], ['absinthe', 5], ['syrup', 5], ['peychaud', 3]],
      { tech: 'stir', time: 25, glass: 'rocks', garnish: 'peel', note: '苦艾洗杯，茴香只在杯口' }),
    P('mint_julep', '薄荷朱丽普', 'Mint Julep', '烈酒型',
      [['bourbon', 60], ['syrup', 15], ['mint', 8]],
      { tech: 'muddle', time: 10, ice: 'crushed', glass: 'rocks', garnish: 'herb', note: '碎冰与薄荷，喝的是凉' }),

    /* 长饮 */
    P('gin_tonic', '金汤力', 'Gin & Tonic', '长饮',
      [['gin', 45], ['tonic', 120], ['lime', 10]],
      { tech: 'build', time: 3, glass: 'highball', garnish: 'peel', note: '奎宁的苦 + 气泡 + 杜松' }),
    P('mojito', '莫吉托', 'Mojito', '长饮',
      [['rum_white', 45], ['lime', 20], ['syrup', 15], ['mint', 8], ['soda', 60]],
      { tech: 'build', time: 3, glass: 'highball', garnish: 'herb', note: '薄荷要拍不要捣' }),
    P('moscow_mule', '莫斯科骡子', 'Moscow Mule', '长饮',
      [['vodka', 45], ['ginger_beer', 120], ['lime', 15]],
      { tech: 'build', time: 3, glass: 'copper', garnish: 'none', note: '姜汁啤酒是主角，伏特加只是载体' }),
    P('bloody_mary', '血腥玛丽', 'Bloody Mary', '长饮',
      [['vodka', 45], ['tomato', 90], ['lemon', 15], ['worcestershire', 3], ['hot_sauce', 2], ['salt', 1]],
      { tech: 'build', time: 3, glass: 'highball', garnish: 'none', note: '咸鲜型，鲜味来自番茄和伍斯特酱' }),
    P('aperol_spritz', '阿佩罗气泡', 'Aperol Spritz', '长饮',
      [['aperol', 60], ['prosecco', 90], ['soda', 30]],
      { tech: 'build', time: 2, glass: 'wine', garnish: 'peel', note: '3-2-1，微苦开胃' }),
    P('paloma', '帕洛玛', 'Paloma', '长饮',
      [['tequila', 45], ['grapefruit', 60], ['soda', 60], ['lime', 5]],
      { tech: 'build', time: 3, glass: 'highball', garnish: 'salt', note: '西柚的苦配龙舌兰' }),

    /* 甜香 */
    P('mai_tai', '迈泰', 'Mai Tai', '甜香',
      [['rum_aged', 60], ['cointreau', 15], ['orgeat', 15], ['lime', 25]],
      { tech: 'shake', time: 12, ice: 'crushed', glass: 'rocks', garnish: 'herb', note: '杏仁 + 陈年朗姆 + 青柠' }),
    P('espresso_martini', '浓缩咖啡马天尼', 'Espresso Martini', '甜香',
      [['vodka', 40], ['coffee_liqueur', 20], ['espresso', 30], ['syrup', 7.5]],
      { tech: 'shake', time: 16, glass: 'coupe', note: '摇出的泡沫是香气的载体' }),
    P("long_island", "长岛冰茶", "Long Island Iced Tea", "长饮",
      [["vodka",15],["gin",15],["rum_white",15],["tequila",15],["cointreau",15],["lemon",25],["syrup",15],["cola",30]],
      {"tech":"build","time":3,"ice":"cube","glass":"highball","garnish":"peel","dry":false,"note":"五种烈酒，可乐只负责颜色"}),
    P("cuba_libre", "自由古巴", "Cuba Libre", "长饮",
      [["rum_white",45],["cola",120],["lime",10]],
      {"tech":"build","time":3,"ice":"cube","glass":"highball","garnish":"peel","dry":false,"note":"青柠是灵魂，不加就只是朗姆兑可乐"}),
    P("pina_colada", "椰林飘香", "Piña Colada", "甜香",
      [["rum_white",50],["coconut_cream",30],["pineapple",90]],
      {"tech":"blend","time":10,"ice":"cube","glass":"tiki","garnish":"cherry","dry":false,"note":"椰浆多一分就腻，冰要打得够细"}),
    P("gin_fizz", "金菲士", "Gin Fizz", "长饮",
      [["gin",45],["lemon",20],["syrup",15],["soda",60]],
      {"tech":"build","time":3,"ice":"cube","glass":"highball","garnish":"none","dry":false,"note":"加蛋清就是银菲士，泡沫更绵密"}),
    P("martinez", "马丁内斯", "Martinez", "烈酒型",
      [["gin",45],["vermouth_sweet",30],["maraschino",10],["orange_bitters",2]],
      {"tech":"stir","time":30,"ice":"cube","glass":"coupe","garnish":"cherry","dry":false,"note":"马天尼的前身，比它甜、比曼哈顿轻"}),
    P("godfather", "教父", "Godfather", "烈酒型",
      [["scotch",50],["amaretto",20]],
      {"tech":"stir","time":25,"ice":"cube","glass":"rocks","garnish":"peel","dry":false,"note":"只有两样材料，基酒的选择决定一切"})
  ];

  /* 出杯后杯里是否留冰：留冰的酒会继续化水，需要单独算饮用窗口 */
  const ON_ICE = [
    'whiskey_sour',
    'penicillin',
    'negroni',
    'old_fashioned',
    'boulevardier',
    'mint_julep',
    'gin_tonic',
    'mojito',
    'moscow_mule',
    'bloody_mary',
    'aperol_spritz',
    'paloma',
    'mai_tai',
    'long_island',
    'cuba_libre',
    'godfather'
  ];
  PRESETS.forEach((p) => { p.onIce = ON_ICE.indexOf(p.id) >= 0; });

  /* ============================= 经典配方简介 ============================= */

  const INTROS = {
    daiquiri: "19 世纪末，美国工程师 Jennings Cox 在古巴圣地亚哥附近的 Daiquiri 铁矿工作，用当地朗姆兑青柠和糖招待客人，这杯酒后来就以矿区命名。它只有三样材料：白朗姆、青柠汁、糖浆，比例大约 6:2.5:1.5。做法是加冰猛摇十几秒，滤进预冷的碟形杯，不加装饰也成立。入口先是青柠的酸亮，中段是甘蔗的甜，收尾干净、带一点朗姆的酯香。正因为没有别的味道遮掩，基酒品质和酸甜平衡会立刻暴露，所以它被当作检验调酒师的第一道题。",
    whiskey_sour: "威士忌酸最早见于 19 世纪中期的美国酒吧，1862 年 Jerry Thomas 的《调酒师指南》里已经收录。基础是威士忌、柠檬汁和糖浆，20 世纪又加入蛋清，让口感从锋利变得绵密。做法是先把材料干摇出泡沫，再加冰摇到冰凉，最后滤入古典杯。喝起来是圆润的酸甜，中段有桶陈的香草和焦糖，泡沫把酸度包住，收尾带一点苦精的香料。它几乎不挑威士忌：波本更甜、黑麦更干，换基酒就是换一种性格。",
    margarita: "玛格丽特的起源有七八种说法，最流行的一版是 1938 年墨西哥蒂华纳的调酒师 Carlos Herrera 为一位叫 Margarita 的客人所调。配方是龙舌兰、橙皮利口酒和青柠汁，比例接近 2:1:1，杯口抹一圈盐。做法是摇匀后滤入碟形杯，盐边只做半圈，喝的时候可以选择带盐或不带盐。风味上咸味先压住苦，再托出龙舌兰的植物感和青柠的酸，橙皮利口酒把两者黏在一起。它和得其利同属酸型，但盐边让整杯酒多了一个维度，也是它比一般酸酒更耐喝的原因。",
    sidecar: "边车诞生于一战前后的巴黎和伦敦，名字据说来自一位常坐边三轮摩托来喝酒的军官。配方是干邑、君度橙酒和柠檬汁，经典比例有 2:1:1 和 3:2:1 两派，前者更酸、后者更甜。做法是加冰摇匀，滤入碟形杯，杯口可以做糖边也可以不做。干邑的葡萄与橡木打底，君度提供橙皮香，柠檬负责收住甜度，整体比威士忌酸更轻盈优雅。它是以白兰地为基酒的酸酒范本，也常被用来检验橙皮利口酒的品质。",
    gimlet: "吉姆雷特的名字来自英国皇家海军医务官 Gimlette 爵士，19 世纪末他把青柠汁和糖浆兑进金酒，让水手在海上也能喝到防坏血病的饮料。传统做法用的是一种叫 Rose's 的青柠糖浆，现在多用鲜榨青柠加糖浆。摇匀后滤入碟形杯，通常不加装饰，最多挤一点青柠皮油。风味非常直接：杜松子的松针气、青柠的酸、一点糖把边缘磨圆，酒体干净得像一把刀。它没有多余的层次，好坏全在金酒和酸甜比例上，是极简主义的代表。",
    pisco_sour: "皮斯科酸诞生于 1920 年代的利马，美国人 Victor Morris 在他的酒吧 Morris' Bar 里，把秘鲁的皮斯科白兰地做成了酸酒。配方是皮斯科、青柠汁、糖浆、蛋清，最后在泡沫上滴几滴安高天娜苦精。做法是干摇出泡沫再加冰摇，滤入碟形杯，苦精既是装饰也是香气。皮斯科用麝香葡萄酿造，带来明显的花香和葡萄甜，蛋清让口感变得绵密，酸度被泡沫托住。它现在是秘鲁的国饮，每年二月还有专门的皮斯科酸节。",
    cosmopolitan: "大都会在 1970 年代的美国已经出现，但真正定型是 1989 年纽约 Odeon 酒吧的 Toby Cecchini，他改用鲜榨青柠和君度，让这杯酒从甜腻的粉色饮料变成了干净的酸酒。配方是伏特加、君度、蔓越莓汁和青柠汁，比例大约 4:1.5:3:1.5。摇匀后滤入碟形杯，用橙皮或青柠皮做装饰。蔓越莓提供颜色、酸度和一点涩感，君度给橙香，伏特加只负责酒精度。90 年代《欲望都市》让它彻底出圈，也让它一度被误解成甜妹酒，其实做得好时相当利落。",
    penicillin: "盘尼西林是 2005 年纽约 Milk & Honey 的 Sam Ross 创作的，名字来自当时他听到的一首摇滚乐，也暗合药的意思。配方是苏格兰威士忌、蜂蜜姜糖浆、柠檬汁，最后在表面浮一层泥煤威士忌。做法是先把前三种加冰摇匀，滤入装有大冰块的古典杯，再用吧勺把泥煤威士忌缓缓铺在顶层。喝的时候第一口是烟熏，第二口才是姜的辛辣和蜂蜜的甜，柠檬把两者收在一起。它是 2000 年后少数被公认的现代经典，也带火了浮层这种处理方式。",
    martini: "干马天尼从 19 世纪的 Martinez 演变而来，最初金酒和味美思的比例是 1:1，两次世界大战之间越变越干，如今 6:1 甚至只洗杯都不稀奇。标准配方是金酒和干味美思，加冰搅拌 25 到 30 秒，滤入预冷的马天尼杯，用橄榄或柠檬皮装饰。它几乎不靠辅料，成败全在温度和稀释：够冷，香气才收得住；水加得刚好，酒体才不会咬人。风味是极干、锐利、带杜松子和草本的回味，橄榄提供咸鲜，柠檬皮提供柑橘香。关于它有无数的轶事——邱吉尔说倒味美思时看一眼瓶子就够了，海明威则要一杯 15:1 的版本。",
    manhattan: "曼哈顿诞生于 1870 年代的纽约，最流行的说法是给 Jennie Jerome（丘吉尔的母亲）的一场宴会所调，地点就在曼哈顿俱乐部。配方是黑麦威士忌、甜味美思和安高天娜苦精，比例常见 2:1，也有人做到 3:1。做法是加冰搅拌，滤入碟形杯，用酒渍樱桃装饰。黑麦的辛香和味美思的草本、焦糖叠在一起，甜而不腻，苦精把尾段收紧。它是最早一批只用烈酒和加香酒的鸡尾酒，也常被视作曼哈顿这座城市性格的液体版本：直接、体面、带一点锋利。",
    negroni: "1919 年的佛罗伦萨，Negroni 伯爵嫌美式鸡尾酒（金巴利、甜味美思、苏打）不够劲，让 Caffè Casoni 的调酒师把苏打换成金酒，于是有了这杯 1:1:1。配方是金酒、金巴利、甜味美思，加冰搅拌约 30 秒，滤入放了大冰块的古典杯，用橙皮做装饰。金巴利的苦橙和龙胆带来直接的苦，味美思的甜把它接住，金酒提供骨架和植物香。它苦得毫不掩饰，却因为甜与酒体的支撑而不干，是苦甜型最经典的样本。喜欢的人会说它像一面镜子：你放多少金酒，它就还你多少性格。",
    old_fashioned: "古典的做法比名字老得多——19 世纪初鸡尾酒的定义就是烈酒、糖、水、苦精四样，后来新派调酒流行，老派客人点单时会说给我一杯老式做法，这个名字才固定下来。配方是波本或黑麦、方糖（或糖浆）、安高天娜苦精，加冰搅拌，用橙皮装饰。关键在糖的用量：只用来磨圆烈酒的棱角，不该喝出明显的甜。风味是香草、焦糖、橡木和一点苦精的丁香，酒体厚实，越化越开。它是少即是多的代表，也是最考验基酒品质的一杯：酒不好，什么都藏不住。",
    boulevardier: "花花公子 1927 年出现在巴黎的 Harry's New York Bar，创作者 Erskine Gwynne 是当时一本叫《Boulevardier》的杂志创办人，酒因此得名。它的结构就是内格罗尼，只是把金酒换成波本，比例常见 1.5:1:1。做法是加冰搅拌，滤入古典杯，用橙皮装饰。波本的香草和甜桶味把金巴利的苦包住，苦甜之间多了一层焦糖，整体比原版更圆、更容易入口。它常被推荐给觉得内格罗尼太苦的人，也是理解基酒决定性格的最好例子：同样的苦味骨架，换一种酒就换一种气质。",
    sazerac: "萨泽拉克来自 1850 年代的新奥尔良，最初用干邑，后来因为根瘤蚜病和禁酒令改用了黑麦，是美国最早的本土鸡尾酒之一。做法很有仪式感：先用苦艾洗杯，把多余的倒掉，再用方糖、Peychaud's 苦精和黑麦搅拌，滤入杯中，挤柠檬皮油。杯里不加冰，所以它温度靠预冷、稀释靠搅拌，喝起来浓烈而干净。风味是茴香、甘草、樱桃和黑麦的辛香，苦艾只在杯口留一层香气。它被认为是把香气当材料的早期范例，也是新奥尔良酒文化的名片。",
    mint_julep: "薄荷朱丽普是美国南方的老配方，18 世纪末就在弗吉尼亚的种植园里出现，后来成了肯塔基德比马赛的官方饮品。配方是波本、糖、薄荷叶和碎冰，传统用银杯或锡杯装。做法是先把薄荷和糖轻轻压出香气，加波本和碎冰，反复搅拌到杯壁结霜，再补一束薄荷。喝的是凉：碎冰快速降温并稀释，薄荷的清凉压住酒精的冲，甜味让波本变得柔和。它看起来简单，其实很考验冰和手法——冰不够碎、杯不够冷，整杯就会散掉。",
    gin_tonic: "金汤力是 19 世纪英属印度的产物，驻扎的军人为了抗疟要喝奎宁水，太苦就兑进金酒、加糖和青柠，慢慢变成了日常饮品。配方是金酒、汤力水和青柠，比例从 1:2 到 1:4 都有，看想要的强度。做法是杯中加满冰，先倒金酒，再沿吧勺注入汤力水，最后挤青柠。奎宁的苦是骨架，碳酸把香气顶上来，金酒的杜松和青柠负责清爽。它的门槛很低，但做得好不好差别很大：冰不够、汤力水没气，整杯就会变得平淡发苦。",
    mojito: "莫吉托的前身是 16 世纪古巴的 El Draque——朗姆、青柠、糖和薄荷，据说和弗朗西斯·德雷克有关。现代版本是白朗姆、青柠汁、糖浆、薄荷和苏打水，做法是先把薄荷和糖轻压，加朗姆和青柠，再补碎冰和苏打。海明威在哈瓦那的 La Bodeguita del Medio 留下一句我的莫吉托在 Bodeguita，让它成了游客必点。风味是薄荷的清凉、青柠的酸、甘蔗的甜和气泡的刺激，夏天喝非常解渴。它的关键是薄荷只拍不捣——捣碎会带出叶苦，整杯就毁了。",
    moscow_mule: "莫斯科骡子是 1941 年洛杉矶的营销产物：伏特加商人 John Martin 和姜汁啤酒商 Jack Morgan 联手，把伏特加、姜啤和青柠凑成一杯，铜杯是它的标志。配方是伏特加、姜汁啤酒和青柠汁，做法是杯中加冰，依次倒入，最后挤青柠。姜汁啤酒的辛辣和碳酸是主角，伏特加只负责酒精和一点干净的底子。铜杯不只是好看——导热快，杯壁很快就凉，手握着也有分量。它简单、直接、不需要技巧，却因为姜和青柠的组合而格外解腻。",
    bloody_mary: "血腥玛丽的原型出现在 1920 年代的巴黎 Harry's Bar，当时叫桶装血，后来 Fernand Petiot 在纽约 St. Regis 把它改成伏特加加番茄汁和香料，才有了现在的样子。配方是伏特加、番茄汁、柠檬汁、伍斯特酱、辣酱、盐和胡椒，最后放一根芹菜。做法是杯中加冰直接兑，或者用两个杯子来回滚动混合，避免摇出泡沫。番茄提供鲜味和酒体，伍斯特酱带来凤尾鱼和罗望子的咸鲜，辣酱和芹菜负责辛辣与清香。它是少数咸鲜型鸡尾酒，也是公认的解酒饮料，配早午餐最合适。",
    aperol_spritz: "阿佩罗气泡是威尼斯 spritz 传统的现代版本：当地人把白葡萄酒兑苏打水，后来阿佩罗公司推广了 3:2:1 的配方。三份阿佩罗、两份普罗塞克、一份苏打水，杯中加满冰，最后放一片橙子。阿佩罗的苦橙和大黄带来微苦和橙香，普罗塞克提供酸度和气泡，苏打把它稀释到可以大口喝。酒精度只有 8% 左右，是典型的餐前酒，配橄榄、坚果和小食都合适。它的颜色是明亮的橙红，在露台上看一眼就觉得是夏天。",
    paloma: "帕洛玛是墨西哥最日常的龙舌兰喝法，1950 年代已经出现，但一直活在国际视野之外。配方是龙舌兰、西柚汁（或西柚汽水）、青柠汁和苏打水，杯口做盐边。做法是杯中加冰直接兑，最后放一片西柚。西柚的苦和酸把龙舌兰的泥土味收住，盐边让果香更明显，气泡负责清爽。它比玛格丽特更松弛，酒精度低、可以慢慢喝，是墨西哥人真正会点的国民鸡尾酒。如果你喜欢西柚的苦，它大概率比玛格丽特更合口味。",
    mai_tai: "迈泰是 1944 年奥克兰 Trader Vic's 的 Victor Bergeron 创作的，据说是给两位大溪地朋友调的，他们尝了一口说 Maita'i——大溪地语的好极了，名字就这么定下来了。配方是陈年朗姆、橙皮利口酒、杏仁糖浆和青柠汁，做法是加冰摇匀，滤入装有碎冰的古典杯，用薄荷和青柠装饰。陈年朗姆的香草和酯香打底，杏仁糖浆带来明显的坚果甜，青柠把甜度拉住。它是热带风格的代表，也是最容易做甜的一杯——杏仁糖浆多 5 毫升，整杯就腻了。这杯酒问世后，朗姆在奥克兰的进口量一度明显上涨。",
    espresso_martini: "浓缩咖啡马天尼是 1983 年伦敦的 Dick Bradsell 做的，据说一位年轻模特走进酒吧说要把他叫醒、然后再把他灌醉，他就用伏特加、咖啡利口酒和现萃浓缩咖啡调了这杯。配方是伏特加、咖啡利口酒、浓缩咖啡和一点糖浆，做法是加冰用力摇——摇出那层咖啡泡沫是关键。泡沫不只是好看，它承载了大部分香气，所以摇的时间要够、咖啡要新鲜。风味是烘焙的苦、咖啡的酸和糖的甜，酒体比看起来厚。它现在几乎是每家酒吧的必备，也是甜香型里少数不靠奶油和果汁的一杯。",
    long_island: "长岛冰茶诞生于 1970 年代的纽约长岛，最流行的说法是 Oak Beach Inn 的调酒师 Robert Butt 为了参加一场「用五种酒调一杯」的比赛而做的。配方是伏特加、金酒、白朗姆、龙舌兰和君度各 15 毫升，加柠檬汁、糖浆，最后用少量可乐补色。做法是加冰摇匀后滤入装满冰的高球杯，再补可乐，用柠檬皮装饰。它喝起来几乎像冰红茶，柑橘和糖把五种烈酒的酒精感完全盖住，这也是它最危险的地方。它被列为 IBA 经典，但各家比例差异很大，有的会再补一点苏打。",
    cuba_libre: "自由古巴出现在 1900 年前后的哈瓦那，当时古巴刚从西班牙独立，可口可乐也刚进入古巴，于是有人把朗姆、可乐和青柠混在一起，用「自由古巴」这个口号给酒命名。配方是白朗姆、可乐和青柠汁，做法是杯中加冰，先倒朗姆和青柠，再补可乐，轻轻搅一下。青柠是这杯酒的关键：没有它，只是朗姆兑可乐；有了它，酸度把可乐的甜切开，朗姆的甘蔗味才浮得出来。风味是焦糖、香草、青柠和气泡，酒精度不高，是热带地区最日常的喝法。它和威士忌可乐常被当成同一种东西，但青柠的有无决定了它是不是一杯鸡尾酒。",
    pina_colada: "椰林飘香来自 1950 年代的波多黎各，圣胡安 Caribe Hilton 的调酒师 Ramón Portas Mingot 在 1954 年做出了最早的版本，1978 年它被定为波多黎各的官方饮品。配方是白朗姆、椰浆和菠萝汁，做法是加碎冰一起打成冰沙，倒入提基杯或高球杯，用菠萝角和樱桃装饰。椰浆提供厚度和奶香，菠萝汁提供酸度和热带果香，朗姆在中间做支撑，整体甜而厚。它是最容易做甜的一杯：椰浆多一点就腻，菠萝汁不新鲜就发苦，冰打得不够细就会分层。喜欢清爽版的人会把椰浆减半、补一点青柠汁。",
    gin_fizz: "金菲士是 19 世纪末美国酒吧里的「菲士」家族成员，做法是在酸酒的基础上补苏打水，让口感变轻。配方是金酒、柠檬汁、糖浆和苏打水，做法是先把前三种加冰摇匀，滤入高球杯，再沿杯壁补满苏打，一般不装饰或只放一片柠檬。风味是柠檬的酸、糖的圆润和金酒的杜松子，气泡把香气顶上来，喝起来非常轻。如果在摇的时候加一个蛋清，它就成了银菲士（Silver Fizz），泡沫更绵密；加蛋黄则叫金菲士（Golden Fizz）。它考验的是气泡：苏打不够冰、倒得太猛，整杯就会泄气。",
    martinez: "马丁内斯被认为是马天尼的前身，1880 年代出现在加州，最初用老汤姆金酒、甜味美思和黑樱桃利口酒，再加一点苦精。配方是金酒、甜味美思、黑樱桃利口酒和橙味苦精，做法是加冰搅拌，滤入碟形杯，用酒渍樱桃装饰。甜味美思给草本和焦糖，黑樱桃利口酒给一层樱桃与杏仁的香气，苦精把尾段收紧，整体比马天尼甜、比曼哈顿轻。它是理解「加香酒比例」的最好样本：味美思多一点就偏甜，金酒多一点就回到马天尼的方向。现代版本常用伦敦干金酒，但老汤姆金酒的甜味其实更接近原始配方。",
    godfather: "教父是苏格兰威士忌和杏仁利口酒的组合，比例常见 2.5:1 到 1:1，1970 年代因为同名电影流行开来，但配方本身更早。配方是苏格兰威士忌和杏仁利口酒，做法是加冰搅拌后滤入古典杯，或者直接在杯中加冰兑，不加装饰或放一片橙皮。杏仁利口酒带来杏仁、香草和明显的甜，威士忌提供烟熏和谷物感，两者叠在一起是「甜而有骨架」的味道。它是最简单的餐后酒之一，材料只有两样，所以基酒的选择很关键：调和的苏格兰更顺，单一麦芽更有性格。如果换成伏特加，就是教母（Godmother）；换成波本，则更甜、更接近美国口味。"
  };

  const DATA = {
    ingredients: ING, presets: PRESETS, techs: TECHS,
    ice: ICE, glasses: GLASSES, garnishes: GARNISHES, intros: INTROS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.COCKTAIL_DATA = DATA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
