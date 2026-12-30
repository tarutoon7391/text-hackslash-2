// 装備アイコンの絵：魔導書（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 焦げた手帳（コモン）
    ['................', '................', '................', '....ooooooooo...', '....odmmmmmmo...', '....odmmmmmmow..', '....odmmmmmmow..', '....odmmeemmow..',
      '....odmmeemmow..', '....odmmmmmmow..', '....odmmmmmzow..', '....odddddzTow..', '....ooooooooow..', '.....owwwwwwww..', '......oooooooo..', '................'],
    // 火2 火の巻物（コモン）
    ['................', '................', '...........ooo..', '..........owwSo.', '.........owsso..', '........owsso...', '.......owsso....', '......ommso.....',
      '.....ommmo......', '....owmmo.......', '...owsso........', '..owsso.........', '.owsso..........', '.oSso...........', '..oo............', '................'],
    // 火3 火種の書（コモン）
    ['................', '................', '................', '................', '................', '...oooo..oooo...', '..owwwwoowwwwo..', '..owSSwsswSewo..',
      '..owwwwsswwwwo..', '..owSSwsswSSwo..', '..owwwwsswwwwo..', '..omwwwsswwwmo..', '..ommmmoommmmo..', '...oooo..oooo...', '................', '................'],
    // 火4 炎の書（レア）
    ['................', '..ooooooooooo...', '..odmmmmmmmmo...', '..olmmmmemmmow..', '..odmmmeemmmow..', '..odmmeeyemmow..', '..odmeeyyeemow..', '..odmeywwyemow..',
      '..odmmeyyemmow..', '..olmmmmmmmmow..', '..odmmmmmmmmow..', '..odddddddddow..', '..ooooooooooow..', '...owwwwwwwwww..', '....oooooooooo..', '................'],
    // 火5 溶岩の石板（レア）
    ['................', '.....dddddd.....', '...ddTTTTTTdd...', '..dTTzzzzzzTTd..', '..dTzzzzezzzTd..', '..dTzzzeyzzzTd..', '..dTzzeyezzzTd..', '..dTzzyezzeeTd..',
      '..dTzeyeeeyzTd..', '..dTzyezzyezTd..', '..dTeyzzzzyeTd..', '..dTyezzzzzyTd..', '..dTTzzzzzzTTd..', '..dTTTTTTTTTTd..', '...dddddddddd...', '................'],
    // 火6 燃える巻物（レア）
    ['................', '.oyNNNNNNNNNNyo.', '.oynnnnnnnnnnyo.', '...swwwwwwwws...', '...swSSSSSSws...', '...swwwwwwwws...', '...swSSmmSSws...', '...swwmeemwws...',
      '...swSSmmSSws...', '...swwwwwwwws...', '...swSSSwwwes...', '...swwwwwweye...', '...swewwweyye.e.', '....eyewweywye..', '...eyyyeeyyyye..', '....eeeyyeee....'],
    // 火7 太陽の経典（エピック）
    ['.ooooooooooooo..', '.odyymmmmmyymo..', '.oyymmmmmmmymow.', '.odmmmmymmmmmow.', '.odmmymymymmmow.', '.odmmmyyymmmmow.', '.odmyyywyyymmow.', '.odmmmyyymmmmow.',
      '.odmmymymymmmow.', '.odmmmmymmmmmow.', '.oyymmmmmmmymow.', '.odyymmmmmyymow.', '.odddddddddddow.', '.ooooooooooooow.', '..owwwwwwwwwwww.', '...oooooooooooo.'],
    // 火8 火柱の書（エピック）
    ['........e.......', '.......ee.......', '.......eye......', '......eeye..e...', '......eyyee..e..', '..e...eywye.....', '.....eeywyee....', '.....eywwyye....',
      '.ooooeywwyyeooo.', 'owwwwweywyewwwwo', 'owSSSSweyeSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'omwwwwwsswwwwwmo', 'ommmmmmoommmmmmo', '.oooooo..oooooo.'],
    // 火9 竜鱗の書（エピック）
    ['................', '................', '.....oooooooooo.', '....omdmdmdmdmo.', '....odmdmymdmdo.', '...omdmdyeydmo..', '...odmdmdymdmo..', '..omdmdmdmdmo...',
      '..odmdmdmdmdo...', '.ooooooooooooo..', '.owwwwwwwwwyyo..', '.osSsSsSsSsyeo..', '.owwwwwwwwwyyo..', '.odddddddddddo..', '.ooooooooooooo..', '................'],
    // 火10 火の鳥の書（レジェンダリー）
    ['.......ee.......', '......eyye......', 'y.....eyye.....y', 'ye...oooooo...ey', 'yee.oymmddyo.eey', 'yeeeommmdddoeeey', '.yeeommyyddoeey.', '.yeeomywwydoeey.',
      '..yeomywwydoey..', '..yeommyyddoey..', '...yommmdddoy...', '...yoymmddyoy...', '....oooooooo....', '.....eyyyye.....', '......eyye......', '.......ee.......'],
    // 火11 竜眼の禁書（レジェンダリー）
    ['...l.......l....', '.Y.ml.....lm.Y..', '..zoooooooooz...', '..oYmmmmmmmYo...', '..odzmmmmmzmow..', '..odmYmmmYmmow..', '..odmmyyymmmow..', '..odmyekeymmow..',
      '..odmmyyymmmow..', '..odmYmmmYmmow..', '..odzmmmmmzmow..', '..oYdddddddYow..', '..zooooooooozw..', '.Y.owwwwwwwwwY..', '....oooooooooo..', '................'],
    // 火12 灼熱の聖典（レジェンダリー）
    ['....y..yy..y....', '....yyyyyyyy....', '....yryyyyry....', '...yyyyyyyyyy...', 'e..ymmmmddddy..e', 'ee.ymmmyydddy.ee', 'ey.ymmyeeyddy.ye', 'e..ymyewweydy..e',
      '...ymyewweydy...', 'e..ymmyeeyddy..e', 'ee.ymmmyydddy.ee', 'ey.ymmmmddddy.ye', 'e..yyyyyyyyyy..e', '....wwwwwwww....', '....YYYYYYYY....', '................'],
    // 火13 業火の魔導書（ユニーク）
    ['.....e....e...w.', '....ee...ee..www', '...eye..eye...w.', '...eyeeooeye....', '..eeyeoyyoyee...', '..eyyoymmyoye.e.', '.eeyoymmmmyoyee.', '.eyoymmyymmyoye.',
      'eeoymmyewymmyoee', '.eyoymmyymmdowe.', '..eyoymmmmdowe..', '...eyoymmdowe...', '.w..eyoydowe....', 'www..eyoowe.....', '.w....eeee......', '................'],
    // 火14 日輪の書（ユニーク）
    ['.......ee.......', '.e...eeyyee...e.', '...eeyyyyyyee...', '..eyyyyyyyyyye..', '..eyoooooooyye..', '.eyyodmmmmowyye.', '.eyyodmyymowyye.', 'eeyyodyeeyowyyee',
      'eeyyodyweyowyyee', '.eyyodmyymowyye.', '.eyyodmmmmowyye.', '..eyodddddowye..', '..eyooooooowye..', '...eewwwwwwwe...', '.e...eeyyee...e.', '.......ee.......'],
    // 火15 炎竜の黙示録（ユニーク）
    ['....l......m....', '....ml....md....', 'e...dml..mdd...e', 'me..oooooooo..ed', 'mem.oymmddyo.ded', 'meemomyyyydodeed', 'memeoyekkeyoeded', 'm.meomyyyydoed.d',
      'm..mommmdddod..d', '....ommmdddo....', '....oymmddyo....', '....oooooooo....', '.....wwwwww.....', '......oooo......', '.......mm.......', '........mmme....'],
  ],
  water: [
    // 水1 しめった手帳（コモン）
    ['................', '................', '................', '......oooooooo..', '.....ommmmmmmo..', '.....ommmmmmmos.', '....ommmmcmmos..', '....ommmcicmos..',
      '...ommmmmmmos...', '...ommmmmmmos...', '..ommmmmmmos....', '..odddddddos....', '..ooooooooos....', '...osssssss.....', '....ooooooo.....', '................'],
    // 水2 水の巻物（コモン）
    ['................', '................', '................', '................', '..oooooooooooo..', 'nowwwwwmmwwwwwon', 'nowwwwwmlwwwwwon', 'NowssssmmssssSoN',
      'NossssslmssssSoN', '..oooooommoooo..', '.......m..m.....', '......m....m....', '................', '................', '................', '................'],
    // 水3 波の紙束（コモン）
    ['................', '................', '......sssssssss.', '.....SSSSSSSSSs.', '....wwwwwwwwwSs.', '....wccwwwccwSs.', '....wwwwwwwwwSs.', '....wwcccwwwwSs.',
      '...mmmmmmmmmmmm.', '....wwwwlmwwwSs.', '....wccwwwccwSs.', '....wwwwwwwwwSs.', '....wwcccwwwwS..', '....wwwwwwwww...', '................', '................'],
    // 水4 波の書（レア）
    ['................', '..ooooooooooo...', '..odmmmmmmimo...', '..olmmmmmmmmow..', '..odmmmwwmmmow..', '..odmmwiiwmmow..', '..odmwimmwmmow..', '..odmwimmmmmow..',
      '..odwwiwwiwwow..', '..oliiwiiwiiow..', '..odmmmmmmmmow..', '..odddddddddow..', '..ooooooooooow..', '...owwwwwwwwww..', '....oooooooooo..', '................'],
    // 水5 氷の石板（レア）
    ['.......ii.......', '......iwwi......', '.....iwwiic.....', '....iwwiiiic....', '...iwwibiiiic...', '...iwiibbiicc...', '...iwiibiiicc...', '...iwibbbiicc...',
      '...iwiiiiiicc...', '...iwibibiicc...', '...iwiibbiicc...', '...iwiiiiiicc...', '...iiiibiiccc...', '....ciiiiccc....', '.....cccccc.....', '................'],
    // 水6 泡の書（レア）
    ['.....cc.....c...', '....c..c...c.c..', '....c..c....c...', '.....cc.........', '..........cc....', '..c......cwc.c..', '..........cc....', '.oooooo..oooooo.',
      'owwwwwwoowwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'omwwwwwsswwwwwmo', 'ommmmmmoommmmmmo', '.oooooo..oooooo.', '................'],
    // 水7 貝殻の書（エピック）
    ['................', '..ooo.ooo.ooo...', '.ommmommmommmo..', '.odmmmmmmmmmmow.', '.odmmwwwwwwmmow.', '.odmwlwlwlwlmow.', '.odmwlwlwlwlmow.', '.odmwlwlwlwlmow.',
      '.odmmwlwlwlmmow.', '.odmmmwwwwmmmow.', '.odmmmmiwmmmmow.', '.oymmmmwimmmyow.', '.oyydddddddyyow.', '.ooooooooooooow.', '..owwwwwwwwwwww.', '...oooooooooooo.'],
    // 水8 潮の経典（エピック）
    ['................', '................', '.oooooooooo.....', '.ommmmmmmmmo....', '.olmmllmmllo....', '..omllmmllmmo...', '..ommmmmmmmmo...', '...olmmllmmllo..',
      '...omllmmllmmo..', '..ooooooooooooo.', '..oyywwwwwwwwwo.', '..owysSsSsSsSso.', '..oyywwwwwwwwwo.', '..odddddddddddo.', '..orooooooooooo.', '..rr............'],
    // 水9 氷漬けの書（エピック）
    ['.....ii...i.....', '....iwwi.iwi....', '...iwwiiiiiic...', '..iwwioooooiic..', '..iwiommmmoiic..', '.iwiiommmmoiicc.', '.iwiiomwwmoiicc.', '.iiiiomwwmoiicc.',
      '.iiiiommmmoiicc.', '.iiiiommmmoiicc.', '.iiiioddddoiicc.', '..iiioooooiiicc.', '..iciiiiiiiicc..', '...cciiiiiicc...', '....cccccccc....', '................'],
    // 水10 深海の禁書（レジェンダリー）
    ['.......c........', '.s...........s..', '..SoooooooooS...', '..osbbbbbbbso.c.', '..odSbbbbbSbow..', '..odbsbybsbbow.c', 'c.odbbyyybbbow..', '..odbbbybbbbow..',
      '..odbybybybbow..', '..odbsyyysbbow..', '..odSbbbbbSbow..', '..osdddddddsow..', '..SoooooooooSw..', '.s.owwwwwwwwws..', '....oooooooooo..', '................'],
    // 水11 大波の聖典（レジェンダリー）
    ['......wwww......', '....wwllllww.w..', '...wllmmmmllw...', '..wlmmmmwwmlw.w.', '..wlmmmw..wlw...', '.wlmmmw....w....', '.wlmmmw.........', '.wlmmmlw........',
      '.owlmmmlwwooooo.', 'owwwlmmmmlwwwwwo', 'owSSwllmmmlSSSwo', 'owwwwwwllmlwwwwo', 'owSSSSwsswSSSSwo', 'oywwwwwsswwwwwyo', 'oyyyyyyooyyyyyyo', '.oooooo..oooooo.'],
    // 水12 人魚の書（レジェンダリー）
    ['.......ww.......', '..l...yyyy...m..', '.li..oooooo..im.', 'lic.oymmddyo.cim', 'licioymlmdyoicim', 'liciomlwwmdoicim', '.liiomlwwmdoiim.', '.licomllmmdocim.',
      '..liomlmdmdoim..', '..licmmlmddcim..', '...liymmddyim...', '...lioyyyyoim...', '....c.wwww.c....', '......oooo......', '.......cc.......', '................'],
    // 水13 海神の魔導書（ユニーク）
    ['.y.....yy.....y.', '.yy....yy....yy.', '.yy....yy....yy.', '.yy..oooooo..yy.', '.yyyoymmddyoyyy.', '..yyomlwwmdoyy..', '....omwiiwdo....', 'w...omwiiwdo...w',
      'lw..omlwwmdo..wm', 'llw.oymmddyo.wmm', '.llwoooooooowmm.', '..llw.wwww.wmm..', '...ll.oyyo.mm...', '......oyyo......', '......oyyo......', '.......yy.......'],
    // 水14 氷晶の黙示録（ユニーク）
    ['.......ii.......', '..i..i.ii.i..i..', '..ii..iiii..ii..', '...iw..ii..wi...', '.i..iooooooi..i.', '..i.ommiiddo.i..', 'iiiiomimdidoiiii', '..wiomiwwidoiw..',
      'iiiiomimdidoiiii', '..i.ommiiddo.i..', '.i..iooooooi..i.', '...iw.wwww.wi...', '..ii..iiii..ii..', '..i..i.ii.i..i..', '.......ii.......', '................'],
    // 水15 海竜の書（ユニーク）
    ['..........y.y...', '.....lllllyly...', '...lllwklllll...', '..rlllllll.lll..', 'c...oooooo..llc.', 'cc.odmmmmmo..lc.', 'cl.odmwwmmow.lc.', 'cl.odwiiwmow.lc.',
      'cl.odmwwmmow.lc.', 'cl.odmmmmmow.lc.', 'cll.ooooooow.lc.', '.cl..wwwwwwwllc.', '.cll..oooooollc.', '..clllllllllllc.', '...ccllllllccc..', '.....cccccc.....'],
  ],
  thunder: [
    // 雷1 しびれる手帳（コモン）
    ['................', '................', '................', '................', '...oooooooooo...', '...omdddwwddo...', '...omddwwdddow..', '...omdwwwwddow..',
      '...omddwwdddow..', '...omdwwddddow..', '...omdddddddow..', '...oooooooooow..', '....owwwwwwwww..', '.....ooooooooo..', '................', '................'],
    // 雷2 雷の巻物（コモン）
    ['................', '................', '..ooo...........', '.oSwwo..........', '..osswo.........', '...osswo........', '....osswo.......', '.....osmmo......',
      '......ommmo.....', '.......ommwo....', '........osswo...', '.........osswo..', '..........osswo.', '...........osSo.', '............oo..', '................'],
    // 雷3 鉄板の覚書（コモン）
    ['................', '................', '................', '..zzzzzzzzzzzz..', '..zsSSSSSSSSsz..', '..zSSSSSmmSSSz..', '..zSSSSmmSSSSz..', '..zSSSmmmmmSSz..',
      '..zSSSSSmmSSSz..', '..zSSSSmmSSSSz..', '..zSSSSmSSSSSz..', '..zsSSSSSSSSsz..', '..zzzzzzzzzzzz..', '................', '................', '................'],
    // 雷4 稲妻の書（レア）
    ['.........wwc....', '........ww......', '..oooooowwcoo...', '..omdddwwdddo...', '..omddwwddddow..', '..omdwwwwwwcow..', '..omddddwwddow..', '..omdddwwcddow..',
      '..omdddwwdddow..', '..omddwwddddow..', '..omddwwcdddow..', '..omdwwdddddow..', '..ooowwoooooow..', '...owwwwwwwwww..', '....wooooooooo..', '................'],
    // 雷5 雷雲の書（レア）
    ['....sssss.......', '..sssssssss.ss..', '.sssssssssssssS.', '.SssssssssssSS..', '..SSSSzSSSSSS...', '........lm......', '...c...lm...c...', '......lmmm......',
      '.oooooo.lmooooo.', 'owwwwwwlmwwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'odwwwwwsswwwwwdo', 'oddddddooddddddo', '.oooooo..oooooo.'],
    // 雷6 コイルの巻物（レア）
    ['................', 'SeNeNeNeNeNeNeNS', 'SNeNeNeNeNeNeNeS', '...swwwwwwwws...', '...swwwwddwws...', '...swwwddwwws...', '...swwddddwws...', '...swwwwddwws...',
      '...swwwddwwws...', '...swwwdwwwws...', '...swcwwwwcws...', '...swwwwwwwws...', 'SeNeNeNeNeNeNeNS', 'SNeNeNeNeNeNeNeS', '................', '................'],
    // 雷7 プラズマの書（エピック）
    ['c..............c', '.cc..........cc.', '..cooooooooooc..', '...omyydddyyo...', '...omydcccdyow..', '.c.omdccwccdow..', 'c.comdcwwwcdowc.', '...omdccwccdow.c',
      '...omydcccdyow..', '...omyydddyyow..', '..comdddddddow..', 'cc.oooooooooow..', 'c...owwwwwwwww..', '.....ooooooooo..', '................', '................'],
    // 雷8 避雷針の経典（エピック）
    ['.........w..c...', '........sws.c...', '.........s.c....', '.........s..c...', '.....ooooSooooo.', '....oddddSddddo.', '....odmmdSdmmdo.', '...oddmdyyydmo..',
      '...odddddddddo..', '..oddmmdddmmo...', '..odddddddddo...', '.ooooooooooooo..', '.owwwwwwwwwyyo..', '.osSsSsSsSsyco..', '.odddddddddddo..', '.ooooooooooooo..'],
    // 雷9 電磁の書（エピック）
    ['.............c..', '................', '.......oo.......', '......oddo......', '.ccc.oddddo.ccc.', 'c...oddmmddo...c', 'c..oddmwwmddo..c', 'c.oddmwccwmddo.c',
      'c..oddmwwmddow.c', '.cc.oddmmddowcc.', '...cccwccwccc...', '......oddow.....', '.......oow......', '..c.............', '................', '................'],
    // 雷10 雷鳥の書（レジェンダリー）
    ['.......ww.......', 'l.....oooo.....m', 'll...oyddyo...mm', 'lml..oddddo..mdm', 'lmml.odwwdo.mddm', '.lmmlodwwdomddm.', 'l.lmmoddddoddm.m', 'll.lmodwwdodm.mm',
      'lml.lodwwdom.mdm', '.lml.oddddo.mdm.', '..ll.oyddyo.mm..', '...l..oooo..m...', '......wwww......', '......oooo......', '................', '................'],
    // 雷11 雷鎖の禁書（レジェンダリー）
    ['.......c........', '.l...........l..', '..mooooooooom...', '..oldddddddlo...', 'c.ommdddddmdow..', '..omdldddlddow..', '..omddcccdddow.c', '..omddcwcdddow..',
      '..omddcccdddow..', '..omdldddlddow..', 'c.ommdddddmdow.c', '..oldddddddlow..', '..mooooooooomw..', '.l.owwwwwwwwwl..', '....oooooooooo..', '................'],
    // 雷12 雷神の聖典（レジェンダリー）
    ['..........mmm...', '.........mlm....', '........mlm.....', '.......mlwmmm.c.', '...c..mmmwlm....', '........mlm.....', '..c....mlm...c..', '......mlm.......',
      '.ooooomwmoooooo.', 'owwwwwwmowwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'oywwwwwsswwwwwyo', 'oyyyyyyooyyyyyyo', '.oooooo..oooooo.'],
    // 雷13 雷帝の魔導書（ユニーク）
    ['l......yy......l', '.ll..y.yy.y..ll.', '..ml.yyyyyy.lm..', '...m.yyrryy.m...', '......oooo......', '.....oddddo.....', '....oddccddo....', '...oddcwwcddo...',
      'c.oddcwwwwcddo.c', '...oddcwwcddow..', '....oddccddow...', '...m.oddddow.m..', '..ml..oddow..lm.', '.ll....oow....ll', 'l..............l', '................'],
    // 雷14 嵐の黙示録（ユニーク）
    ['...ssssssssss...', '.ssssssssssssss.', 'ssssssssssssssss', 'SsssssSssSsssssS', '.SSzSSSSSSSSzSS.', '..m.oooooooo.d..', '.mm.oymmddyo.dd.', '.m..omdddddo..d.',
      'mm..omdwwddo..dd', '.m..omdwwddo..d.', '.mm.omdddddo.dd.', '..m.oymmddyo.d..', '.m..oooooooo..d.', '.....wwwwww.....', '......oooo......', '................'],
    // 雷15 雷塔の書（ユニーク）
    ['....cccccccc....', '..cc........cc..', '.sc..........cs.', 'sws.oooooooo.sws', '.s..oymmddyo..s.', '.z..omdddddo..z.', 'zSz.omdccddo.zSz', '.z..omcwwcdo..z.',
      'zSz.omcwwcdo.zSz', '.z..omdccddo..z.', 'zSz.omdddddo.zSz', '.z..oymmddyo..z.', 'zSz.oooooooo.zSz', '.z...wwwwww...z.', 'zzz...oooo...zzz', '................'],
  ],
  earth: [
    // 土1 土の手帳（コモン）
    ['................', '................', '................', '....ooooooooo...', '....odmmmmmmo...', '....odmmmmmmow..', '....odmmmmmmow..', '....odmmmtmmow..',
      '....NNNNNTNNNN..', '....odmmmtmmow..', '....odmmmmmmow..', '....odddddddow..', '....ooooooooow..', '.....owwwwwwww..', '......oooooooo..', '................'],
    // 土2 木の皮の巻物（コモン）
    ['................', '.....nnnnnn.....', '....nwwsswwn....', '....nnsswnnN....', '....NnnnnnNN....', '....nNnnnnnN..g.', '....nnnNnnnNgg..', '...ggggggggGG...',
      '....nnnnnNnN....', '....nNnnnnnN....', '....nnnnNnnN....', '....nnNnnnnN....', '....NnnnnnNN....', '.....NNNNNN.....', '................', '................'],
    // 土3 石ころの板（コモン）
    ['................', '................', '................', '.....TTTTT......', '....TtttttTT....', '...TttttttttT...', '...TtTTTTtttT...', '..TttttttttttT..',
      '..TttTTTTTTttT..', '..TttttttttttT..', '..TtTTTtTTttT...', '...TtttttttT....', '...TTtttttTT....', '.....TTTTTT.....', '................', '................'],
    // 土4 若葉の書（レア）
    ['.......gg..gg...', '........gGGg....', '.........GG.....', '..ooooooooooo...', '..odmmmmmmmmo...', '..odmmmmmggmow..', '..odmmmggggmow..', '..odmmggGggmow..',
      '..odmmgGgggmow..', '..odmgGgggmmow..', '..odmGmmmmmmow..', '..odmmmmmmmmow..', '..odddddddddow..', '..ooooooooooow..', '...owwwwwwwwww..', '....oooooooooo..'],
    // 土5 骨の書（レア）
    ['.w............w.', 'ww............ww', '.sw..........ws.', '..sw........ws..', '...sooooooows...', '....odmmmmos....', '....odwmwmow....', '....odwwwmow....',
      '....odmwmmow....', '....odmmmmow....', '....odddddow....', '....ooooooow....', '...wsowwwwwww...', '..ws..oooooosw..', 'wws..........sww', '.w............w.'],
    // 土6 結晶の石板（レア）
    ['................', '....TTTTTT......', '..TTttttttTT....', '.TttttttttttT...', '.TttTttTttttT.g.', '.TttttttttttTgw.', '.TtTTtTTTtttgwG.', '.TttttttttttgwG.',
      '.TttTTtTttgtgGG.', '.TtttttttgwggGG.', '.TtTtTTtgwGgGG..', '.TttttttgwGGG...', '.TTTTTTTgGGG....', '..TTTTTTGGG.....', '................', '................'],
    // 土7 琥珀の経典（エピック）
    ['.ooooooooooooo..', '.odyymmmmmyymo..', '.oyymmmmmmmymow.', '.odmmmyyymmmmow.', '.odmmyweeymmmow.', '.odmmyeeeymmmow.', '.odmmyekeymmmow.', '.odmmyeeeymmmow.',
      '.odmmmyYymmmmow.', '.odmmmmmmmmmmow.', '.oyymmmmmmmyyyy.', '.odyymmmmmyymow.', '.odddddddddddow.', '.ooooooooooooow.', '..owwwwwwwwwwww.', '...oooooooooooo.'],
    // 土8 大樹の書（エピック）
    ['.....gggggg.....', '...gggGggGggg...', '..ggGgggggGggg..', '..gggggGggggGg..', '...gGgggggGgg...', '....ggnNNggg....', '......nNN.......', '.....nnNN.......',
      '.oooonnNNNooooo.', 'owwwwwnNNwwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'omwwwwwsswwwwwmo', 'ommmmmmoommmmmmo', '.oooooo..oooooo.'],
    // 土9 鉱石の書（エピック）
    ['............g...', '...........gwG..', '.....ooooooGgGo.', '....otttttttGto.', '....ottcttTttto.', '...otttttttrto..', '...otTtyytttto..', '..ottttyyttTo...',
      '..otgttttttto...', '.ooooooooooooo..', '.owwwwwwwwwyyo..', '.osSsSsSsSsyeo..', '.owwwwwwwwwyyo..', '.oTTTTTTTTTTTo..', '.ooooooooooooo..', '................'],
    // 土10 化石の禁書（レジェンダリー）
    ['................', '.g...........g..', '..gooooooooog...', '..ogttttttggo...', '..oTgtttttgtow..', '..oTtgwwwwttow..', '..oTtwttttttow..', '..oTtwtwwtttow..',
      '..oTtwttwtttow..', '..oTtgwwtgttow..', '..oTgtttttgtow..', '..ogggTTTTTgow..', '..gooooooooogw..', '.g.owwwwwwwwwg..', '....oooooooooo..', '................'],
    // 土11 森の聖典（レジェンダリー）
    ['......rrrr......', '.....rryyrr.....', '..g...rrrr...g..', '.gg..oooooo..gg.', 'ggG.oymmddyo.Ggg', 'gGg.ommggddo.gGg', 'gGggomgGGgdoggGg', '.gGgomgGGgdogGg.',
      '.ggGommggddoGgg.', '..gGommmdddoGg..', '..ggoymmddyogg..', '...g.oooooo.g...', '......wwww......', '......oooo......', '................', '................'],
    // 土12 山脈の書（レジェンダリー）
    ['................', '......w.........', '.....wwt....w...', '....twwTt..wwt..', '...ttwTTTttwTTt.', '..tttTTTTtttTTTt', '.gtttTTTTttttTTT', 'gGgttTTTtttttTTg',
      '.oooooo..oooooo.', 'owwwwwwoowwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'oywwwwwsswwwwwyo', 'oyyyyyyooyyyyyyo', '.oooooo..oooooo.'],
    // 土13 大地の魔導書（ユニーク）
    ['................', '..g..........t..', '.gwg...oo...tTt.', '.gGg..oyyo...T..', '..G..oymmyo.....', '....oymmmmyo....', '...oymmggmmyo...', 't.oymmgwGgmmyo.g',
      'Tt.oymmgGmmyow.G', '....oymmmmyow...', '..g..oymmyow....', '.gwg..oyyow..t..', '.gGg...oow..tTt.', '..G..........T..', '................', '................'],
    // 土14 世界樹の黙示録（ユニーク）
    ['...gggggggggg...', '.ggGggggggggGgg.', 'gggggGggggGggggg', 'ggGggggggggggGgg', 'gggggGgnngGggggg', '.gGgg.nnnn.ggGg.', '..gg..nnnn..gg..', '.....nnnnnn.....',
      '..n.oooooooo.n..', '.nn.oymmddyo.nn.', 'nN..ommyyddo..Nn', 'nN..omyggydo..Nn', '.nn.ommyyddo.nn.', '..nnoymmddyonn..', '...nNooooooNn...', '....nNNNNNNn....'],
    // 土15 巨人の石碑（ユニーク）
    ['.....tttttt..w..', '....tttttttTwww.', '...ttyttyttTTw..', '...ttttttttTT...', '...tyyytyyyTT...', '...ttttttttTT...', '...ttytyyttTT...', '...ttttttttTT...',
      '...tyytytytTT...', '.g.ttttttttTT.g.', 'gwgttyyytytTTgwG', 'gwgttttttttTTgwG', 'ggGgttttttTTGggG', 'gGGGgtttttTGGgGG', '.GtttttttttTTTG.', '..TTTTTTTTTTTT..'],
  ],
  light: [
    // 光1 白い手帳（コモン）
    ['................', '................', '................', '....ooooooooo...', '....oyllllllo...', '....oyllllllos..', '....oylllyllos..', '....oyllyYylos..',
      '....oylllyllos..', '....oyllllllos..', '....oyllllllos..', '....oymmmmmmos..', '....ooooooooos..', '.....ossssssss..', '......oooooooo..', '................'],
    // 光2 祈りの巻物（コモン）
    ['................', '................', '................', '................', '.nn..........nn.', 'nNNn........nNNn', 'nwwnwwwwwwwwnwwn', 'nwsnwSSwSSSwnwsn',
      'nwsnwwwwwwwwnwsn', 'nwsnwSSSwSSwnwsn', 'nwwnwwwwwwwwnwwn', 'nNNn........nNNn', '.nn..........nn.', '................', '................', '................'],
    // 光3 うすい聖書（コモン）
    ['................', '................', '................', '................', '.oooooooooo.....', '.omllllllllo....', '.omllYlllllo....', '..omlYYYllllo...',
      '..omllYlllllo...', '...olllllllllo..', '...ommlllllllo..', '..ooooooooooooo.', '..owsssssssssso.', '..ooooooooooooo.', '................', '................'],
    // 光4 星の書（レア）
    ['................', '..ooooooooooo...', '..oyllllllllo...', '..oylllyllllos..', '..oylllyllllos..', '..oyllyyylllos..', '..oyyyyYyyylos..', '..oyllyyylllos..',
      '..oylllyllllos..', '..oylllyllllos..', '..oyllllllllos..', '..oymmmmmmmmos..', '..ooooooooooos..', '...ossssssssss..', '....oooooooooo..', '................'],
    // 光5 光輪の巻物（レア）
    ['....yyyyyyyy....', '...y........y...', '....yyyyyyyy....', '................', '.yYYYYYYYYYYYYy.', '.yyyyyyyyyyyyyy.', '...swwwwwwwws...', '...swwwyywwws...',
      '...swwyYYywws...', '...swwwyywwws...', '...swSSSSSSws...', '...swwwwwwwws...', '...swSSSSSSws...', '...swwwwwwwws...', '.yyyyyyyyyyyyyy.', '.yYYYYYYYYYYYYy.'],
    // 光6 羽根ペンの書（レア）
    ['............ww..', '...........wwsw.', '..........wwsww.', '..ooooooowwsww..', '..oymmmmmwsww...', '..oymmmmwswws...', '..oymmmmswwos...', '..oymmmswmmos...',
      '..oymmYsmmmos...', '..oymYmmmmmos...', '..oyYmmmmmmos...', '..oymmmmmmmos...', '..oydddddddos...', '..oooooooooos...', '...osssssssss...', '....ooooooooo...'],
    // 光7 三日月の経典（エピック）
    ['....lllll.......', '..llwwwl........', '.lwwwl..........', '.lwwl.oooooooo..', 'lwwl..oywwwwyos.', 'lwwl..owwyywwos.', 'lwwl..owywwywos.', 'lwwl..owywwywos.',
      'lwwl..owwyywwos.', '.lwwl.oywwwwyos.', '.lwwl.oooooooos.', '..lwwwl.sssssss.', '...llwwwll...y..', '.....lllll..yyy.', '.............y..', '................'],
    // 光8 虹の書（エピック）
    ['....rrrrrrrr....', '..rreeeeeeeerr..', '.reeyyyyyyyyeer.', 'reyyggggggggyyer', 'reygccccccccgyer', 'eygc........cgye', 'ygc..........cgy', 'ww............ww',
      '.oooooo..oooooo.', 'owwwwwwoowwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'omwwwwwsswwwwwmo', 'ommmmmmoommmmmmo', '.oooooo..oooooo.'],
    // 光9 聖堂の書（エピック）
    ['.......yy.......', '......yyyy......', '.....yyrcyy.....', '....yyrrccyy....', '...yyrrrcccyys..', '...yrrrrccccys..', '...yrrryycccys..', '...yyyywwyyyys..',
      '...ygggyypppys..', '...yggggppppys..', '...yggggppppys..', '...yyyyyyyyyys..', '...YYYYYYYYYYs..', '....sssssssss...', '....YYYYYYYYY...', '................'],
    // 光10 天使の書（レジェンダリー）
    ['.....yyyyyy.....', '....y......y....', '.....yyyyyy.....', '....oooooooo....', 'ww..oyllmmyo..ww', 'www.ollyymmo.www', 'wwwwolywwymowwww', 'swwwolywwymowwws',
      'sswwollyymmowwss', '.sswolllmmmowss.', '..ssoyllmmyoss..', '...soooooooos...', '.....ssssss.....', '......oooo......', '................', '................'],
    // 光11 封印の聖典（レジェンダリー）
    ['................', '.y...........y..', '..YoooooooooY...', '..oyYYllllYYo...', '..oyYlllllYYos..', '..oylylllyllos..', '..oyllYYYlllos..', '..oyllYwYlllos..',
      '..oyllYYYlllos..', '..oyYylllylYos..', '..oyYYllllYYos..', '..oymmmmmmmyos..', '..YoooooooooYs..', '.y.osssssssssy..', '....oooooooooo..', '................'],
    // 光12 星図の巻物（レジェンダリー）
    ['................', '................', '.yy..........yy.', 'yYYyyyyyyyyyyYYy', 'ywwbbbbbbbbbbwwy', 'ywsbwbbbbbybbswy', 'ywsbbYbbbYbbbswy', 'ywsbbbwYYbbwbswy',
      'ywsbybbbbbYbbswy', 'ywsbbbbwbbbbbswy', 'ywwbbbbbbbbbbwwy', 'yYYyyyyyyyyyyYYy', '.yy..........yy.', '..r..........r..', '..r..........r..', '................'],
    // 光13 天帝の魔導書（ユニーク）
    ['.......ww.......', '.......yy.......', '..y..y.yy.y..y..', '...y.yyyyyy.y...', '....yooooooy....', '....olllmmmo....', '...yolyyyymoy...', 'wyyyolywwymoyyyw',
      'wyyyolywwymoyyyw', '...yolyyyymoy...', '....olllmmmo....', '....yooooooy....', '...y..ssss..y...', '..y...oooo...y..', '.......yy.......', '.......ww.......'],
    // 光14 光輪の黙示録（ユニーク）
    ['.....yywwyy.....', '...yy......yy...', '..y....oo....y..', '.y....ollo....y.', '.y...ollllo...y.', 'y...ollyylmo...y', 'y..ollywwylmo..y', 'w.ollywwwwylmo.w',
      'y..ollywwylmos.y', 'y...ollyylmos..y', '.y...ollmmos..y.', '.y....olmos...y.', '..y....oos...y..', '...yy......yy...', '.....yywwyy.....', '................'],
    // 光15 天の門の書（ユニーク）
    ['....yyyyyyyy....', '...ywwwwwwwwy...', '..ywwyyyyyywwy..', 'w.ywy..w...ywy..', '..ywy.www..ywy..', '..ywy..w.y.ywy.w', '..ywy......ywy..', '..ywy.y....ywy..',
      '.oywyoo..ooywyo.', 'owwwwwwoowwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'oywwwwwsswwwwwyo', 'oyyyyyyooyyyyyyo', '.oooooo..oooooo.'],
  ],
  dark: [
    // 闇1 黒い手帳（コモン）
    ['................', '................', '................', '....ooooooooo...', '....omddddddo...', '....omddddddoS..', '....omddddddoS..', '....omddrrddoS..',
      '....omddddddoS..', '....omddddddoS..', '....omddddddoS..', '....omvvvvvvoS..', '....oooooooooS..', '.....oSSSSSSSS..', '......oooooooo..', '................'],
    // 闇2 呪いの巻物（コモン）
    ['................', '................', '...........zzz..', '..........zSSsz.', '.........zSSzz..', '........zSSzz...', '.......zSSzz....', '......zrrzz.....',
      '.....zrrrz......', '....zSrrz.......', '...zSSzzrr......', '..zSSzz.rRr.....', '.zSSzz...r......', '.zszz...........', '..zz............', '................'],
    // 闇3 墓の石板（コモン）
    ['................', '................', '.....zzzzzz.....', '...zzSSSSSSzz...', '..zSSSSSSSSSSz..', '..zSSzSzzSzSSz..', '..zSSSSSSSSSSz..', '..zSSzzSzzzSSz..',
      '..zSSSSSzSSSSz..', '..zSSSzzzSzSSz..', '..zSSSSSSzSSSz..', '..zSSSSSSSzSSz..', '.dzSSSSSSSSSSzd.', 'ddmdddmddddmdddd', '.dddddddddddddd.', '................'],
    // 闇4 髑髏の書（レア）
    ['................', '..ooooooooooo...', '..odmmmmmmmmo...', '..odmmwwwwmmow..', '..odmwwwwwwmow..', '..odmwkwwkwmow..', '..odmwwkkwwmow..', '..odmmwwwwmmow..',
      '..odmmwkwkmmow..', '..odmmmmmmmmow..', '..odmmmmmmmmow..', '..odddddddddow..', '..ooooooooooow..', '...owwwwwwwwww..', '....oooooooooo..', '................'],
    // 闇5 いばらの書（レア）
    ['................', '................', '...oooooooooo...', '..gomdgdddgdo.g.', '.GGomGGddGGdoGG.', '...GGddGGddGGS..', '...ogddrrdddgS..', '...omdrRrrddoS..',
      '...ogddrrdddgS..', '...GGddGGddGGS..', '.GGomGGddGGdoGG.', '..gomvgvvvgvoSg.', '...ooooooooooS..', '....oSSSSSSSSS..', '.....ooooooooo..', '................'],
    // 闇6 血の契約書（レア）
    ['................', '.zSSSSSSSSSSSSz.', '.zzzzzzzzzzzzzz.', '...swwwwwwwws...', '...swSSSSSSws...', '...swwwwwwwws...', '...swSSSSSwws...', '...swwwwwwwws...',
      '...swrwrrwrws...', '...swwrwwrwws...', '...swwwwwwrrs...', '...swwwwwrrRr...', '...sw.ww.wrrs...', '...s..wr..w.s...', '......r...r.....', '..........r.....'],
    // 闇7 呪眼の書（エピック）
    ['......l..l......', '...l..l..l..l...', '..ooooooooooo...', '..odrmmmmmmro...', '..odmmmmmmmmow..', '..odmmwwwwmmow..', '..odmwrrrrwmow..', '..odwwrkkrwwow..',
      '..odmwrrrrwmow..', '..odmmwwwwmmow..', '..odmmmmmmmmow..', '..odrmmmmmmrow..', '..odddddddddow..', '..ooooooooooow..', '...owwwwwwwwww..', '....oooooooooo..'],
    // 闇8 棺の書（エピック）
    ['................', '......oooooo....', '.....olllllmo...', '....olddddddmo..', '...olddwwwdddmo.', '...oldwkwkwddmos', '...olddwwwdddmos', '....olddkdddmos.',
      '....oldddddmmos.', '....olddrdddmos.', '.....oldrrdmos..', '.....olddrdmos..', '.....oldddmmos..', '......olmmmos...', '......ooooos....', '.......sssss....'],
    // 闇9 月蝕の経典（エピック）
    ['................', '................', '.oooooooooo.....', '.odddddddddo....', '.oddlllldddo....', '..odlkkkklddo...', '..odlwkkklddo...', '...oddlllldddo..',
      '...odddddddddo..', '..ooooooooooooo.', '..oyywwwwwwwwwo.', '..orysSsSsSsSso.', '..oyywwwwwwwwwo.', '..ovvvvvvvvvvvo.', '..ooooooooooooo.', '................'],
    // 闇10 鎖の禁書（レジェンダリー）
    ['................', '.S...........S..', '..zoooooooooz...', '..oSdddddddSo...', '..omzdddddzdoS..', '..omdSSSSSddoS..', '..omddSdSdddoS..', '..omdyyyyyddoS..',
      '..omdyyryyddoS..', '..omdyyyyyddoS..', '..omzdddddzdoS..', '..oSvvvvvvvSoS..', '..zooooooooozS..', '.S.oSSSSSSSSSS..', '.z..oooooooooo..', '.S..............'],
    // 闇11 人喰いの書（レジェンダリー）
    ['.l..........l...', '.lm........ml...', '.omoooooooooo...', '..ommmmmmmmmo...', '..omrrmmmrrmow..', '..omrwrmrwrmow..', '..ommmmmmmmmow..', '..omwmwmwmwmow..',
      '..okkkkkkkkkow..', '..omwmwmwmwmow..', '..ommmrrmmmmow..', '..odddrrddddow..', '..ooooRroooooow.', '...owwrrwwwwww..', '....ooroooooooo.', '......r.........'],
    // 闇12 影の聖典（レジェンダリー）
    ['......dddd......', '.....dmmmmd.....', '....dmrmmrmd....', '....dmmmmmmd....', '.d..dmmkkmmd..d.', 'dmd.dmmmmmmd.dmd', 'dmd..dmmmmd..dmd', '.d...dmmmmd...d.',
      '.ooooodmmdooooo.', 'owwwwwwddwwwwwwo', 'owSSSSwsswSSSSwo', 'owwwwwwsswwwwwwo', 'owSSSSwsswSSSSwo', 'odwwwwwsswwwwwdo', 'oddddddooddddddo', '.oooooo..oooooo.'],
    // 闇13 魔王の魔導書（ユニーク）
    ['..d..........d..', '..dl........md..', '...dl......md...', 'm..dloooooomd..d', 'mm..omdddddo..dd', 'mlm.omdrrddo.dmd', 'mmlmomrwwrdodmdd', 'mdmmomrwwrdodddd',
      'mddmomdrrddodddd', 'md.momdddddod.dd', 'm...olddddmo...d', '....oooooooo....', '.....wwwwww...w.', '......oooo...www', '..............w.', '................'],
    // 闇14 冥王の黙示録（ユニーク）
    ['....y..yy..y....', '....yyryyryy....', '...swwwwwwwws...', '..swwwwwwwwwws..', '..swkkwwwwkkws..', '..swkrkwwkrkws..', '..swkkwwwwkkws..', '...swwwkkwwws...',
      '....swwwwwws....', '....swkwkwks....', '.oooooooooooooo.', '.odmmmmmmmmmmyo.', '.oooooooooooooo.', '.owwwwwwwwwwwwo.', '.odddddddddddyo.', '.oooooooooooooo.'],
    // 闇15 血月の禁書（ユニーク）
    ['.....RRRRRR.....', '...RRrrrrrrRR...', '..RrrrrrrrrrrR..', '.RrrrRrrrrrrrrR.', '.RrrrrrrrRRrrrR.', 'RrrrooooooorrrrR', 'RrrrodmmmmmorrrR', 'RrRrodmwwmmowrrR',
      '.Rrrodwkwkmowrr.', '.Rrrodmwwmmowr..', '..RrodmwmwmowR..', '...RodmmmmmowR..', '....odddddoow...', '.r..ooooooow.r..', '.r...owwwwww.r..', '......oooooo....'],
  ],
}
