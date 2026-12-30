// 装備アイコンの絵：お守り（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 火種の紐（コモン）
    ['.....nnnnnn.....', '....n......n....', '...n........n...', '...n........n...', '....n......n....', '.....n....n.....', '......n..n......', '.......NN.......',
      '......oooo......', '.....ommddo.....', '....omeyyedo....', '....omeyyedo....', '.....ommddo.....', '......oooo......', '................', '................'],
    // 火2 赤い小袋（コモン）
    ['................', '................', '................', '.....o.oo.o.....', '.....ollmmo.....', '......omdo......', '....nnNnnNnn....', '....nolmdmon....',
      '....olmmddmo....', '...olmmmdddmo...', '...olmmyyddmo...', '...olmmmdddmo...', '...ommmmddddo...', '....oooooooo....', '................', '................'],
    // 火3 ともし火（コモン）
    ['......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '.......oo.......', '......omo.......', '......omo..o....',
      '.....omeo.omo...', '....omeeoomo....', '....omeyemmo....', '....omeyyemo....', '....omeyyemo....', '.....omeemo.....', '......oooo......', '................'],
    // 火4 炎の勾玉（レア）
    ['.......nn.......', '......n..n......', '......n..n......', '.......nn.......', '.....oooooo.....', '....ollllmmo....', '...ollo..ommo...', '...olmo..ommo...',
      '...olmmoommdo...', '....ommmmmddo...', '.....oooemddo...', '.......oeydo....', '......oeyeo.....', '.....oyeoo......', '.....ooo........', '................'],
    // 火5 溶岩のかけら（レア）
    ['.......nn.......', '......n..n......', '......n..n......', '.......nn.......', '......TTT.......', '.....TzzTT......', '....TzzezzT.....', '....TzeezzzT....',
      '...TzzezzezT....', '...TzzeyzeeT....', '...TzeyezezT....', '....TzyezzT.....', '....TzezzT......', '.....TzeT.......', '......TT........', '................'],
    // 火6 火の鳥の羽根（レア）
    ['.......nn.......', '......n..n......', '.......nn.......', '.......YY.......', '......omyo......', '.....omyemo.....', '.....omyemo.....', '....omeyemo.....',
      '....omeymo......', '....omyemo......', '....omyemo......', '.....omyemo.....', '.....oeyyeo.....', '......oeywyo....', '.......oeyyo....', '........ooo.....'],
    // 火7 太陽のメダル（エピック）
    ['......mmdd......', '.....m....d.....', '......m..d......', '.......YY.......', '.......yy.......', '...y...yy...y...', '....y.yyyy.y....', '.....yyeeyy.....',
      '....yyeeeeyy....', '..yyyeewweeyyy..', '..yyyeewweeyyy..', '....yyeeeeyy....', '.....yyeeyy.....', '....y.yyyy.y....', '...y...yy...y...', '.......yy.......'],
    // 火8 火のランタン（エピック）
    ['................', '......zSSz......', '.....S....S.....', '.....S....S.....', '......YYYY......', '....YyyyyyyY....', '..YyyyyyyyyyyY..', '...YRRRRRRRRY...',
      '...YRRReeRRRY...', '...YRReeeeRRY...', '...YRReyyeRRY...', '...YRReyyeRRY...', '...YRReeeeRRY...', '...YyyyyyyyyY...', '..YyyyyyyyyyyY..', '................'],
    // 火9 竜の爪飾り（エピック）
    ['..S..........S..', '..s..........s..', '...S........S...', '....s......s....', '.....S....S.....', '......yyyy......', '.....yyrryy.....', '.....yyyyyy.....',
      '......owwso.....', '......owsso.....', '.......owso.....', '.......owsso....', '........owso....', '.........oso....', '..........oe....', '...........e....'],
    // 火10 竜眼の護符（レジェンダリー）
    ['................', '..y..........y..', '..yY........Yy..', '...yY.yyyy.Yy...', '...yyyyyyyyyy...', '..yyeeeeeeeeyy..', '.yyeeyyooyyeeyy.', '.yeeywyooywyeey.',
      '.yyeeyyooyyeeyy.', '..yyeeeeeeeeyy..', '...yyyyyyyyyy...', '....yYrrrrYy....', '.....YrrrrY.....', '......yyyy......', '.......ee.......', '................'],
    // 火11 炎の数珠（レジェンダリー）
    ['.....ymyydy.....', '....m......d....', '...y........y...', '...m........d...', '...y........y...', '...m........d...', '....y......y....', '.....my..yd.....',
      '......yyyy......', '.....YyeeyY.....', '.....YyeeyY.....', '......yyyy......', '......mmdd......', '.....mlmdmd.....', '.....mlmdmd.....', '.....m.md.d.....'],
    // 火12 炎の王冠飾り（レジェンダリー）
    ['................', '.......yy.......', '......y..y......', '.e..e..yy..e..e.', '.y..y..ee..y..y.', '.ye.ye.yy.ey.ey.', '.yy.yyeyyeyy.yy.', '.yyeyyyyyyyyeyy.',
      '.yyyyyyyyyyyyyy.', '.YryyyrrrryyyrY.', '.YyyyyrrrryyyyY.', '.YYYYYYYYYYYYYY.', '..m..m.md.d..d..', '.......md.......', '................', '................'],
    // 火13 業火の心臓（ユニーク）
    ['...e...yy...e...', '..ey..yeey..ye..', '..eye.yeey.eye..', '.eyyeyyyyyyeyye.', '.eyyyyywwyyyyye.', 'Y.oooooooooooo.Y', 'YyolllmmddmmmoyY', '.YolwlmmddmwmoY.',
      '.yolllmmddmmmoy.', '.YyolmmmdddmoyY.', '..YolmmddddmoY..', '..yyolmdddmoyy..', '...YyomdddoyY...', '....YyoddoyY....', '.....YyooyY.....', '......YYYY......'],
    // 火14 鳳凰の大護符（ユニーク）
    ['e..............e', 'ye....oooo....ey', 'eye..owmdwo..eye', 'eyye.omyydo.eyye', '.eyyeomlmdoeyye.', '.eeyyymlmdyyyee.', '..emyymlmdyyde..', '..oemmmlmdddeo..',
      '...oemmlmddeo...', '....oomlmdoo....', '.....omlmdo.....', '...e..omdo..e...', '..ey.eoyyoe.ye..', '.ey..eyeeye..ye.', '.e..ey.ee.ye..e.', '....e......e....'],
    // 火15 太陽王の首飾り（ユニーク）
    ['yY............Yy', 'yyY..........Yyy', '.yyY........Yyy.', '.ryyY......Yyyr.', '..yyyY....Yyyy..', '..eyyyYYYYyyye..', '..e.ryyyyyyr.e..', '.....yyyyyy.....',
      '....e.yyyy.e....', '....e.oooo.e....', '.....ollmmo.....', '....ollmdmmo....', '....olwmdwmo....', '....olmmddmo....', '.....olmdmo.....', '......oooo......'],
  ],
  water: [
    // 水1 しずくの紐（コモン）
    ['.....nnnnnn.....', '....n......n....', '...n........n...', '...n........n...', '....n......n....', '.....n....n.....', '......n..n......', '.......NN.......',
      '.......oo.......', '......olmo......', '.....ollmmo.....', '....ollmdmmo....', '....ollmdmmo....', '.....ommddo.....', '......oooo......', '................'],
    // 水2 小さな貝（コモン）
    ['................', '................', '......nnnn......', '.....n....n.....', '......n..n......', '.......NN.......', '......oooo......', '.....olmdmo.....',
      '....olmlmdmo....', '...olmlmdmdmo...', '...olmlmdmdmo...', '...omdmdddddo...', '...o.o.oo.o.o...', '................', '................', '................'],
    // 水3 水の小瓶（コモン）
    ['................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '......nNNn......', '......ssss......', '......s..s......',
      '.....ss..ss.....', '....s......s....', '....smmmddds....', '....slmmddms....', '....slmmddms....', '....smmmddds....', '.....ssssss.....', '................'],
    // 水4 波の勾玉（レア）
    ['.......nn.......', '......n..n......', '......n..n......', '.......nn.......', '.....oooooo.....', '....olllmmmo....', '...olmo..omlo...', '...olmo..ommo...',
      '...olmmoommmo...', '...olmmmmmmo....', '...olmmdooo.....', '...oliwdo.......', '....oiwwio..w...', '.....ooiwwo.....', '.......ooo......', '................'],
    // 水5 氷の結晶（レア）
    ['......nnnn......', '.....n....n.....', '......n..n......', '.......ww.......', '...i..iwwi..i...', '....i..ww..i....', '.....i.ww.i.....', '...i..iwwi..i...',
      '..wwwwwmdwwwww..', '..wwwwwmdwwwww..', '...i..iwwi..i...', '.....i.ww.i.....', '....i..ww..i....', '...i..iwwi..i...', '.......ww.......', '................'],
    // 水6 三叉の飾り（レア）
    ['......nnnn......', '......n..n......', '.......NN.......', '....l..lm..m....', '...lll.lm.mmm...', '....l..lm..m....', '....l..lm..m....', '....lmmlmddm....',
      '......yyyy......', '.......lm.......', '.......lm.......', '.......lm.......', '.......lm.......', '......yyyy......', '.......cc.......', '................'],
    // 水7 巻貝の首飾り（エピック）
    ['..s..........s..', '..z..........z..', '...s........s...', '....z......z....', '.....s....s.....', '......zyyz......', '.....oooooo.....', '....ollllllo....',
      '...olmmooomlo...', '...olmowwomloo..', '...olmowmomlwwo.', '...olmoommmlwwo.', '...ollmmmmllwo..', '....olllllwwo...', '.....oooooo.....', '................'],
    // 水8 氷柱の房（エピック）
    ['.......ss.......', '......s..s......', '.......ss.......', '.zSSSSSlmSSSSSz.', '.SsssssmdsssssS.', '.ic.ic.ww.ci.ci.', '.ic.ic.ww.ci.ci.', '..c.ic.ww.ci.c..',
      '....ic.ww.ci....', '....ic.ww.ci....', '.....c.ww.c.....', '.......ww.......', '.......ww.......', '.......ii.......', '.......cc.......', '................'],
    // 水9 泡の数珠（エピック）
    ['................', '.ii..........ii.', '.iw..........wi.', '..mm........dd..', '..ml........md..', '...ii......ii...', '...iw......wi...', '...c.mm..dd.c...',
      '.....mliimd.....', '.....c.ii.c.....', '.......yy.......', '......ssss......', '.....swssws.....', '.....ssssss.....', '......SSSS......', '................'],
    // 水10 人魚の涙（レジェンダリー）
    ['...y........y...', '....Y......Y....', '.....y....y.....', '.....y.yy.y.....', '.....yyyyyy.....', '......YlmY......', '.....YllmmY.....', '..y.YlwlmwmY.y..',
      '.yyYlwlmdmwmYyy.', '.y.YllmmddmmY.y.', '...YlmmmdddmY...', '...YlmmmdddmY...', '....YmmmdddY....', '.....YYYYYY.....', '.......yy.......', '.......ww.......'],
    // 水11 真珠貝の護符（レジェンダリー）
    ['................', '......yyyy......', '....oooooooo....', '..olmlmlmdmdmo..', '.olmlmlmdmdmdmo.', '.olmlmlmdmdmdmo.', '.oomlmlmdmdmdoo.', '.yyyyyyyyyyyyyy.',
      '......ssss......', '.....swwwws.....', '.....ssssss.....', '.yyyyyyyyyyyyyy.', '.ommmmmmddddddo.', '..ommmmmdddddo..', '....oooooooo....', '................'],
    // 水12 黄金の錨（レジェンダリー）
    ['.......yy.......', '......y..y......', '.......yy.......', '....yyyyyyyy....', '.......lm.......', '......yccy......', '......yccy......', '.......lm.......',
      '.y.....lm.....y.', 'yyy....lm....yyy', '.ll....lm....mm.', '.lll..llmm..mmm.', '..llllllmmmmmm..', '...lllllmmmmm...', '.....lmmddm.....', '................'],
    // 水13 海神の大護符（ユニーク）
    ['..y....yy....y..', '.yyy...yy...yyy.', '..y...yyyy...y..', '..y...yyyy...y..', '..yy..yyyy..yy..', '...yyyyyyyyyy...', '....oooooooo....', '...ollllmmmmo...',
      '..ollwlmdmwmmo..', '..olllmmddmmmo..', '.wolllmmddmmmow.', 'wiwolmmmdddmowiw', 'iiiwoooooooowiii', 'liiiwiiwwiiwiiim', '.lliiiiiiiiiimm.', '..llllllmmmmmm..'],
    // 水14 氷華の大結晶（ユニーク）
    ['.......ii.......', '.ii...iwwi...ii.', '.iw....ww....wi.', '...w.i.ww.i.w...', '....w.iwwi.w....', '...i.w.ww.w.i...', 'i...i.yyyy.i...i', 'iwwwwwyccywwwwwi',
      'iwwwwwyccywwwwwi', 'i...i.yyyy.i...i', '...i.w.ww.w.i...', '....w.iwwi.w....', '...w.i.ww.i.w...', '.iw....ww....wi.', '.ii...iwwi...ii.', '.......ii.......'],
    // 水15 大渦の宝珠（ユニーク）
    ['.......yy.......', '......y..y......', '.....yyyyyy.....', '...yyllllllyy...', '..yywwwwwwmmyy..', '..ywmmmmmmwmmy..', '.yywmwwwwmmwmyy.', '.yywmwmmmwmwmyy.',
      '.yywmwmbbwmwmyy.', '.yywmmwwwwmwmyy.', '..ydwmmmmmwddy..', '..yydwwwwwddyy..', '...yyddddddyy...', '.....yyyyyy.....', '....c..cc..c....', '.......cc.......'],
  ],
  thunder: [
    // 雷1 ねじれ銅線（コモン）
    ['................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '.....eeeeee.....', '.........ee.....',
      '.....eeeeee.....', '.....ee.........', '.....eeeeee.....', '.........ee.....', '.....eeeeee.....', '.......mm.......', '.......mm.......', '................'],
    // 雷2 稲妻の木札（コモン）
    ['................', '.......nn.......', '......n..n......', '.......nn.......', '.....NNNNNN.....', '....NnnnnnnN....', '....NnnnmmnN....', '....NnnmmnnN....',
      '....NnmmmmnN....', '....NnnnmmnN....', '....NnnmmnnN....', '....NnnmnnnN....', '....NnnnnnnN....', '.....NNNNNN.....', '................', '................'],
    // 雷3 小さな鈴（コモン）
    ['.....nnnnnn.....', '....n......n....', '...n........n...', '...n........n...', '....n......n....', '.....n....n.....', '......n..n......', '.......NN.......',
      '......oooo......', '.....ollmmo.....', '....ollmdmmo....', '....ommmdddo....', '....okkkkkko....', '.....omkkdo.....', '......oooo......', '................'],
    // 雷4 稲妻の飾り（レア）
    ['.......nn.......', '......n..n......', '.......nn.......', '......ooooo.....', '.....ollmo......', '....ollmo.......', '...ollmooo......', '...oollmmo......',
      '.....olmo.......', '....olmo........', '...olmooo.......', '...oolmmo.......', '.....omo........', '....omo.........', '....oo..........', '................'],
    // 雷5 紙垂のお札（レア）
    ['................', '.......nn.......', '......n..n......', '.nNnNnNnnNnNnNn.', '.NnNnNnNNnNnNnN.', '.ww..oooooo..ww.', '.ww..owwwwo..ww.', '..ww.oYYYYo.ww..',
      '..ww.owwwwo.ww..', '.ww..oYYYYo..ww.', '.ww..owwwwo..ww.', '..ww.orrrro.ww..', '..ww.oooooo.ww..', '.ww..........ww.', '.ww..........ww.', '................'],
    // 雷6 磁石のお守り（レア）
    ['................', '.......nn.......', '......n..n......', '.......nn.......', '....oooooooo....', '...ollllmmmmo...', '..olmmmmddddmo..', '..olmoooooodmo..',
      '..olmo....odmo..', '..olmo....odmo..', '..olmo....odmo..', '..olmo....odmo..', '..osso.cc.osso..', '..ossoc..cosso..', '..oooo....oooo..', '................'],
    // 雷7 雷鼓のメダル（エピック）
    ['................', '......rrrr......', '.....r....r.....', '......r..r......', '.....YYYYYY.....', '...YYywyywyYY...', '..YyyzzzzzyyyY..', '..YwzzzzmmzzwY..',
      '..YyzzzmmzzzyY..', '..YyzzmmmmzzyY..', '..YyzzzzmmzzyY..', '..YwzzzmmzzzwY..', '..YyyzzmzzyyyY..', '...YYywyywyYY...', '.....YYYYYY.....', '................'],
    // 雷8 プラズマコイル（エピック）
    ['...c........c...', '....c.cccc.c....', '...c.cwwwwc.c...', '.....cwwwwc.....', '....c.cccc.c....', '...SssssssssS...', '...zSSSSSSSSz...', '.....eeeeee.....',
      '.....NnNNnN.....', '.....eeeeee.....', '.....NnNNnN.....', '.....eeeeee.....', '.....NnNNnN.....', '....zSSSSSSz....', '..zSSSSSSSSSSz..', '................'],
    // 雷9 雷雲の首飾り（エピック）
    ['.S............S.', '..s..........s..', '...S........S...', '....sSSSSSSs....', '...SssssssssS...', '..SsswsssssssS..', '.SsssssccsssswS.', '.SzssszzssszzsS.',
      '..SSSSSSSSSSSS..', '...mm...lm..mm..', '..mm...lm..mm...', '...mm...lm..mm..', '..m....lm..m....', '........lm......', '.......m........', '................'],
    // 雷10 黄金の雷鈴（レジェンダリー）
    ['......rrrr......', '....rr.rr.rr....', '......yyyy......', '..c.YYyyyyYY.c..', 'c.YyyyyyyyyyyY.c', '.YywyyyyyyyywyY.', '.YyyyyyyyyyyyyY.', '.YYYYYYYYYYYYYY.',
      '.YyyyyyyyyyyyyY.', '.YyykkkkkkkkyyY.', '..YyyykkkkyyyY..', '...YYYYYYYYYY...', '.......rr.......', '......rrrr......', '.....r.rr.r.....', '................'],
    // 雷11 雷神の槌（レジェンダリー）
    ['................', '.......yy.......', '......y..y......', '.......yy.......', '.......nn.......', '.......NN.......', '.......nn.......', '.......NN.......',
      '.......nn.......', '.....yyyyyy.....', '.YYYYYYYYYYYYYY.', 'YyllmmmmddddmmyY', 'YylmmmccccdddmyY', 'YymmmmmmddddddyY', '.YYYYYYYYYYYYYY.', '................'],
    // 雷12 雷光の翼飾り（レジェンダリー）
    ['................', '.......yy.......', '......y..y......', '.y............y.', '.yy..........yy.', 'yyyy...cc...yyyy', '.yyyy.cwwc.yyyy.', '..yyyycwwcyyyy..',
      'yyyyyyccccyyyyyy', '.yYyyyccccyyyYy.', '..yYyY.cc.YyYy..', '...y.y.cc.y.y...', '.......lm.......', '.......lm.......', '.......md.......', '................'],
    // 雷13 雷帝の大護符（ユニーク）
    ['.w...y.yy.y...w.', 'www..yyyyyy..www', '.w..yyYYYYyy..w.', '...yyzzzzlmyy...', '..yyzzzzlmmzyy..', '..yzzzzlmmzzzy..', '.yyzzzlmmzzzzyy.', '.yzzzlmmmmmzzzy.',
      '.yzzzzzzlmmzzzy.', '.yyzzzzlmmzzzyy.', '..yzzzlmmzzzzy..', '..yyzzlmzzzzyy..', '...yyzmzzzzyy...', '....yyYYYYyy....', '..c...yyyy...c..', '.c.c...cc...c.c.'],
    // 雷14 嵐の目（ユニーク）
    ['....SSSSSSSS....', '..SSssssssssSS..', '.SssssssssssssS.', 'SsssszzzzzzssssS', 'SssszcccccczsssS', 'SsszccwbbwcczssS', 'SssszcccccczsssS', '.SssszzzzzzsssS.',
      '..SSssssssssSS..', '..m.SSSSSSSS.m..', '.mm....lm....mm.', '..mm..lm....mm..', '.mm...lmmm...mm.', '.m......lm...m..', '.......lm.......', '.......m........'],
    // 雷15 雷神の輪太鼓（ユニーク）
    ['......yyyy......', '..yyy.yssy.yyy..', '..ysyYyyyyYysy..', '..yyy......yyy..', '.Y....cccc....Y.', 'yyy..cwwllc..yyy', 'ysy..cwlllc..ysy', 'yyy..cllllc..yyy',
      '.r....cccc....r.', '.r.....lm.....r.', 'rrr...lm.....rrr', '.....lmmmm......', '.......lm.......', '......lm........', '.....lm.........', '.....m..........'],
  ],
  earth: [
    // 土1 獣の牙（コモン）
    ['................', '.....nnnnnn.....', '....n......n....', '....n......n....', '.....n....n.....', '......n..n......', '.......NN.......', '......NnnN......',
      '......swws......', '......swws......', '.......sws......', '.......swws.....', '........sws.....', '........sws.....', '.........s......', '................'],
    // 土2 どんぐり（コモン）
    ['................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '.......NN.......', '.....NNNNNN.....',
      '....NnNnnNnN....', '....NNNNNNNN....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '......omdo......', '.......oo.......', '................'],
    // 土3 穴あき石（コモン）
    ['................', '................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.....TTnnTT.....', '....TstkktsT....',
      '....TttkkttT....', '...TttttttttT...', '...TttttttttT...', '...TTttttttTT...', '....TTTTTTTT....', '................', '................', '................'],
    // 土4 翡翠の勾玉（レア）
    ['.......NN.......', '......N..N......', '......N..N......', '.......NN.......', '.....GGGGGG.....', '....GgwgggGG....', '...GgwG..GggG...', '...GggG..GggG...',
      '...GggGGGgggG...', '....GggggggG....', '.....GGGgggG....', '........GggG....', '.......GggG.....', '....GGGggG......', '....GgggG.......', '.....GGG........'],
    // 土5 骨の首飾り（レア）
    ['................', 'N..............N', 'N..............N', '.N............N.', '.wN..........Nw.', '.wsN........Nsw.', '.s.wNN....NNw.s.', '...ws.NNNN.sw...',
      '...ws.wwww.sw...', '...s..wssw..s...', '......wssw......', '......wssw......', '.......ww.......', '.......ss.......', '................', '................'],
    // 土6 葉のお守り（レア）
    ['......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '.......NN.......', '......GGGG......', '.....GglmgG.....',
      '....GgglmggG....', '...GgGglmgGgG...', '...GggGlmGggG...', '....GgglmggG....', '.....GglmgG.....', '......GlmG......', '.......GG.......', '................'],
    // 土7 琥珀の飾り（エピック）
    ['................', '...N........N...', '....N......N....', '.....N....N.....', '......YYYY......', '.....YyyyyY.....', '.....YeeeeY.....', '....YeyeeyeY....',
      '...YeyeeeeyeY...', '...YeyeNNeyeY...', '...YeeNeeNeeY...', '...YeeeNNeeeY...', '....YeeeeeeY....', '.....YYeeYY.....', '......YYYY......', '................'],
    // 土8 結晶の護符（エピック）
    ['.......NN.......', '......N..N......', '.......NN.......', '.......GG.......', '......GwgG......', '......GwgG..G...', '..G...GwgG.GgG..', '.GwG..GwgGGwgG..',
      '.GwgG.GwgGGwgG..', '.GwgG.GwgGGggG..', '..GwgGGwgGGgG...', '..GwgGGggGgG....', '..TtttttttttT...', '..TtTttttTtTT...', '...TTTTTTTTT....', '................'],
    // 土9 土偶（エピック）
    ['.......nn.......', '......n..n......', '....oooooooo....', '...olllmdmmmo...', '..olkkkmdkkkmo..', '..ollllmdmmmmo..', '....oommddoo....', '.ollllmmddmmmmo.',
      '.olo.olmdmo.omo.', '.olo.olyymo.omo.', '.oo..olmdmo..oo.', '....olmmddmo....', '...olmm..ddmo...', '...olmm..ddmo...', '...oooo..oooo...', '................'],
    // 土10 大樹のメダル（レジェンダリー）
    ['................', '.......yy.......', '......y..y......', '....yyyyyyyy....', '..yyGggggggGyy..', '.yGggwggggwggGy.', 'yGgrggggggggrgGy', 'yGggggggggggggGy',
      'yGGggGggggGggGGy', 'yooGGGNnnNGGGooy', 'yoooooNnnNoooooy', 'yooooNnnnnNooooy', 'yttTttttttttTtty', '..yyttttttttyy..', '....yyyyyyyy....', '................'],
    // 土11 獣骨の首飾り（レジェンダリー）
    ['.s............s.', 'sw............ws', '.sw.yyeeeeyy.ws.', '.sswwwwwwwwwwss.', '..swwwwwwwwwws..', '...wkkwwwwkkw...', '...wkkwwwwkkw...', '...swwwwwwwws...',
      '....swwwwwws....', '....swkwwkws....', '.....swwwws.....', '.....swwwws.....', '......ssss......', '.......ee.......', '.......ee.......', '................'],
    // 土12 砂時計の護符（レジェンダリー）
    ['.......yy.......', '......y..y......', '..YYYYYYYYYYYY..', '...yyyyyyyyyy...', '..YsllllmmmmsY..', '..Y.slllmmms.Y..', '..Y..sllmms..Y..', '..Y...slms...Y..',
      '..Y....lm....Y..', '..Y...slms...Y..', '..Y..s.lm.s..Y..', '..Y.slllmmms.Y..', '..YsllllmmmmsY..', '...yyyyyyyyyy...', '..YYYYYYYYYYYY..', '................'],
    // 土13 大地の心臓（ユニーク）
    ['.......yy.......', '....TTTTTTTT....', '..TTtyttttytTT..', '.TttTTTTTTTTttT.', 'TtTGgGgGGgGgGTtT', 'TtTgwggwwggwgTtT', 'tTGgwggggggwgGTt', 'tTgggwggggwgggTt',
      'tTGggyeeeeyggGTt', 'tTgggyewweygggTt', 'TtTGggyeeyggGTtT', 'TtTGGggggggGGTtT', '.TtTTGGGGGGTTtT.', '.TTtyyTTTTyytTT.', '..TTttttttttTT..', '....TTTTTTTT....'],
    // 土14 世界樹の護符（ユニーク）
    ['...gggggggggg...', '.ggGggggggggGgg.', 'gGggrggwwggrggGg', 'ggggGggggggGgggg', 'GggyggrggrggyggG', 'GgGgggGggGgggGgG', '.GGgGggggggGgGG.', '..GGGGNnnNGGGG..',
      '......NnnN......', '......NnnN......', '.....yyyyyy.....', '.....NNnnNN.....', '...NNnNnnNnNN...', '.NNn.NnNNnN.nNN.', 'Nn..Nn.NN.nN..nN', '....N......N....'],
    // 土15 巨獣の牙飾り（ユニーク）
    ['ww............ww', 'wws..........sww', 'wwws........swww', '.wwws......swww.', '.yyyy......yyyy.', '.wwwws....swwww.', '..wwwws..swwww..', '..gwwwwsswwwwg..',
      '...wwwyyyywww...', '...swyeeeeyws...', '....syewweys....', '....syeeeeys....', '.....yyyyyy.....', '.....e.yy.e.....', '.......ee.......', '.......ee.......'],
  ],
  light: [
    // 光1 白い羽根（コモン）
    ['.......nn.......', '......n..n......', '.......nn.......', '.......S........', '......wwS.......', '.....wwsww......', '....wwswww......', '....wswwww......',
      '...wwswwws......', '...wswwws.......', '...wswwws.......', '...wswws........', '...wswss........', '....sws.........', '....Ss..........', '................'],
    // 光2 小さな星（コモン）
    ['.....nnnnnn.....', '....n......n....', '...n........n...', '...n........n...', '....n......n....', '.....n....n.....', '......n..n......', '.......NN.......',
      '.......lm.......', '.......lm.......', '...lllllmmmmm...', '....llllmmmm....', '.....lllmmm.....', '....lll..mmm....', '....l......m....', '................'],
    // 光3 月のかけら（コモン）
    ['................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '......oooo......', '.....ollmo......',
      '....ollmo.......', '....olmo........', '....olmo........', '....ollmo.......', '.....ollmo......', '......oooo......', '................', '................'],
    // 光4 聖なるお守り（レア）
    ['................', '.......ww.......', '......w..w......', '....ww.ww.ww....', '....YYYYYYYY....', '...YwwwlmwwwY...', '...YwlllmmmwY...', '...YwlyyyymwY...',
      '...YwlywwymwY...', '...YwlyyyymwY...', '...YwlllmmmwY...', '...YwlyyyymwY...', '...YwlllmmmwY...', '...YllllmmmmY...', '...YYYYYYYYYY...', '................'],
    // 光5 翼の飾り（レア）
    ['................', '..........yy....', '.........y..y...', '..........yy....', '........wwwy....', '......wwlllw....', '....wwllllww....', '...wlllwwww.....',
      '..wllwwlllw.....', '..wwwlllwww.....', '...wlllww.......', '...wwwwlw.......', '....wllww.......', '....wwww........', '.....ww.........', '................'],
    // 光6 白金の鍵（レア）
    ['.......nn.......', '......n..n......', '.......yy.......', '......yyyy......', '.....yyccyy.....', '......yyyy......', '.......yy.......', '....wwwyywww....',
      '.....wwyyww.....', '.......yy.......', '.......yy.......', '.......yy.......', '.......yyyy.....', '.......yy.y.....', '.......yyyy.....', '................'],
    // 光7 光輪の首飾り（エピック）
    ['................', '...y........y...', '....Y......Y....', '.....y....y.....', '.....yyyyyy.....', '....y......y....', '.....yyyyyy.....', '......oooo......',
      '..w..ollmmo..w..', '.ww.ollwwmmo.ww.', '.wwwollmdmmowww.', '..wwollmdmmoww..', '....wolmdmow....', '......olmo......', '.......oo.......', '................'],
    // 光8 虹のしずく（エピック）
    ['................', '...S........S...', '....s......s....', '.....S....S.....', '......ssss......', '.......ww.......', '......wrrw......', '.....weeeew.....',
      '....wyyyyyyw....', '...wggggggggw...', '...wccccccccw...', '...wbbbbbbbbw...', '....wppppppw....', '.....wvvvvw.....', '......wwww......', '................'],
    // 光9 聖杯の飾り（エピック）
    ['.......ww.......', '......wwww......', '.......ww.......', '................', '..YlllllmmmmmY..', '..YywyyyyyywyY..', '...YyyyrryyyY...', '....YyyyyyyY....',
      '.....YyyyyY.....', '......YyyY......', '.......yy.......', '......YyyY......', '.......yy.......', '.....YyyyyY.....', '...YyyyyyyyyY...', '................'],
    // 光10 天使の像（レジェンダリー）
    ['......yyyy......', '................', '......wwww......', '.w....wwww....w.', '.ww..yyyyyy..ww.', '.www.wllmmw.www.', '..wwwwllmmwwww..', '..wwswllmmwsww..',
      '...wswllmmwsw...', '...s.wllmmw.s...', '....wlllmmmw....', '....wlllmmmw....', '...wllllmmmmw...', '...wllylmymmw...', '...yyyyyyyyyy...', '................'],
    // 光11 月光の護符（レジェンダリー）
    ['.......yy.......', '......y..y......', '....yyyyy.......', '..yyllly........', '.yllwly.....w...', '.ylwly.....www..', 'yllly....wwwwwww', 'yllly......www..',
      'yllly.......w...', 'ylllly..........', '.yllllyy.....yy.', '.ylllllyyyyyyly.', '..yyllllllllly..', '....yylllllyy...', '......yyyyy.....', '................'],
    // 光12 天の竪琴（レジェンダリー）
    ['.......yy.......', '......y..y......', '.yy..........yy.', 'y.yyyyyyyyyyyy.y', '..y.w.w..w.w.y..', '..y.w.w..w.w.y..', '.yy.w.w..w.w.yy.', '.y..w.w..w.w..y.',
      '.y..w.w..w.w..y.', '.yy.w.w..w.w.yy.', '..yyw.w..w.wyy..', '...yyyyyyyyyy...', '....yyyyyyyy....', '.....yyccyy.....', '....yyyyyyyy....', '................'],
    // 光13 天帝の大護符（ユニーク）
    ['................', '....yyyyyyyy....', '...y........y...', 'w...yyyyyyyy...w', 'ww.....yy.....ww', 'www..y.yy.y..www', '.www.yyyyyy.www.', '.wwwyyllmmyywww.',
      '..wwylwwwwmyww..', '.wwwylwwwwmywww.', '..wwyyllmmyyww..', '.ww..yyyyyy..ww.', '..w..y.yy.y..w..', '.......yy.......', '.......yy.......', '................'],
    // 光14 六翼の護符（ユニーク）
    ['................', '.w............w.', '.ww....yy....ww.', '..www.yyyy.www..', '..swwwyccywwws..', '...sswyccywss...', 'wwwwwwywwywwwwww', '.sswwwyccywwwss.',
      '...sswyccywss...', '..swwwyccywwws..', '.swwwwyccywwwws.', '.www..yyyy..www.', '.ww....yy....ww.', '.w.....yy.....w.', '.......yy.......', '................'],
    // 光15 虹の聖印（ユニーク）
    ['................', '....rrrrrrrr....', '..rryyyyyyyyrr..', '.ryyccccccccyyr.', 'rryyc......cyyrr', 'ryyc...ww...cyyr', 'ryc....ww....cyr', 'ryc...wwww...cyr',
      'ryc...wlmw...cyr', '.ww.wwlyymww.ww.', 'wwwswwlyymwwswww', 'sss...wlmw...sss', '......wwww......', '.......ww.......', '.......ww.......', '................'],
  ],
  dark: [
    // 闇1 骨のかけら（コモン）
    ['................', '......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '......ww.ss.....', '......wwwss.....',
      '.......wws......', '.......ws.......', '.......ws.......', '.......ws.......', '.......wws......', '......wwwss.....', '......ww.ss.....', '................'],
    // 闇2 黒い羽根（コモン）
    ['.......nn.......', '......n..n......', '.......nn.......', '.......S........', '......dSd.......', '.....dmSmd......', '.....dmSmmd.....', '....dmmSmmd.....',
      '....dmlmSmd.....', '....dmlmSmd.....', '.....dmmSmd.....', '.....dmmmSd.....', '......dmmS......', '.......ddS......', '.........S......', '................'],
    // 闇3 錆びた釘（コモン）
    ['......nnnn......', '.....n....n.....', '.....n....n.....', '......n..n......', '.......NN.......', '.....zSSSSz.....', '......zSSz......', '.......Sz.......',
      '.......Sz.......', '.......ez.......', '.......Sz.......', '.......Se.......', '.......Sz.......', '.......Sz.......', '........z.......', '................'],
    // 闇4 蝙蝠の飾り（レア）
    ['................', '.......nn.......', '......n..n......', '.......nn.......', '......o..o......', 'o.....omdo.....o', 'oo...ormdro...oo', 'omo.oommddoo.odo',
      'ommommmmddddoddo', 'ommmmmmmdddddddo', 'omdmmdmmdddddddo', 'o.oomoomdoodoo.o', '....o.omdo.o....', '......oooo......', '................', '................'],
    // 闇5 呪いのお札（レア）
    ['................', '......zSSz......', '...oooooooooo...', '...omdddddddo...', '...omdrddrddo...', '...omdddddddo...', '...omdwwwwddo...', '...omwwrrwwdo...',
      '...omdwwwwddo...', '...omdddddddo...', '...omdrddrddo...', '...omdrrrrddo...', '...omdddddddo...', '...omdoddoddo...', '...oo.o..o.oo...', '................'],
    // 闇6 呪い人形（レア）
    ['.......nn.......', '......n..n......', '.....NNNNNN.....', '....NnnnnnnN....', '....NnknnknN....', '....NnmmddnN....', '.....NNNNNN.....', '..NNNnnnnnnNNN..',
      '..NnnNnrrnNnnN..', '....NnnrrnnN....', '....NnnnnnnN....', '....NnnnnnnN....', '....Nnn..nnN....', '....Nnn..nnN....', '....NNN..NNN....', '................'],
    // 闇7 髑髏の首飾り（エピック）
    ['................', '...z........z...', '....S......S....', '.....z....z.....', '......S..S......', '....ssssssss....', '...swwwmdwwws...', '...swwwwwwwws...',
      '...swrrwwrrws...', '...swRRwwRRws...', '...swwwkkwwws...', '....sswwwwss....', '....swkwwkws....', '.....ssssss.....', '................', '................'],
    // 闇8 毒蜘蛛の護符（エピック）
    ['................', '.......SS.......', '.......SS.......', '..d..........d..', '.d.d..oooo..d.d.', 'd...ddmmdddd...d', '.dd.omrmdrdo.dd.', 'd..ddmmmddddd..d',
      '..ddmmlmdmdddd..', '.d.dmrrmdrrdd.d.', 'd..dmmrmdrddd..d', '..d.dmmmdddd.d..', '.d...dddddd...d.', 'd..............d', '................', '................'],
    // 闇9 血晶の飾り（エピック）
    ['....z......z....', '.....S....S.....', '......z..z......', '......zSSz......', '.......rr.......', '......RrrR......', '.....RrwwrR.....', '...o.RrwwrR.o...',
      '...ommmmddddo...', '...o.RrrrrR.o...', '.....RrrrrR.....', '...o.RrrrrR.o...', '...ommmmddddo...', '...o..RrrR..o...', '.......rr.......', '.......rr.......'],
    // 闇10 月蝕のメダル（レジェンダリー）
    ['.......yy.......', '......y..y......', '....yyyyyyyy....', '..yyrrrrrrrryy..', '.yrrlmddddddrwy.', 'yrrlmddooooodwwy', 'yrlmmddoooooodry', 'yrlmmddoooooodry',
      'yrlmmddoooooodry', 'yrrlmddooooodrry', '.yrrlmddddddrry.', '..yyrrrrrrrryy..', '....yyyyyyyy....', '.......rr.......', '.......RR.......', '................'],
    // 闇11 悪魔の像（レジェンダリー）
    ['..o..........o..', '..oo........oo..', '..omo.oooo.odo..', '...ommmmddddo...', '...omrmmddrdo...', '....ommmdddo....', '....oomwwdoo....', '...yyyyyyyyyy...',
      '.ommommmdddoddo.', '.omdommrrddoddo.', '.oo.ommmdddo.oo.', '....ommmdddo....', '...oommmdddoo...', '...YYYYYYYYYY...', '..YYYYYYYYYYYY..', '................'],
    // 闇12 魂のランタン（レジェンダリー）
    ['................', '.......zz.......', '......z..z......', '......zzzz......', '....YyyyyyyY....', '..YyyyyyyyyyyY..', '...Y.Y.pp.Y.Y...', '...Y.YppppY.Y...',
      '...Y.YpwwpY.Y...', '...Y.YpwwpY.Y...', '...Y.YppppY.Y...', '...Y.Y.pp.Y.Y...', '...YyyyyyyyyY...', '....YyyyyyyY....', '.......md.......', '................'],
    // 闇13 魔王の大護符（ユニーク）
    ['..o..........o..', '..oo........oo..', '..omo......odo..', '...omssssssdo...', 'o..ossswwssso..o', 'oo..swwwwwws..oo', 'omo.srrwwrrs.odo', 'ommosrrwwrrsoddo',
      'ommmswwkkwwsdddo', 'omdm.swwwws.dddo', 'od.o.swkkws.o.do', 'o....ssssss....o', '......rrrr......', '......RrrR......', '.......rr.......', '................'],
    // 闇14 深淵の目（ユニーク）
    ['.o.....oo.....o.', '..o..o.oo.o..o..', '..om.oooooo.do..', '...ommmmddddo...', 'o.ommlllmmmddo.o', '.omlwwwwwwwwmdo.', 'oomwwrrrrrrwwdoo', 'omlwwrrkkrrwwmdo',
      'omlwwrrkkrrwwmdo', 'oomwwrrrrrrwwdoo', '.omlwwwwwwwwmdo.', 'o.ommlllmmmddo.o', '...ommmmddddo...', '..om.oooooo.do..', '..o..o.oo.o..o..', '.o.....oo.....o.'],
    // 闇15 死神の首飾り（ユニーク）
    ['...ssssssssss...', '.sswwwSSSSwwwss.', 'swwSS......SSwws', 'swS..........Sws', 'sS....ssss....Ss', 's....swwwws....s', '.....wrwwrw.....', '.....wwwwww.....',
      '......wkkw......', '......wwww......', '.....zrrrrz.....', '....z.rrrr.z....', '...z...rr...z...', '..z..........z..', '.z............z.', '................'],
  ],
}
