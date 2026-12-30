// 装備アイコンの絵：双剣（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 火の双短剣（コモン）
    ['................', '................', '..oo........oo..', '..olo......olo..', '..omlo....olmo..', '...omlo..olmo...', '....omloolmo....', '.....omolmo.....',
      '....n.olmo.n....', '....nnlmolnn....', '....NnnoonnN....', '...N..n..n..N...', '..N..........N..', '................', '................', '................'],
    // 火2 種火の対刃（コモン）
    ['................', '...oo......oo...', '..olmo....odmo..', '.ollmmo..oddmmo.', '.ollmmo..oddmmo.', '.ollmmo..oddmmo.', '..olmo....odmo..', '..olmo....odmo..',
      '..olmo....odmo..', '.nnnnnn..nnnnnn.', '...Nn......nN...', '...Nn......nN...', '...nn......nn...', '................', '................', '................'],
    // 火3 火花の双刀（コモン）
    ['................', '.....oo..oo.....', '....olo..omo....', '....olo..omo....', '...olmo..odmo...', '...olmo..odmo...', '..olmo....odmo..', '..olmo....odmo..',
      '.olmo......odmo.', '.olmo......odmo.', 'nnnn........nnnn', 'nN............Nn', 'nN............Nn', 'nn............nn', '................', '................'],
    // 火4 炎の双剣（レア）
    ['oo............oo', 'olo..........olo', 'oylo........olyo', '.oyleo....oelyo.', '..oylo....olyo..', '..oeylo..olyeo..', '....oyloolyo....', '.....ooelyo.....',
      '......olyo......', '..y..olyolo..y..', '..yyolyooyloyy..', '...yyyo..oyyy...', '..nyyy....yyyn..', '.nn..y....y..nn.', 'nn............nn', '................'],
    // 火5 炎の対短剣（レア）
    ['................', '................', '..y...ll...ll...', 'Nnyllyylllyyllm.', 'Nnymyyymmyyymm..', '..y.mm...mm.....', '................', '................',
      '................', '................', '.....mm...mm.y..', '..mmyyymmyyymynN', '.mllyylllyyllynN', '...ll...ll...y..', '................', '................'],
    // 火6 溶岩の双鉈（レア）
    ['................', '.TTTTTT..TTTTTT.', 'Tttttye..eyttttT', 'Tttetye..eytettT', 'Ttettye..eyttetT', 'Tttetye..eytettT', 'Ttettye..eyttetT', 'Tttttye..eyttttT',
      'TTTTTe....eTTTTT', 'mm............dd', 'nN............Nn', 'nN............Nn', 'nn............nn', '................', '................', '................'],
    // 火7 火竜の双牙（エピック）
    ['....ooo..ooo....', '..oolyo..oymoo..', '.ollyo....oymmo.', '.olyo......oymo.', 'ollyo......oymmo', 'olyo........oymo', 'olyo........oymo', 'ollyo......oymmo',
      '.olyoo....ooymo.', '.ollyyo..oyymmo.', '..oolyo..oymoo..', '...yyyy..yyyy...', '...yryy..yyry...', '....nN....Nn....', '....nN....Nn....', '....yy....yy....'],
    // 火8 紅蓮の鎖刃（エピック）
    ['...o........o...', '..olo......omo..', '..olyo....oymo..', '.olyo......oymo.', '.olyo......oymo.', '..olyo....oymo..', '..olyo....oymo..', '.olyo......oymo.',
      '.yyyyy....yyyyy.', '..Nn........nN..', '..Nn........nN..', '..yy........yy..', '...s........s...', '....z......z....', '.....szsszs.....', '................'],
    // 火9 太陽の双剣（エピック）
    ['oo............oo', 'olo..........olo', 'oylo........olyo', '.oylo..yy..olyo.', '..oylo....olyo..', '...oyloyyolyo...', '....oyyeeyyo....', '...y.yewwey.y...',
      '...y.yewwey.y...', '..y..oyeeyo..y..', '..yyolyyyyloyy..', '...yrmo..omry...', '..nyyy.yy.yyyn..', '.nn..y....y..nn.', 'nn............nn', '................'],
    // 火10 火の鳥の双翼（レジェンダリー）
    ['m..............d', 'em............de', 'yem..........dey', 'eyem........deye', '.eyem......deye.', 'm.eyem....deye.d', 'emeyyem..deyyede', '.eyeyye..eyyeye.',
      'm.eyyye..eyyye.d', 'emeyyyy..yyyyede', '.eyyyyy..yyyyye.', '...yyyy..yyyy...', '....yry..yry....', '.....Nn..nN.....', '.....Nn..nN.....', '.....yy..yy.....'],
    // 火11 竜炎の双剣（レジェンダリー）
    ['ooo....e.....ooo', 'oylo..eye...olyo', 'oeyylo.y..olyyeo', '.oeyylo..olyyeo.', '..oeylloollyeo..', '...oeyloolyeo...', '....oeyolyeo....', '.....oolyeo.....',
      '.....olyeoo.....', '.y.yolyeoyloy.y.', '.yyyolyooyloyyy.', '..yyryo..oyryy..', '.Yyyyy....yyyyY.', '.YN.yy.rr.yy.NY.', 'YN.....rr.....NY', '................'],
    // 火12 日輪の双円刃（レジェンダリー）
    ['..........yy....', '.......y.eeee.y.', '........eeyyee..', '.......ey....ye.', '......yey....yey', '......yey....yey', '....yy.ey....ye.', '.y.eeee.yeyyee..',
      '..eeyyee.eeee.y.', '.ey....ye.yy....', 'yey....yey......', 'yey....yey......', '.ey....ye.......', '..eeyyee........', '.y.eeee.y.......', '....yy..........'],
    // 火13 業火の双王剣（ユニーク）
    ['ooo....w.....ooo', 'oywo..wyw...owyo', 'oeywlo.w..olwyeo', 'oeyywlo..olwyyeo', '..oeywleolwyeo..', '.e.oeywolwyeo.e.', 'eye.oeolwyeo.eye', '.e...olwyeo...e.',
      '....olwyeolo....', '.y.yolwyowloy.y.', '.yyyolyooyloyyy.', '.yyryyo..oyyryy.', '.yyyyy.ee.yyyyy.', '.YN.yyeyyeyy.NY.', 'YN.....rr.....NY', '................'],
    // 火14 鳳凰の巴刃（ユニーク）
    ['.....eeeee......', '...eeyyyyyee....', '..eyywwwwwyee...', '.eyww.....wyee..', '.eyw........yee.', 'yyyy............', 'yryy...rr....yy.', '.Nn...rwwr...nN.',
      '.Nn...rwwr...nN.', '.yy....rr...yyry', '............yyyy', '.mme........yem.', '..mmey.....yyem.', '...mmeyyyyyeem..', '....mmeeeeemm...', '......mmmmm.....'],
    // 火15 煉獄の双炎剣（ユニーク）
    ['...o........o...', '..oeo......oeo..', '..oyeo....oeyo..', '.oeywyo..oywyeo.', '.oeywyo..oywyeo.', 'oeywyo.ee.oywyeo', 'oeywyo.yy.oywyeo', '.oeywyo..oywyeo.',
      '.oeywyo..oywyeo.', 'oeywyo.ee.oywyeo', 'oeywyo.yy.oywyeo', 'yyyyyyy..yyyyyyy', '.yyryy....yyryy.', '..Nn........nN..', '..Nn........nN..', '..yy........yy..'],
  ],
  water: [
    // 水1 水の双短剣（コモン）
    ['................', '................', '.oo..........oo.', 'omlo........olmo', '.ommlo....olmmo.', '...ommloolmmo...', '....omloolmo....', '.....omolmo.....',
      '....S.olmo.S....', '....SSlmolSS....', '....zSSooSSz....', '...z..S..S..z...', '..z..........z..', '................', '................', '................'],
    // 水2 流れの双刀（コモン）
    ['................', '................', '................', '..S........oo...', 'zzSollllllllmo..', 'zzSommmmmmmmo...', '..S.oooooooo....', '................',
      '................', '....oooooooo.S..', '...ommmmmmmmoSzz', '..omlllllllloSzz', '...oo........S..', '................', '................', '................'],
    // 水3 さざ波の双刃（コモン）
    ['................', '................', '....ll....mm....', '..llm......dmm..', '.llm........dmm.', '.lm..........dm.', 'llm..........dmm', 'llm..........dmm',
      '.lm..........dm.', '.llm........dmm.', '..llmm....ddmm..', '....SSS..SSS....', '.....zS..Sz.....', '.....zS..Sz.....', '................', '................'],
    // 水4 波濤の双曲刀（レア）
    ['..www......www..', '.omllw....wllmo.', 'ommlo.w..w.olmmo', '.ommlo....olmmo.', '..omlo....olmo..', '...omlo..olmo...', '....omloolmo....', '.....omolmo.....',
      '......olmo......', '..S..olmolo..S..', '..SSolmoomloSS..', '...SSmo..omSS...', '..zSSS....SSSz..', '.zz..S....S..zz.', 'zz............zz', '................'],
    // 水5 氷柱の双剣（レア）
    ['...i........i...', '...i........i...', '..iw........wi..', '..iwi......iwi..', '..iwl......mwi..', '.iwwl......mwwi.', '.iwll.i..i.mmwi.', '.iwlli....immwi.',
      '.iwllm....dmmwi.', 'iiwllmi..idmmwii', '.SSSSSS..SSSSSS.', '...zS......Sz...', '...zS......Sz...', '...SS......SS...', '................', '................'],
    // 水6 三叉の双釵（レア）
    ['................', '...oo......oo...', '...lm......dm...', '...lm......dm...', '...lm......dm...', '...lm......dm...', '.o.lm.o..o.dm.o.', '.l.lm.m..d.dm.m.',
      '.l.lm.m..d.dm.m.', '.lllmmm..dddmmm.', '..ollmo..odmmo..', '...Sz......zS...', '...Sz......zS...', '...Sz......zS...', '...yy......yy...', '................'],
    // 水7 氷輪の双円刃（エピック）
    ['..........ii....', '.......i.llmm.i.', '........lwllmm..', '.......lw....md.', '......ill....mdi', '......ill....ddi', '....ii.lm....dd.', '.i.llmm.immddd..',
      '..lwllmm.mmdd.i.', '.lw....md.ii....', 'ill....mdi......', 'ill....ddi......', '.lm....dd.......', '..mmmddd........', '.i.mmdd.i.......', '....ii..........'],
    // 水8 錨鎖の双鉤（エピック）
    ['..lll......mmm..', '.lmmml....mdddm.', 'lm..lm....dm..dm', 'l...lm....dm...m', '....lm....dm....', '....lm....dm....', '....lm....dm....', '....lm....dm....',
      '..S.lm....dm.S..', '..SSSS....SSSS..', '....bb....bb....', '....bb....bb....', '....yy....yy....', '.....s....s.....', '......zssz......', '................'],
    // 水9 鮫牙の双剣（エピック）
    ['oo............oo', 'olo..........olo', 'omlow......wolmo', 'womlo......olmow', '..omlow..wolmo..', '..womlo..olmow..', '....omloolmo....', '.....omolmo.....',
      '......olmo......', '..c..olmolo..c..', '..SSolmoomloSS..', '...SSmo..omSS...', '..zScS.wi.ScSz..', '.zz..S.ic.S..zz.', 'zz............zz', '................'],
    // 水10 海神の双剣（レジェンダリー）
    ['ooo...y..y...ooo', 'oclo..yyyy..olco', 'omclo..cc..olcmo', '.omclo....olcmo.', '..omclo..olcmo..', '...omcloolcmo...', '....omcolcmo....', '.....oolcmo.....',
      '.....olcmoo.....', '.y.yolcmocloy.y.', '.yyyolcoocloyyy.', '..yycyo..oycyy..', '.Yyyyy....yyyyY.', '.Yb.yy.ww.yy.bY.', 'Yb.....ww.....bY', '................'],
    // 水11 大波の双刃（レジェンダリー）
    ['...www....www...', '.wwlllw..wmmmww.', 'wllmmlw..wmddmmw', 'wlmmo.w..w.oddmw', 'llmo........odmm', 'lmmo........oddm', 'lmmo........oddm', 'lmmmo......odddm',
      'olmmo......oddmo', '.olmmo....oddmo.', '.oolmmo..oddmoo.', '...yyyy..yyyy...', '...ycyy..yycy...', '....Yy....yY....', '....Yy....yY....', '....yy....yy....'],
    // 水12 氷晶の双翼刃（レジェンダリー）
    ['................', 'i..............i', 'wi...i....i...iw', 'iwi..wi..iw..iwi', '.iwi.wl..mw.iwi.', '..iwiwl..mwiwi..', 'i..iwwl..mwwi..i', 'wi..iwl..mwi..iw',
      'iwiiwll..mmwiiwi', '.iwwllm..dmmwwi.', '..illmm..ddmmi..', '...yyyy..yyyy...', '...yiyy..yyiy...', '....bb....bb....', '....bb....bb....', '....yy....yy....'],
    // 水13 海竜の双王剣（ユニーク）
    ['ooo....w.....ooo', 'owio..wiw...oiwo', 'ocwilo.w..oliwco', 'omcwilo..oliwcmo', '..ocwilwoliwco..', '.c.ocwioliwco.c.', 'c.c.ocoliwco.c.c', '.c...oliwco...c.',
      '....oliwcolo....', '.y.yoliwoiloy.y.', '.yyyoliooiloyyy.', '.yycyyo..oyycyy.', '.yyyyy.ww.yyyyy.', '.Yb.yywiiwyy.bY.', 'Yb.....cc.....bY', '................'],
    // 水14 渦潮の双曲刀（ユニーク）
    ['..........wwww..', '...y....oolliiw.', '...yy.oolliwwcw.', 'Ybbyyolliwwccmo.', 'Ybbyyliwwccmmo..', '...yyoccmmmoo...', '...y..ooooo.....', '.......wi.......',
      '.......ic.......', '.....ooooo..y...', '...oommmccoyy...', '..ommccwwilyybbY', '.omccwwilloyybbY', '.wcwwilloo.yy...', '.wiilloo....y...', '..wwww..........'],
    // 水15 氷河の双大牙（ユニーク）
    ['.....ii..ii.....', '....iwi..iwi....', '...iwli..imwi...', '..iwwli..imwwi..', '..iwlmi..idmwi..', '..iwlmi..idmwi..', '.iwwli....imwwi.', '.iwlmi....idmwi.',
      '.iwlmi.ww.idmwi.', 'iwwli.wwww.imwwi', 'iwlmi..ww..idmwi', 'yyyyyy....yyyyyy', 'yycyy......yycyy', '.bb..........bb.', '.bb..........bb.', '.yy..........yy.'],
  ],
  thunder: [
    // 雷1 雷の双短剣（コモン）
    ['................', '................', '..oo........oo..', '..olo......olo..', '..omlo....olmo..', '...omlo..olmo...', '....omlollmo....', '......olmo......',
      '...z.olmolo.z...', '...zzlmoomlzz...', '...Szzo..ozzS...', '..S..z....z..S..', '.S............S.', '................', '................', '................'],
    // 雷2 電光の双刀（コモン）
    ['................', '..........oo....', '.........olo....', '.......olmo.....', '......olmo...oo.', '.....olmo...olo.', '....olmo..olmo..', '..z.omo..olmo...',
      '..zzmo..olmo....', '..Szz..olmo.....', '.S.z.z.omo......', 'S....zzmo.......', '.....Szz........', '....S.z.........', '...S............', '................'],
    // 雷3 避雷の双針（コモン）
    ['................', '...s........s...', '...s........s...', '...s........s...', '...sS......Ss...', '...sS......Ss...', '...sS......Ss...', '...sS......Ss...',
      '...sS......Ss...', '...sS......Ss...', '.mlllmm..ddmmmd.', '...lm......dm...', '...zS......Sz...', '...zS......Sz...', '...mm......dd...', '................'],
    // 雷4 稲妻の双剣（レア）
    ['lo............ol', 'mlo..........olm', '.mlo........olm.', '..mllo....ollm..', '..mmmmo..ommmm..', '....mlo..olm....', '.....mloolm.....', '......ollm......',
      '.....ommmmo.....', '.....olmmlo.....', '..S.olm..mlo.S..', '..SSlm....mlSS..', '..zSSS....SSSz..', '.zz..S....S..zz.', 'zz............zz', '................'],
    // 雷5 雷の双鉤爪（レア）
    ['................', '................', 'o.o.o......o.o.o', 'l.l.l......m.m.m', 'l.l.l......m.m.m', '.l.l.l....m.m.m.', '.l.l.l....m.m.m.', '.m.m.m....d.d.d.',
      '.m.m.m....d.d.d.', '.SSSSS....SSSSS.', '.zSsSz....zSsSz.', '.SSSSS....SSSSS.', '..z.z......z.z..', '..zzz......zzz..', '................', '................'],
    // 雷6 電磁の双輪（レア）
    ['..........ss....', '.......s.llmm.s.', '........llllmm..', '.......ll....md.', '......sll.cc.mds', '......smm.cc.dds', '....ss.mm....dd.', '.s.llmm.smmddd..',
      '..llllmm.mmdd.s.', '.ll....md.ss....', 'sll.cc.mds......', 'smm.cc.dds......', '.mm....dd.......', '..mmmddd........', '.s.mmdd.s.......', '....ss..........'],
    // 雷7 コイルの双剣（エピック）
    ['...oo......oo...', '..olmo....odmo..', '..olmo....odmo..', '.sSSSSz..zSSSSs.', '..olmo.cc.odmo..', '..olmoc..codmo..', '.sSSSSz..zSSSSs.', '..olmo.cc.odmo..',
      '..olmoc..codmo..', '.sSSSSz..zSSSSs.', '..olmo....odmo..', '.yyyyyy..yyyyyy.', '...zS......Sz...', '...zS......Sz...', '...cc......cc...', '................'],
    // 雷8 プラズマ双剣（エピック）
    ['oo............oo', 'olo.....c....olo', 'omlo...c....olmo', '.omlo...c..olmo.', '..omlo....olmo..', '...omlcccclmo...', '....ocwwccco....', '.....cwcccc.....',
      '.....cccccb.....', '..S..ccccbb..S..', '..SSolcbbbloSS..', '...SSmo..omSS...', '..zScS.c..ScSz..', '.zz..S..c.S..zz.', 'zz............zz', '................'],
    // 雷9 雷霆の双牙（エピック）
    ['....ol....mo....', '...olm....dmo...', '..ollm....dmmo..', '.ollm......dmmo.', '.ommmmo..oddddo.', '...ollm..dmmo...', '..ollm....dmmo..', '.ollm......dmmo.',
      'ollm........dmmo', 'ommmmo....oddddo', '..ollm....dmmo..', '.yyyyy....yyyyy.', '..ycy......ycy..', '..zS........Sz..', '..zS........Sz..', '................'],
    // 雷10 雷神の双剣（レジェンダリー）
    ['ooo....cc....ooo', 'olwo..cc....owlo', 'omlwo..cc..owlmo', '.omlwol.clowlmo.', '..omlwo..owlmo..', '...omlwoowlmo...', '....omlowlmo....', '.....oowlmo.....',
      '.....owlmoo.....', '.y.yowlmolwoy.y.', '.yyyowloolwoyyy.', '..yycyo..oycyy..', '.Yyyyy....yyyyY.', '.Yz.yy.cc.yy.zY.', 'Yz.....cc.....zY', '................'],
    // 雷11 雷鳥の双翼刀（レジェンダリー）
    ['................', '...y.......ooo..', '...yy...oowwwlo.', 'zSSyywwwwlllmmo.', 'zSSyylmlmlmmmo..', '...yy.m.m.m.....', '...y............', '................',
      '................', '............y...', '.....m.m.m.yy...', '..ommmlmlmlyySSz', '.ommlllwwwwyySSz', '.olwwwoo...yy...', '..ooo.......y...', '................'],
    // 雷12 雷太鼓の巴刃（レジェンダリー）
    ['.....mmmmm......', '...mmlllllmm....', '..mllwwwwwlmm...', '.mlww.....wlmm..', '.mlw........lmm.', 'SSSS............', 'ScSS..yyyy...SS.', '.zS..yccyyy..Sz.',
      '.zS..yyyccy..Sz.', '.SS...yyyy..SScS', '............SSSS', '.bbc........wcb.', '..bbcw.....wwcb.', '...bbcwwwwwccb..', '....bbcccccbb...', '......bbbbb.....'],
    // 雷13 雷帝の双王剣（ユニーク）
    ['.wo...y..y...ow.', 'owwo..yyyy..owwo', '.olwwo.cc.owwlo.', 'omlwwoc..cowwlmo', '..omlwwoowwlmo..', '.w.omlwowwlmo.w.', 'www.omowwlmo.www', '.w...owwlmo...w.',
      '....owwlmowo....', '.y.yowwlowwoy.y.', '.yyyowloolwoyyy.', '.yycyyo..oyycyy.', '.yyyyy.cc.yyyyy.', '.Yz.yy..c.yy.zY.', 'Yz.....c......zY', '................'],
    // 雷14 天雷の双牙（ユニーク）
    ['................', 'lw.....cc.....wm', 'lwm...cwwc...dwm', '.lwm..cwwc..dwm.', '.lwwm..cc..dwwm.', 'llwwmm....ddwwmm', '..lwwm.cc.dwwm..', '...lwm....dwm...',
      '...lwwm..dwwm...', '....lwm..dwm....', '..yyyyy..yyyyy..', '....ycy..ycy....', '.....zS..Sz.....', '.....zS..Sz.....', '.....yy..yy.....', '................'],
    // 雷15 迅雷の双閃刃（ユニーク）
    ['..........oo..w.', '........owlo.www', '.......owwlo..w.', '......owwlo.....', '.....owwlo.c..oo', '....owwlo.c.owlo', '...owwlo...owwlo', '.y.owlo.c.owwlo.',
      '.yyylo.c.owwlo..', '.ycyy...owwlo...', 'zSyy.c.owwlo....', 'zS.ycy.owlo.....', '.....yyylo......', '.w...ycyy.......', 'www.zSyy........', '.w..zS.y........'],
  ],
  earth: [
    // 土1 石の双短剣（コモン）
    ['................', '................', '................', '..TT........TT..', '..TtsT....TstT..', '...TttsTTsttT...', '....TttTsttT....', '.....TTsttT.....',
      '......TttT......', '....m.TtTT.m....', '....mmtTTtmm....', '....dmm..mmd....', '...d.m....m.d...', '..d..........d..', '................', '................'],
    // 土2 骨の双短剣（コモン）
    ['................', '................', '...s........s...', '..sw........ws..', '..sws......sws..', '..sws......sws..', '..sws......sws..', '..sws......sws..',
      '..sws......sws..', '.nnnnn....nnnnn.', '..sws......sws..', '..sws......sws..', '..sss......sss..', '..s.s......s.s..', '................', '................'],
    // 土3 石器の双刃（コモン）
    ['................', '................', '................', 'nNnNtsssssssst..', 'nNnNttttttttt...', '....Ttttttt.....', '.....TTTT.......', '................',
      '................', '.......TTTT.....', '.....ttttttT....', '...tttttttttNnNn', '..tsssssssstNnNn', '................', '................', '................'],
    // 土4 翠晶の双剣（レア）
    ['GG............GG', 'GwG..........GwG', 'GgwG........GwgG', 'GggwG......GwggG', '.GggwG....GwggG.', '..GggwG..GwggG..', '....GgwGGwgG....', '.....GgGwgG.....',
      '......GwgG......', '..m..GwgGwG..m..', '..mmGwgGGgwGmm..', '...mmgG..Ggmm...', '..dmmm....mmmd..', '.dd..m....m..dd.', 'dd............dd', '................'],
    // 土5 牙の双刀（レア）
    ['.....s....s.....', '....sw....ws....', '...sws....sws...', '..swws....swws..', '.swws......swws.', '.swws......swws.', 'swws........swws', 'swws........swws',
      'swwss......sswws', '.swwss....sswws.', '.sswwws..swwwss.', '..mmmmm..ddddd..', '....Nn....nN....', '....Nn....nN....', '....mm....dd....', '................'],
    // 土6 双葉の対刃（レア）
    ['................', '.GG..........GG.', 'GggG........GggG', 'GgwgG......GgwgG', 'GggwgG....GgwggG', '.GggwgG..GgwggG.', '..GggwG..GwggG..', '...GGgG..GgGG...',
      '.....nN..Nn.....', '....mmm..ddd....', '.....nN..Nn.....', '.....nN..Nn.....', '.....nN..Nn.....', '.....mm..dd.....', '................', '................'],
    // 土7 琥珀の双輪（エピック）
    ['..........tt....', '.......t.yyee.t.', '........ywyyee..', '.......yy....eY.', '......tyy....eYt', '......tee....YYt', '....tt.ee....YY.', '.t.yyee.teeYYY..',
      '..ywyyee.eeYY.t.', '.yy....eY.tt....', 'tyy....eYt......', 'tee....YYt......', '.ee....YY.......', '..eeeYYY........', '.t.eeYY.t.......', '....tt..........'],
    // 土8 蔦の鎖刃（エピック）
    ['.oo..........oo.', 'ollo........ommo', 'olmo........odmo', 'olmmo......oddmo', '.olmo......odmo.', '.olmmo....oddmo.', '..olmo....odmo..', '..olmo....odmo..',
      '.nnnnn....nnnnn.', '...Nn......nN...', '...Nn......nN...', '...gG......Gg...', '...G..g..g..G...', '....GgG..GgG....', '.....G.GG.G.....', '................'],
    // 土9 琥珀の双剣（エピック）
    ['YY............YY', 'YyY..........YyY', 'YwyY........YywY', 'YewyY......YyweY', '..YeyyY..YyyeY..', '...YekyYYykeY...', '....YeyYyyeY....', '.....YYyyeY.....',
      '......YyeY......', '..m..YyeYyY..m..', '..mmYyeYYeyYmm..', '...mgeY..Yegm...', '..dmmm.ee.mmmd..', '.dd..m.ey.m..dd.', 'dd............dd', '................'],
    // 土10 大地の双剣（レジェンダリー）
    ['ooo...g..g...ooo', 'ollo...gg...ollo', 'omglo..GG..olgmo', '.omllo....ollmo.', '..omglo..olgmo..', '...omlloollmo...', '....omgolgmo....', '.....oollmo.....',
      '.....olgmoo.....', '.y.yollmolloy.y.', '.yyyolmoomloyyy.', '..yygyo..oygyy..', '.Yyyyy....yyyyY.', '.YN.yy.gg.yy.NY.', 'YN.....GG.....NY', '................'],
    // 土11 翡翠の双牙刀（レジェンダリー）
    ['..........GG..g.', '........GwgG.gG.', '.......GwggG....', '......GwggG.....', '.....GwggG....GG', '....GwggG...GwgG', '...GwggG...GwggG', '.y.GwgG...GwggG.',
      '.yyygG...GwggG..', '.yeyy...GwggG...', 'NnyY...GwggG....', 'Nn.y.y.GwgG.....', '.....yyygG......', '.....yeyy.......', '.Gg.NnyY........', '.g..Nn.y........'],
    // 土12 竜骨の巴刃（レジェンダリー）
    ['.....sssss......', '...sswwwwwss....', '..swwssssswss...', '.swss.....swss..', '.sws........wss.', 'yyyy............', 'ygyy...ee....yy.', '.Nn...eyye...nN.',
      '.Nn...eyye...nN.', '.yy....ee...yygy', '............yyyy', '.ddm........lmd.', '..ddml.....llmd.', '...ddmlllllmmd..', '....ddmmmmmdd...', '......ddddd.....'],
    // 土13 地母神の双王剣（ユニーク）
    ['ooo..gg..gg..ooo', 'owgo..gGGg..ogwo', 'oGwglo.GG.olgwGo', 'oGgwglo..olgwgGo', '..oGwglgolgwGo..', '.g.oGwgolgwGo.g.', 'gGg.oGolgwGo.gGg', '.g...olgwGo...g.',
      '....olgwGolo....', '.y.yolgwogloy.y.', '.yyyolgoogloyyy.', '.yygyyo..oyygyy.', '.yyyyy.ee.yyyyy.', '.YN.yyeyyeyy.NY.', 'YN.....ee.....NY', '................'],
    // 土14 巨人の双鉈（ユニーク）
    ['....TTTTTTT.....', '...TtttstttTT...', 'YyyTttttttsttTT.', 'NnyTtsttttttggwT', 'YyyTggggggggggT.', '...TTTTTTTTTTT..', '.......yy.......', '......yeey......',
      '......yeey......', '.......yy.......', '..TTTTTTTTTTT...', '.TggggggggggTyyY', 'TwggttttttstTynN', '.TTttsttttttTyyY', '...TTtttstttT...', '.....TTTTTTT....'],
    // 土15 金剛の双晶剣（ユニーク）
    ['...G...ww...G...', '..GwG.wwww.GwG..', '..GwgG.ww.GgwG..', '.GwwgG....GgwwG.', '.GwggG....GggwG.', '.GwggGG..GGggwG.', '.GwgggG..GgggwG.', '.GwggG....GggwG.',
      'GGwggG....GggwGG', 'GgGggGG..GGggGgG', 'yyyyyyy..yyyyyyy', '.yyeyy....yyeyy.', '..Nn........nN..', '..Nn........nN..', '..yy........yy..', '................'],
  ],
  light: [
    // 光1 光の双短剣（コモン）
    ['................', '................', '..w..........w..', '..wo........ow..', '..lwo......owl..', '...lwo....owl...', '....lwo..owl....', '.....lwoowl.....',
      '......lowl......', '....y.owlo.y....', '....yyyllyyy....', '....nyy..yyn....', '...n.y....y.n...', '..n..........n..', '................', '................'],
    // 光2 白羽の双刀（コモン）
    ['................', 'ww............ww', 'owl..........mwo', '.owl........mwo.', '.owl........mwo.', '..owl......mwo..', '..owl......mwo..', '...owl....mwo...',
      '...owl....mwo...', '....owl..mwo....', '...yyyy..yyyy...', '.....n....n.....', '......n..n......', '......y..y......', '................', '................'],
    // 光3 白銀の双剣（コモン）
    ['................', '................', '...ww......ww...', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..',
      '..owlo....omwo..', '.yyyyyy..yyyyyy.', '...nn......nn...', '...nn......nn...', '...yy......yy...', '................', '................', '................'],
    // 光4 星の双剣（レア）
    ['oo............oo', 'owo..........owo', 'olwo........owlo', '.olwo......owlo.', '..olwo.ww.owlo..', '...olwowwowlo...', '....olwwwwlo....', '....wwwyywww....',
      '....wwwyywww....', '..y..owwwwo..y..', '..yyowlwwlwoyy..', '...yylowwolyy...', '..nyyy....yyyn..', '.nn..y....y..nn.', 'nn............nn', '................'],
    // 光5 三日月の双刃（レア）
    ['................', '................', '.ww..........ww.', '..wll......mmw..', '...wll....mmw...', '....wlm..dmw....', '..y.wlm..dmw.y..', '..yyylm..dmyyy..',
      '..yyylm..dmyyy..', '..y.wlm..dmw.y..', '....wlm..dmw....', '...wll....mmw...', '..wll......mmw..', '.ww..........ww.', '................', '................'],
    // 光6 光輪の双円刃（レア）
    ['......w...ww...w', '.......wwwyywww.', '.......wyy..yyw.', '.......wy....yw.', '......wy......yw', '......wy......yw', 'w...ww.wyw...yw.', '.wwwyywwwy..yyw.',
      '.wyy..yywwyywww.', '.wy...wyw.ww...w', 'wy......yw......', 'wy......yw......', '.wy....yw.......', '.wyy..yyw.......', '.wwwyywww.......', 'w...ww...w......'],
    // 光7 天使の双翼刃（エピック）
    ['................', 'w..............w', 'ww............ww', 'wlw..........wmw', 'swlw........wmws', '.swlw......wmws.', 'w.swlw....wmws.w', 'wwwslw....wmswww',
      '.swwwlw..wmwwws.', 'w.swwlw..wmwws.w', 'swwwwww..wwwwwws', '.ssyyyy..yyyyss.', '....ycy..ycy....', '.....n....n.....', '.....y....y.....', '................'],
    // 光8 虹の双剣（エピック）
    ['ww.....w......ww', 'wpw...www....wpw', 'wppw...w....wppw', '.wccw......wccw.', '..wccw....wccw..', '...wggw..wggw...', '....wggwwggw....', '.....wywyyw.....',
      '......weew......', '..y..wrrwrw..y..', '..yywrrwwrrwyy..', '...yyrw..wryy...', '..nyyy....yyyn..', '.nn..y....y..nn.', 'nn............nn', '................'],
    // 光9 祈りの鎖刃（エピック）
    ['...ww......ww...', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', '..owlo....omwo..', 'yyyyyyy..yyyyyyy',
      '...yy......yy...', '...nn......nn...', '...yy......yy...', '...y........y...', '....y......y....', '.....y....y.....', '......yccy......', '................'],
    // 光10 聖騎士の双剣（レジェンダリー）
    ['ooo...yyyy...ooo', 'olwo.y....y.owlo', 'olywo.yyyy.owylo', '.olywo....owylo.', '..olywo..owylo..', '...olywoowylo...', '....olyowylo....', '.....oowylo.....',
      '.....owyloo.....', '.y.yowyloywoy.y.', '.yyyowloolwoyyy.', '..yybyo..oybyy..', '.Yyyyy....yyyyY.', '.Yb.yy.bb.yy.bY.', 'Yb.....cc.....bY', '................'],
    // 光11 日月の双刃（レジェンダリー）
    ['................', '...y........w...', '..yey......wsw..', '..yey......wsw..', '..yey......wsw..', '..yey......wsw..', '..yey......wsw..', 'y.yey.y....wsw..',
      '.yyyyy...w.wsw.w', 'yyeeeyy..ww.S.ww', '.yyyyy....wwSww.', 'y..N..y....www..', '...N........b...', '...y........w...', '................', '................'],
    // 光12 極光の双曲刀（レジェンダリー）
    ['................', '...y.......wwww.', '...yy...wwgggcw.', 'nnyyywwggccppw..', 'nnyyygcccppww...', '...yywwwwww.....', '...y............', '................',
      '................', '............y...', '.....wwwwwwyy...', '...wwppcccgyyynn', '..wppccggwwyyynn', '.wcgggww...yy...', '.wwww.......y...', '................'],
    // 光13 天帝の双王剣（ユニーク）
    ['ooo...yyyy...ooo', 'owwo.y....y.owwo', 'olwywoyyyyowywlo', '.olwywo..owywlo.', '..olwywoowywlo..', '.w.olwyowywlo.w.', 'www.olowywlo.www', '.w...owywlo...w.',
      '....owywlowo....', '.w.yowywoywoy.w.', '.wwyowyooywoyww.', '.wyycyo..oycyyw.', '.wyyyy.cc.yyyyw.', '.Yb.ywcwwcwy.bY.', 'Yb.....cc.....bY', '................'],
    // 光14 熾天使の双剣（ユニーク）
    ['......yyyy......', '.....y....y.....', '......yyyy......', '.....w....w.....', 'w...owl..mwo...w', 'ww..owl..mwo..ww', 'www.owl..mwo.www', 'wwwwowl..mwowwww',
      '.wwwowl..mwowww.', 'w.wwowl..mwoww.w', '.wwyyyy..yyyyww.', '..w.yc....cy.w..', '.....n....n.....', '.....n....n.....', '.....y....y.....', '................'],
    // 光15 星辰の巴刃（ユニーク）
    ['.....YYYYY.....w', '...YYyyyyyYY....', '..YyywwwwwyYY...', '.Yyww.....wyYY..', '.Yyw........yYY.', 'yyyy...ww.......', 'ycyy...ww....yy.', '.nN..wwyyww..Nn.',
      '.nN..wwyyww..Nn.', '.yy....ww...yycy', '.......ww...yyyy', '.SSs........wsS.', '..SSsw.....wwsS.', '...SSswwwwwssS..', '....SSsssssSS...', 'w.....SSSSS.....'],
  ],
  dark: [
    // 闇1 闇の双短剣（コモン）
    ['................', '................', '..l..........l..', '..ml........lm..', '..dml......lmd..', '...dmlm..mlmd...', '....dml..lmd....', '.....dmmlmd.....',
      '......dlmd......', '....v.lmdl.v....', '....vvvddvvv....', '....zvv..vvz....', '...z.v....v.z...', '..z..........z..', '................', '................'],
    // 闇2 鉤の双刃（コモン）
    ['................', '................', '...ll......mm...', '..lmd......ddm..', '.lmd........ddm.', '.lmd........ddm.', 'lmd..........ddm', 'lmd..........ddm',
      '.lmd........ddm.', '.lmmd......dddm.', '..vvvv....vvvv..', '....zz....zz....', '...z..z..z..z...', '....zz....zz....', '................', '................'],
    // 闇3 忍びの双苦無（コモン）
    ['...........l....', '..........lm....', '........llmd....', '.......lmmd...l.', '......lmd....lm.', '......SS...llmd.', '.....S....lmmd..', '....S....lmd....',
      '...S.....SS.....', '..SSS...S.......', '.S.S...S........', 'SSS...S.........', '.....SSS........', '....S.S.........', '...SSS..........', '................'],
    // 闇4 いばらの双剣（レア）
    ['oo............oo', 'omo..........omo', 'odmor......romdo', 'rodmo......omdor', '..odmor..romdo..', '..rodmo..omdor..', '....odmoomdo....', '.....odomdo.....',
      '......omdo......', '..v..omdomo..v..', '..vvomdoodmovv..', '...vvdo..odvv...', '..zvrv.r..vrvz..', '.zz..v.rr.v..zz.', 'zz.....rr.....zz', '................'],
    // 闇5 蝙蝠の双翼刃（レア）
    ['................', 'l..............m', 'ml............md', 'mml..........mdd', 'mdml........mddd', 'm.dml......mdd.d', '..mdml....mddd..', '.mmddml..mddddd.',
      '.m.mddl..mddd.d.', '...m.dm..dd.d...', '...vvvv..vvvv...', '.....rv..vr.....', '.....zz..zz.....', '.....zz..zz.....', '................', '................'],
    // 闇6 死神の双鎌（レア）
    ['................', '..mmm......mmm..', '.mllmz....zmllm.', 'mlmm.Sz..zS.mmlm', 'lmm...SzzS...mml', 'lm.....zS.....ml', 'lm....zSSz....ml', 'lm...zS..Sz...ml',
      'dm..zS....Sz..md', '.m.zS......Sz.m.', '.dzS........Szd.', '.zS..........Sz.', 'vS............Sv', 'v..............v', '................', '................'],
    // 闇7 髑髏の双剣（エピック）
    ['oo............oo', 'omo..........omo', 'odmo........omdo', '.odmo......omdo.', '..odmowwwwomdo..', '...odwwwwwwdo...', '....owkwwkwo....', '.....wkwwkw.....',
      '.....wwkkww.....', '..s..owwwwo..s..', '..ssomwkwkmoss..', '...ssdo..odss...', '..vsss....sssv..', '.vv..s....s..vv.', 'vv............vv', '................'],
    // 闇8 呪鎖の双刃（エピック）
    ['..v.............', 'zSvllllllllllr..', 'zSvmmmmmmmmdd...', 's.v.............', '.S..............', '..s.............', '...Ss...........', '.....SsS........',
      '........SsS.....', '...........sS...', '.............s..', '..............S.', '.............v.s', '...ddmmmmmmmmvSz', '..rllllllllllvSz', '.............v..'],
    // 闇9 邪眼の双輪（エピック）
    ['.......m..mm..m.', '........mmmmdd..', '.......mmwwwwdd.', '.......mwwrrwwd.', '......mmwrkkrwdd', '......mmwrkkrwdd', '.m..mm.mmwrrwwd.', '..mmmmddmwwwwdd.',
      '.mmwwwwddmdddd..', '.mwwrrwwd.dd..d.', 'mmwrkkrwdd......', 'mmwrkkrwdd......', '.mwwrrwwd.......', '.mmwwwwdd.......', '..mmdddd........', '.m..dd..d.......'],
    // 闇10 魔王の双剣（レジェンダリー）
    ['ooo..m....m..ooo', 'orlo.mm..mm.olro', 'odrlo.mrrm.olrdo', '.odrlo....olrdo.', '..odrlollolrdo..', '...odrloolrdo...', '....odrolrdo....', '.....oolrdo.....',
      '.....olrdoo.....', '.y.yolrdorloy.y.', '.yyyolroorloyyy.', '..yyryo..oyryy..', '.Yyyyy....yyyyY.', '.Yv.yy.rr.yy.vY.', 'Yv.....rr.....vY', '................'],
    // 闇11 月蝕の双刃（レジェンダリー）
    ['...ll......mm...', '..llmm....ddmm..', '.lmm........ddm.', '.lm...rrrr...dm.', 'lmm..rkkkkr..ddm', 'lm...rkkkkr...dm', 'lm...rkkkkr...dm', 'lmm..rkkkkr..ddm',
      '.lm...rrrr...dm.', '.lmm........ddm.', '..llmm....ddmm..', '....yyy..yyy....', '....yry..yry....', '.....vv..vv.....', '.....vv..vv.....', '.....yy..yy.....'],
    // 闇12 悪魔の双爪（レジェンダリー）
    ['................', '................', 'r.r.r......r.r.r', 'l.l.l......m.m.m', 'l.l.l......m.m.m', 'lmlmlm....dmdmdm', '.lmlmlm..dmdmdm.', '.mmmmmm..dddddd.',
      '.mdmdmd..dddddd.', '.yyyyyy..yyyyyy.', '.yryyry..yryyry.', '.yyyyyy..yyyyyy.', '..vvvv....vvvv..', '..vvvv....vvvv..', '................', '................'],
    // 闇13 冥王の双王剣（ユニーク）
    ['ooo..wwwwww..ooo', 'orlo.wkwwkw.olro', 'omwrlowwwwolrwmo', 'omrwrlwkkwlrwrmo', '..omwrllolrwmo..', '.r.omwrolrwmo.r.', 'rwr.omolrwmo.rwr', '.r...olrwmo...r.',
      '....olrwmolo....', '.y.yolrworloy.y.', '.yyyolroorloyyy.', '.yyryyo..oyyryy.', '.yyyyy.rr.yyyyy.', '.Yv.yyrwwryy.vY.', 'Yv.....rr.....vY', '................'],
    // 闇14 輪廻の双鎌（ユニーク）
    ['.....lllll......', '...llmmmmmll....', '..lmmrrrrrmll...', '.lmrr.....rmll..', '.lmr........mll.', 'yyyy............', 'yryy..wwww...yy.', '.vv...kwwk...vv.',
      '.vv...wwww...vv.', '.yy...wkkw..yyry', '............yyyy', '.rrR........RRr.', '..rrRR.....RRRr.', '...rrRRRRRRRRr..', '....rrRRRRRrr...', '......rrrrr.....'],
    // 闇15 深淵の双牙（ユニーク）
    ['..l....rr....m..', '.lml..rwwr..mdm.', '.lmd.l.rr.m.ddm.', 'llmdlm....dmddmm', 'lmmdmd....dddddm', '.lmrdd....ddrdm.', 'llmrd.l..m.drdmm', 'lmmrdlm..dmdrddm',
      '.lmrdmd..dddrdm.', '.lmmdd....ddddm.', 'yylmdyy..yyddmyy', '.yyyyy....yyyyy.', '..yry......yry..', '..vv........vv..', '..vv........vv..', '..yy........yy..'],
  ],
}
