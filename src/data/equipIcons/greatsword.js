// 装備アイコンの絵：大剣（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 赤熱の大剣（コモン）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火2 火の鋸大剣（コモン）
    ['....ooooooo.....', '....ollmmds.....', '....ollmmdss....', '....ollmmdsss...', '....ollmmds.....', '....ollmmdss....', '....ollmmdsss...', '....ollmmds.....',
      '....ollmmdss....', '....ollmmdsss...', '....ollmmds.....', '..SsssssssssS...', '.....zSSz.......', '.....zSSz.......', '.....zSSz.......', '.....ssss.......'],
    // 火3 鉄塊の大剣（コモン）
    ['..........oooooo', '.........ollmmdo', '........ollmmddo', '.......ollmmddo.', '......ollmmddo..', '.....ollmmddo...', '....ollmmddo....', '.z.ollmmddo.....',
      '..zSlmmddo......', '...zSmddo.......', '...NzSdo........', '..NnNzS.........', '.NnN..z.........', 'NnN.............', 'nN..............', '................'],
    // 火4 炎の大剣（レア）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '....ollmdmmo....', '.....olmdmo.....', '....ollmdmmo....', '.....olmdmo.....', '....ollmdmmo....',
      '.....olmdmo.....', '....ollmdmmo....', '.....olmdmo.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火5 溶岩の大剣（レア）
    ['.......TT.......', '......TzzT......', '.....TzeezT.....', '.....TzyyzT.....', '.....TzeezT.....', '.....TzyyzT.....', '.....TzeezT.....', '.....TzyyzT.....',
      '.....TzeezT.....', '.....TzyyzT.....', '.....TzeezT.....', '..ommmmmdddddo..', '......NnnN......', '......NnnN......', '......NnnN......', '......omdo......'],
    // 火6 燃える斬馬刀（レア）
    ['..........e.oooo', '.......e...olmmo', '........e.ylmmdo', '.....e...yylmmdo', '......e.yylmmddo', '.......eyylmmdo.', '....e.eyylmmdo..', '.....eyylmmdo...',
      '.y...yylmmdo....', '..yyyylmdo......', '...yyyydo.......', '..Nn.yyy........', '.NnN...y........', 'NnN.............', 'nN..............', '................'],
    // 火7 断頭の大剣（エピック）
    ['....oooooooo....', '....ollmdmmo....', '....ollmdmmo....', '....ollmdmmo....', '....ollmdmmo....', '....ollmdmmo....', '....ollmdmmo....', '....ollmdmmo....',
      '....ollmdmmo....', '....ollmdmmo....', '....oooooooo....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火8 爆砕の大剣（エピック）
    ['...oooooooooo...', '...ollmmddmmo...', '...oleymdyemo...', '...ollmmddmmo...', '...ooolmdmooo...', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火9 火柱の大剣（エピック）
    ['.......oo.......', '......omdo......', '.....omyydo.....', '....omeyyedo....', '...o.omyydo.o...', '....omeyyedo....', '.....omyydo.....', '....omeyyedo....',
      '...o.omyydo.o...', '....omeyyedo....', '.....omyydo.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火10 竜翼の大剣（レジェンダリー）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.y...olmdmo...y.',
      '.ye..olmdmo..ey.', '.yeeyolmdmoyeey.', '..yeeyyrryyeey..', '...yyyyrryyyy...', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火11 太陽の大剣（レジェンダリー）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.y..yolmdmoy..y.', '...yyyyyyyyyy...', '.y.yyeewweeyy.y.', '...yyyyyyyyyy...', '.y..y.NnnN.y..y.', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 火12 鳳凰の大剣（レジェンダリー）
    ['.............ooo', '...........oolyo', '..........ollyeo', '.........ollyemo', '.y......ollyemo.', 'yey....ollyemo..', 'yeey..ollyemo...', '.yeeyollyemo....',
      '..yeeylyemo.y...', '...yyrryoo.yey..', '....yrryyyyeey..', '...Nnyyeeeeyy...', '..NnN.yyyyy.....', 'eyN.............', 'yey.............', '.e..............'],
    // 火13 業火の覇王剣（ユニーク）
    ['.......oo.......', '......omdo......', '.....omeedo.....', '....omeyyedo....', '..o.omeyyedo.o..', '....omeyyedo....', '..o.omeyyedo.o..', '....omeyyedo....',
      '..o.omeyyedo.o..', '....omeyyedo....', '.y.yomeyyedoy.y.', 'yyyyyyyrryyyyyyy', '.yYyyyrrrryyyYy.', '......NnnN......', '......NnnN......', '......yrry......'],
    // 火14 紅蓮竜の大剣（ユニーク）
    ['.w...........ooo', 'www........oyywo', '.w.......Rrwwyeo', '........oyRrwyeo', '.y....RoyywRreo.', '.y....RrywwyRr..', '..y..oyRrwyeor..', '..yyoyywRreo....',
      '...yyoywyRr.....', '....yyoyeor.....', '....Ryyoo.......', '...RrRyy........', '..RrR..yy.y.....', '.RrR....yyy.....', 'yyy.............', 'yy..............'],
    // 火15 日輪の大剣（ユニーク）
    ['.......oo.......', '......oyyo......', '.y..yoeyyeoy..y.', '...yeoeyweoey...', '..ye.oeyweo.ey..', '.ye..oeyweo..ey.', 'yye..oeyweo..eyy', '.ye..oeyweo..ey.',
      '..ye.oeyweo.ey..', '...yeoeyweoey...', '.y..yoeyweoy..y.', '..yyyyyrryyyyy..', '...Yyy.NN.yyY...', '.......Nn.......', '.......Nn.......', '......yyyy......'],
  ],
  water: [
    // 水1 水の大剣（コモン）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水2 深海の大剣（コモン）
    ['.....oooo.......', '.....obbbo......', '.....obbbbo.....', '.....obcbbbo....', '.....obbbbbo....', '.....obbbbbbo...', '.....obcbbbbo...', '.....obbbbbbo...',
      '.....obbbbbo....', '.....obcbbbo....', '.....obbbbo.....', '...SsssssssS....', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水3 潮の大剣（コモン）
    ['..............oo', '............oolo', '..........oollmo', '.........ollmmdo', '........ollmmddo', '.......ollmmddo.', '......ollmmddo..', '.S...ollmmddo...',
      '..Ss.olmmddo....', '...Ssolmddo.....', '...zSsoooo......', '..zSzSs.........', '.zSz..Ss........', 'zSz.....S.......', 'Sz..............', '................'],
    // 水4 氷柱の大剣（レア）
    ['.......ii.......', '.......ii.......', '......iwwi......', '......iwwi......', '.....iwlmwi.....', '.....iwlmwi.....', '.....iwlmwi.....', '....iwlmdmwi....',
      '....iwlmdmwi....', '....iwlmdmwi....', '....iwlmdmwi....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水5 波紋の大剣（レア）
    ['.......oo.......', '......olmo......', '....wolmdmow....', '.....olmdmo.....', '...wwolmdmoww...', '.....olmdmo.....', '....wolmdmow....', '.....olmdmo.....',
      '...wwolmdmoww...', '.....olmdmo.....', '.....olmdmo.....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水6 波頭の大剣（レア）
    ['.....oooooo.....', '....olllllwwo...', '....ollmmmlwwo..', '....ollmo.omwwo.', '....ollmo..oowo.', '....ollmo....o..', '....ollmmo......', '....ollmmo.w....',
      '.....ollmo......', '.....ollmo......', '.....ollmo......', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水7 鯨骨の大剣（エピック）
    ['.......ss.......', '......swws......', '.....swwwws.....', '.....swwwws.....', '....oswwwwso....', '.....swwwws.....', '....oswwwwso....', '.....swwwws.....',
      '....oswwwwso....', '.....swwwws.....', '.....swwwws.....', '..ommmmmdddddo..', '......NnnN......', '......NnnN......', '......NnnN......', '......omdo......'],
    // 水8 錨の大剣（エピック）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      's....olmdmo....s', 'ss...olmdmo...ss', '.ssssolmdmossss.', '..ssssssssssss..', '......NnnN......', '......NnnN......', '......NnnN......', '......ssss......'],
    // 水9 滝の大剣（エピック）
    ['.......oo.......', '......owwo......', '.....owmdwo.....', '.....olwwmo.....', '.....owmdwo.....', '.....olwwmo.....', '.....owmdwo.....', '.....olwwmo.....',
      '.....owmdwo.....', '.....olwwmo.....', '.....owmdwo.....', '.w.w.wwwwww.w.w.', '..wwwSssssSwww..', '......zSSz......', '......zSSz......', '......ssss......'],
    // 水10 氷晶の大剣（レジェンダリー）
    ['.......ii.......', '......iwwi......', '.....iwlmwi.....', '.....iwlmwi.....', '.....iwlmwi.....', '.....iwlmwi.....', '.....iwlmwi.....', '.....iwlmwi.....',
      '.....iwlmwi.....', '.i.i.iwlmwi.i.i.', '..iiiiiiiiiiii..', '.i.i.ibbbbi.i.i.', '......bbbb......', '......bbbb......', '......iiii......', '.......ii.......'],
    // 水11 三叉の大剣（レジェンダリー）
    ['....o..oo..o....', '...ol.olmo.mo...', '...ol.olmo.mo...', '...om.olmo.do...', '...om.olmo.do...', '...omoolmoodo...', '....ommlmddo....', '.....oolmoo.....',
      '......olmo......', '......olmo......', '....yyyyyyyy....', '....ycyyyycy....', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 水12 珊瑚の大剣（レジェンダリー）
    ['.............ooo', '...........oowlo', '..........owllmo', '.r.......owllmdo', '.r.r....owllmdo.', 'r.rr.r.owllmdo..', '.rr.r.owllmdo...', '..rrrowllmdo....',
      '...rryylmdo.....', '..w.ryyydo.r.r..', '....Yyyyyrr.rr..', '...YyY.rrrrr.r..', '..YyY...r.rrr...', '.YyY.....w.r....', 'YcY.............', '.Y..............'],
    // 水13 海神の覇王剣（ユニーク）
    ['.......oo.......', '......owwo......', '.....owlmwo.....', '....owlmdmwo....', '....owlmdmwo....', '....owlmdmwo....', '....owlmdmwo....', '....owlmdmwo....',
      '....owlmdmwo....', '....owlmdmwo....', '.y..owlmdmwo..y.', 'yy.yowlmdmwoy.yy', '.yyyyyccccyyyyy.', '..YyyyccccyyyY..', '......bbbb......', '......yccy......'],
    // 水14 氷皇の大剣（ユニーク）
    ['...w...ii.......', '..www.iwli..w...', 'i..w.iwllmi....i', 'ii...iwllmi...ii', 'iwi..iwllmi..iwi', 'iwi..iwllmi..iwi', '.iwi.iwllmi.iwi.', '.iwi.iwllmi.iwi.',
      '.iwwiiwllmiiwwi.', '..iwwiwllmiwwi..', '..iiwwwllmwwii..', '...iiiwccwiii...', '..yyyyyccyyyyy..', '.......bb.......', '.......bb.......', '......yccy......'],
    // 水15 津波の大剣（ユニーク）
    ['.............ooo', '......ww...oowlo', '.....wccw.owllmo', '....wc..cowllmdo', '....wcc.owllmdo.', '.ww..wcowllmdo..', 'wccw.cowllmdo...', 'wc.ccowllmdo....',
      'wcc.yyllmdo.....', '.wwyyyydo....w..', '...Yyycyy...www.', '..YbYyyyy....w..', '.YbY..yyy.......', 'YbY.....y.......', 'cY..............', '................'],
  ],
  thunder: [
    // 雷1 雷の大剣（コモン）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 雷2 電磁の大剣（コモン）
    ['.....cc..cc.....', '.....ss..ss.....', '.....ssccss.....', '.....ss..ss.....', '.....ssssss.....', '.....ssccss.....', '.....sswwss.....', '.....ssccss.....',
      '.....sswwss.....', '.....ssccss.....', '.....ssssss.....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 雷3 雷鉄の大剣（コモン）
    ['............oo..', '..........oolmo.', '.........ollmdo.', '........ollmdo..', '.......ollmdoooo', '......oooolmmmdo', '.........ollmdo.', '........ollmdo..',
      '....S..ollmdo...', '.....Ssllmdo....', '......Ssmdo.....', '......zSsoo.....', '.....zSzSs......', '....zSz..Ss.....', '...zSz..........', '...Sz...........'],
    // 雷4 避雷針の大剣（レア）
    ['.......ss.......', '.......ss.......', '......swws......', '......swws......', '....mmswwsdd....', '......swws......', '......swws......', '....mmswwsdd....',
      '......swws......', '......swws......', '....mmswwsdd....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 雷5 稲妻の大剣（レア）
    ['.......oo.......', '......olmo......', '.....olmo.......', '....olmmooo.....', '....oollmmo.....', '......olmo......', '.....olmo.......', '....olmmooo.....',
      '....oollmmo.....', '......olmo......', '......olmo......', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 雷6 コイルの大剣（レア）
    ['............cccc', '...........cwwwc', '..........olwwlc', '........oSSmmdo.', '.......SllSSdo..', '......oSSmmSS...', '.y...SllSSdo....', '.yy.oSSmmSS.....',
      '..yyyoSSdo......', '...yyyoSS.......', '...zyyyo........', '..zSz.yy........', '.zSz...y........', 'zcz.............', 'zz..............', '................'],
    // 雷7 プラズマの大剣（エピック）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....occcco.....', '....ocwwwwco....', '....ocwwwwco....', '.....occcco.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 雷8 雷鼓の大剣（エピック）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '...oooooooooo...', '..omwwmmddwwdo..', '..omwmmmdddwdo..', '...oooooooooo...', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 雷9 雷斧の大剣（エピック）
    ['........oo......', 'wo.....olmo.....', 'wlo....olmo.....', 'wllo...olmo.....', 'wllmoooolmo.....', 'wllmmmmmlmoyy...', 'wllmoooolmo.....', 'wllo...olmo.....',
      'wlo....olmo.....', 'wo.....olmo.....', '.......olmo.....', '...YyyyyyyyyyY..', '.......NnnN.....', '.......NnnN.....', '.......NnnN.....', '.......yyyy.....'],
    // 雷10 黄金の雷刃（レジェンダリー）
    ['.......oo.......', '......owwo......', '.....owmdwo.....', '....YowmdwoY....', '.....owmdwo.....', '....YowmdwoY....', '.....owmdwo.....', '....YowmdwoY....',
      '.....owmdwo.....', '....YowmdwoY....', '.....owmdwo.....', '..y....YY....y..', '..yyyyyyyyyyyy..', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 雷11 雷雲の大剣（レジェンダリー）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.SSsSSssssSSsSS.', '.SssssssssssssS.', '.SzzSzzsszzSzzS.', '..m..mNnnNd..d..', '..m...NnnN...d..', '......NnnN......', '......nnnn......'],
    // 雷12 轟雷の大剣（レジェンダリー）
    ['............YYYY', '..........YYwwyY', '.........YywwlyY', 'y.......YywwlyY.', '.yy....YywwlyY..', '..yy..YywwlyY...', '.yy..YywwlyY....', '..yyyYwwlyY.....',
      '....yyywyY......', '....Yyccyy......', '...YyYycyy......', '..YyY..yyy......', '.YyY....y.y.....', 'YyY.....yyyy....', 'cY.......y.y....', '............y...'],
    // 雷13 雷帝の覇王剣（ユニーク）
    ['.......oo.......', '......owwo......', '.....owlmwo.....', '....owlmdmwo....', '...cowlmdmwoc...', '....owlmdmwo....', '....owlmdmwo....', '...cowlmdmwoc...',
      '....owlmdmwo....', '....owlmdmwo....', '.y.yowlmdmwoy.y.', 'yyyyyyyccyyyyyyy', '.yYyyyccccyyyYy.', '......NnnN......', '......NnnN......', '......yccy......'],
    // 雷14 雷軌の大剣（ユニーク）
    ['...........c.www', '.w........yyccww', 'www......yycwwcw', '.w......yycwwcyy', '.......yycwwcyY.', '......yycwwcyY..', '..y..yycwwcyY...', '..yy.ycwwcyY....',
      '...yyycwcyY.....', '....yyycyY...c..', '...zSyyyy...c.c.', '..zSz.yyyy...c..', '.zSz....yy......', 'zSz.............', 'yz..............', '................'],
    // 雷15 万雷の大剣（ユニーク）
    ['.w.....oo.....w.', '.cc...olmo...cc.', '..c..olwwmo..c..', '.cc..olwwmo..cc.', 'cc...olwwmo...cc', '.cc..olwwmo..cc.', '..c..olwwmo..c..', '.cc..olwwmo..cc.',
      '..cc.olwwmo.cc..', '...c.olwwmo.c...', '...ccolwwmocc...', '.y..yolwwmoy..y.', '.yyyyyyccyyyyyy.', '..yYyy.NN.yyYy..', '.......Nn.......', '......yccy......'],
  ],
  earth: [
    // 土1 岩の大剣（コモン）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....',
      '.....olmdmo.....', '.....olmdmo.....', '.....olmdmo.....', '..NnnnnnnnnnnN..', '......NnnN......', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 土2 石柱の大剣（コモン）
    ['.....TTTTTT.....', '.....TttttT.....', '.....TttttT.....', '.....TtTTtT.....', '.....TttttT.....', '.....TttttT.....', '.....TTttTT.....', '.....TttttT.....',
      '.....TttttT.....', '.....TtTTtT.....', '.....TttttT.....', '..NnnnnnnnnnnN..', '......NnnN......', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 土3 石器の大剣（コモン）
    ['.............TT.', '...........TTtT.', '..........TttTT.', '........TTtttT..', '.......TttTttT..', '......TtttttT...', '.....TtTtttTT...', '....TtttttT.....',
      '....TTttTTT.....', '...sNsTT........', '..nNsNs.........', '..NnN...........', '.NnN............', 'NnN.............', 'nN..............', '................'],
    // 土4 骨の大剣（レア）
    ['.......ss.......', '......swws......', '.....sswwss.....', '......swws......', '.....sswwss.....', '......swws......', '.....sswwss.....', '......swws......',
      '.....sswwss.....', '......swws......', '.....sswwss.....', '..NnnnnnnnnnnN..', '......NnnN......', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 土5 砂岩の大剣（レア）
    ['.............ooo', '...........oollo', '..........ollmdo', '.........olmmdo.', '.......oollmddo.', '......ollmmdo...', '.....ollmmddo...', '.y..oolmmdo.....',
      '..yyollmddo.....', '...yylmdo.......', '...Nyyyo........', '..NnN.yy........', '.NnN...y........', 'NnN.............', 'yN..............', '................'],
    // 土6 鉱石の大剣（レア）
    ['.......TT.......', '......TttT......', '.....TttttT.....', '.....TtcctT.....', '.....TttttT.....', '.....TrttrT.....', '.....TttttT.....', '.....TtggtT.....',
      '.....TttttT.....', '.....TcttcT.....', '.....TttttT.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 土7 翠晶の大剣（エピック）
    ['.......GG.......', '......GggG......', '.....GgwwgG.....', '.....GgwwgG.....', '....GggwwggG....', '....GggwwggG....', '....GggwwggG....', '....GggwwggG....',
      '.....GgwwgG.....', '.....GgwwgG.....', '......GggG......', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 土8 大樹の大剣（エピック）
    ['......gggg......', '....gGggggGg....', '...gGgNnnNgGg...', '....ggNnnNgg....', '.....gNnnNg.....', '......NnnN......', '....ggNnnNgg....', '....gGNnnNGg....',
      '......NnnN......', '......NnnN......', '.....nNnnNn.....', '...n.nNnnNn.n...', '....nnNnnNnn....', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 土9 山脈の大剣（エピック）
    ['.......ww.......', '......wwww......', '.....wwlmww.....', '.....olmdmo.....', '.....olmdmo.....', '....olmmddmo....', '....olmmddmo....', '...olmmmdddmo...',
      '...olmmmdddmo...', '..olmmmmddddmo..', '..TTTTTTTTTTTT..', '......NnnN......', '......NnnN......', '......NnnN......', '......NnnN......', '......tttt......'],
    // 土10 琥珀の大剣（レジェンダリー）
    ['.......YY.......', '......YyyY......', '.....YywwyY.....', '.....YyeeyY.....', '.....YyyyyY.....', '.....YyeeyY.....', '.....YkyykY.....', '.....YyeeyY.....',
      '.....YyyyyY.....', '.....YyeeyY.....', '.....YyyyyY.....', '..NnnnnnnnnnnN..', '......NnnN......', '......NnnN......', '......NnnN......', '......nnnn......'],
    // 土11 竜骨の大剣（レジェンダリー）
    ['...........sssss', '.......s..swwwSz', '......sw.swwwSz.', '.......sswwwSz..', '....s..swwwSz...', '...sw.swwwSz....', '....sswwwSz.....', '.y...swwwSz.....',
      '..yyswwwSz......', '...yyewSz.......', '...NyeeyY.......', '..NnNyyyy.......', '.NnN..yyy.......', 'NnN.....y.......', 'yN..............', '................'],
    // 土12 紅晶の大剣（レジェンダリー）
    ['.......Rr.......', '......RrwR......', '.....RrwrRR.....', '....RrrwrrRR....', '....RrwrrrRR....', '....RrwrrrRR....', '....RrwrrrRR....', '....RrrwrrRR....',
      '.R..RrrwrrRR..R.', 'RrR..RrrwrR..RrR', 'RrrR.RrrwrR.RrrR', '.yyyyyyyyyyyyyy.', '..Yyyy.ee.yyyY..', '.......Nn.......', '.......Nn.......', '......yyyy......'],
    // 土13 大地の覇王剣（ユニーク）
    ['.......oo.......', '......olmo......', '.....olmdmo.....', '....olmdddmo....', '...golmdddmog...', '....olmdddmo....', '....olmdddmo....', '...golmdddmog...',
      '....olmdddmo....', '....olmdddmo....', '.y.yolmdddmoy.y.', 'yyyyyyyggyyyyyyy', '.yYyyyggggyyyYy.', '......NnnN......', '......NnnN......', '......yggy......'],
    // 土14 黄金郷の大剣（ユニーク）
    ['.......yy.......', '......YyyY......', '.....YyyyyY.....', '.....YyggyY.....', '....YYyyyyYY....', '.....YyyyyY.....', '.....YyeeyY.....', '....YYyyyyYY....',
      '.....YyyyyY.....', '.....YyggyY.....', '....YYyyyyYY....', '..TTTTTTTTTTTT..', '..TTtttggtttTT..', '......NnnN......', '......NnnN......', '......TttT......'],
    // 土15 巨晶の大剣（ユニーク）
    ['..w.........GGG.', '.www...GG..GgwgG', '..w...GgwGGgwggG', '......GgwgGwgggG', '.......GgggwggG.', '...GG.GggwwggG..', '..GgwGggwwggGG..', '..GggwgwwggGgG..',
      '.y.GggwwggGggwG.', '..yyggwggG.GggG.', '...yyyggG...GG..', '..Nnyyyy........', '.NnN.yyyy.......', 'NnN.....y.......', 'yN..............', '................'],
  ],
  light: [
    // 光1 光の大剣（コモン）
    ['.......oo.......', '......owwo......', '.....owlmwo.....', '.....owlmwo.....', '.....owlmwo.....', '.....owlmwo.....', '.....owlmwo.....', '.....owlmwo.....',
      '.....owlmwo.....', '.....owlmwo.....', '.....owlmwo.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光2 白刃の大剣（コモン）
    ['.............ooo', '...........oowlo', '..........owwlmo', '.........owwlmo.', '........owwlmo..', '.......owwlmo...', '......owwlmo....', '.y...owwlmo.....',
      '..yyowwlmo......', '...yywlmo.......', '...Nnyyo........', '..NnN.yy........', '.NnN............', 'NnN.............', 'yN..............', '................'],
    // 光3 ともしびの剣（コモン）
    ['.......oo.......', '.......oo.......', '......owwo......', '......owwo......', '.....owlmwo.....', '.....owlmwo.....', '....owwlmwwo....', '....owwlmwwo....',
      '....owwlmwwo....', '.....owlmwo.....', '......owwo......', '.....yyyyyy.....', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光4 星の大剣（レア）
    ['.......ww.......', '.......ww.......', '......wwww......', '...wwwwlmwwww...', '......wwww......', '......wlmw......', '......wlmw......', '......wlmw......',
      '......wlmw......', '......wlmw......', '......wlmw......', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光5 聖騎士の大剣（レア）
    ['.......oo.......', '......owwo......', '.....owyywo.....', '.....owyywo.....', '.....owyywo.....', '.....owyywo.....', '.....owyywo.....', '.....owyywo.....',
      '.....owyywo.....', '.....owyywo.....', '.....owyywo.....', '..y....yy....y..', '.yyyyyyccyyyyyy.', '......bbbb......', '......bbbb......', '......yyyy......'],
    // 光6 十字の大剣（レア）
    ['.......ww.......', '......wlmw......', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', 'yyyyywlmdmwyyyyy', 'ycyyywlmdmwyyycy', 'yyyyywlmdmwyyyyy',
      '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '.....yyyyyy.....', '......oyyo......', '......oyyo......', '......yyyy......'],
    // 光7 月光の大剣（エピック）
    ['.......lm.......', '......lwwm......', '......lwwm......', '......lwwm......', '......lwwm......', '......lwwm......', '......lwwm......', '......lwwm......',
      '.l....lwwm....m.', '.ll...lwwm...mm.', '..lllllwwmmmmm..', '....llllmmmm....', '......NnnN......', '......NnnN......', '......NnnN......', '......llmm......'],
    // 光8 光輪の大剣（エピック）
    ['.......ww.......', '......wlmw......', '.....wlmdmw.....', '..yyywlmdmwyyy..', '.y...wlmdmw...y.', '.y...wlmdmw...y.', '..yyywlmdmwyyy..', '.....wlmdmw.....',
      '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光9 虹の大剣（エピック）
    ['.......ww.......', '......wrrw......', '.....wrrrrw.....', '.....weeeew.....', '.....wyyyyw.....', '.....wggggw.....', '.....wccccw.....', '.....wbbbbw.....',
      '.....wppppw.....', '.....wppppw.....', '.....wvvvvw.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光10 天使の大剣（レジェンダリー）
    ['.......ww.......', '......wlmw......', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....', '.....wlmdmw.....',
      'w....wlmdmw....w', 'ww...wlmdmw...ww', 'www..wlmdmw..www', 'wwwwyyyyyyyywwww', '.wwwyyyccyyywww.', '....w.oyyo.w....', '......oyyo......', '......yyyy......'],
    // 光11 聖堂の大剣（レジェンダリー）
    ['.......yy.......', '......yyyy......', '.....ycyycy.....', '.....yryyry.....', '.....yyyyyy.....', '.....ygyygy.....', '.....ybyyby.....', '.....yyyyyy.....',
      '.....ypyypy.....', '.....ycyycy.....', '.....yyyyyy.....', '..YyyyyyyyyyyY..', '......NnnN......', '......NnnN......', '......NnnN......', '......yyyy......'],
    // 光12 星座の大剣（レジェンダリー）
    ['............yyyy', '..........yybbwy', '.........yybbbby', '........yybwbbyy', '.......yybbbbyY.', '......yybbbwyY..', '..y..yybbbbyY...', '..yy.ybwbbyY....',
      '.yyyyybbbyY.....', '...yywyyyY.y....', '...Yyyyyyyyy....', '..YyY.yyy.......', '.YyY..yy........', 'YyY....y........', 'wY..............', '................'],
    // 光13 天帝の覇王剣（ユニーク）
    ['.......oo.......', '......owwo......', '.....owlmwo.....', '....owlmdmwo....', '...wowlmdmwow...', '....owlmdmwo....', '....owlmdmwo....', '...wowlmdmwow...',
      '....owlmdmwo....', '.w.yowlmdmwoy.w.', 'wwyyyyyccyyyyyww', '.wwyyyccccyyyww.', '....w.yyyy.w....', '......NnnN......', '......NnnN......', '......yccy......'],
    // 光14 熾天使の大剣（ユニーク）
    ['....yyyyyyyy....', '...y...oo...y...', 'w...yyowloyy...w', 'ww...owwllo...ww', 'www..owwllo..www', 'wwww.owwllo.wwww', 'swwwwowwllowwwws', '.swwwowwllowwws.',
      '..sswowwllowss..', 'w....owwllo....w', 'ww..yowwlloy..ww', 'swwyyyyyyyyyywws', '.sswwyyccyywwss.', '...ss..yy..ss...', '.......yy.......', '......yccy......'],
    // 光15 流星の大剣（ユニーク）
    ['.w..........wwww', 'www........ywwww', '.w.......rywwwcp', '........rywwlcp.', '.......rywwlcp..', '......rywwlcp...', '..y..rywwlcp....', '..yy.ywwlcp.....',
      '.yyyyywlcp......', '...yywyyp....w..', '...Yyyyyyyy.www.', '..YyY.yyy....w..', '.YyY..yy........', 'YyY....y........', 'cY..............', '................'],
  ],
  dark: [
    // 闇1 闇の大剣（コモン）
    ['.......oo.......', '......omdo......', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....',
      '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '..ommmmmdddddo..', '......vvvv......', '......vvvv......', '......vvvv......', '......omdo......'],
    // 闇2 処刑人の大剣（コモン）
    ['....oooooooo....', '....ommddddo....', '....ommkkddo....', '....ommddddo....', '....ommddddo....', '....ommddddo....', '....ommddddo....', '....ommddddo....',
      '....ommddddo....', '....ommddddo....', '....oooooooo....', '..SssssssssssS..', '......zSSz......', '......zSSz......', '......zSSz......', '......ssss......'],
    // 闇3 欠けた大剣（コモン）
    ['................', '..........o.oo..', '.........omomdo.', '........ommmddo.', '.......ommmdo...', '......ommmddo...', '.....ommmddo....', '.z...ommddo.....',
      '..zSommddo......', '...zSmdo........', '...vzSo.........', '..vpvzS.........', '.vpv............', 'vpv.............', 'zv..............', '................'],
    // 闇4 棘の大剣（レア）
    ['.......oo.......', '......omdo......', '.....omdddo.....', '....oomdddoo....', '.....omdddo.....', '...ooomdddooo...', '.....omdddo.....', '....oomdddoo....',
      '.....omdddo.....', '...ooomdddooo...', '.....omdddo.....', '..ommmmmdddddo..', '......vvvv......', '......vvvv......', '......vvvv......', '......omdo......'],
    // 闇5 血濡れの大剣（レア）
    ['.......oo.......', '......orro......', '.....orddro.....', '.....orddro.....', '.....orddro.....', '...r.orddro.r...', '.....orddro.....', '.....orddro.....',
      '...r.orddro.r...', '.....orddro.....', '.....orddro.....', '..ommmmmdddddo..', '......vvvv......', '......vvvv......', '......vvvv......', '......omdo......'],
    // 闇6 月蝕の大剣（レア）
    ['.......md.......', '......mlmd......', '......mlmd......', '......mlmd......', '......mlmd......', '......mlmd......', '......mlmd......', '....mmmmdddd....',
      '...mooooooood...', '...mooooooood...', '...mooooooood...', '....mmmmdddd....', '......vvvv......', '......vvvv......', '......vvvv......', '......mmdd......'],
    // 闇7 呪眼の大剣（エピック）
    ['.......oo.......', '......omdo......', '.....omdddo.....', '.....omdddo.....', '.....owwwwo.....', '....owrrrrwo....', '....owrrrrwo....', '.....owwwwo.....',
      '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '..ommmmmdddddo..', '......vvvv......', '......vvvv......', '......vvvv......', '......omdo......'],
    // 闇8 骸骨の大剣（エピック）
    ['.......oo.......', '......omdo......', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....',
      '.....wwwwww.....', '....wwwwwwww....', '....wkkwwkkw....', '....wkkwwkkw....', '.....wwkkww.....', '.....wkwwkw.....', '......vvvv......', '......vvvv......'],
    // 闇9 影の大剣（エピック）
    ['.......oo.......', '.......dd.......', '......oddo......', '.....oddddo.....', '...o.oddddo.o...', '.....oddddo.....', '....oddddddo....', '...o.oddddo.o...',
      '....odrddrdo....', '....oddddddo....', '...o.oddddo.o...', '....oddddddo....', '......vvvv......', '......vvvv......', '......vvvv......', '......zzzz......'],
    // 闇10 蝙蝠翼の大剣（レジェンダリー）
    ['.......oo.......', '......omdo......', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....', '.....omdddo.....',
      '.....omdddo.....', 'o....omdddo....o', 'oo...omdddo...oo', 'omoooomdddoooodo', 'ommmmmrrrrdddddo', 'odomdorrrroddodo', '.o.o.ovvvvo.o.o.', '......vvvv......'],
    // 闇11 死神の大剣（レジェンダリー）
    ['......oooooooo..', '.....ommmmmmmdo.', '.....ommddddmmdo', '.....ommdooorddo', '.....ommdo..ordo', '.....ommdo...oo.', '.....ommdo......', '.....ommdo......',
      '.....ommdo......', '.....ommdo......', '....swwwwws.....', '....wkkwkkw.....', '....swwkwws.....', '.....wkwkw......', '......vpv.......', '......vvv.......'],
    // 闇12 魔獣の大剣（レジェンダリー）
    ['............oooo', '.........w.ommdo', '.........wommddo', '.......w.ommddo.', '.......wommddo..', '.....w.ommddo...', '.....wommddo....', '.s..oormddo.....',
      '.ss.owrmdo......', '..ssoommo..s....', '...sssoo..ss....', '..vpvssssss.....', '.vpv............', 'vpv.............', 'rv..............', '................'],
    // 闇13 魔王の覇王剣（ユニーク）
    ['.......oo.......', '......orro......', '.....orddro.....', '....omrddrdo....', '...oomrddrdoo...', '....omrddrdo....', '....omrddrdo....', '...oomrddrdoo...',
      '....omrddrdo....', '.o.oomrddrdoo.o.', 'ooommmrrrrdddooo', '.omdmmrrrrddddo.', '....o.vvvv.o....', '......vvvv......', '......vvvv......', '......orro......'],
    // 闇14 深淵の大剣（ユニーク）
    ['..w.........oooo', '.www..p....ordmo', '..w..p.p..orrdmo', '......p..ordrmo.', '...p....orwrmo..', '..p.p..ordrmo...', '...p..orrdmo....', 'o....ordrmo.....',
      'oo..orwrmo...o..', 'omoo.rdmo...oo..', '.ommoooo..oomo..', '..oomvvmmmmmo...', '...vpvooooo.....', '..vpv...........', '.rpv............', '.rr.............'],
    // 闇15 髑髏王の大剣（ユニーク）
    ['.o............o.', '.oo....oo....oo.', '.omo..omro..omo.', '..omo.omro.omo..', '..ommoomroommo..', '...ommmmrdmmo...', '....oommrdoo....', '.....ommrdo.....',
      '....y.yyyy.y....', '....yyyryyyy....', '.s..swwwwwws..s.', '.sssswkwwkwssss.', '.s...wwkkww...s.', '......wkwk......', '.......vv.......', '.......rr.......'],
  ],
}
