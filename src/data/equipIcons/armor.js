// 装備アイコンの絵：鎧（16×16。属性6つ × 15個）
// 並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// 文字の意味と色、どの装備がどの絵になるかは src/data/equipIcons.js
export default {
  fire: [
    // 火1 赤布の服（コモン）
    ['................', '................', '..oooo....oooo..', '.ollmmo..oddmmo.', 'olmmmmmoodddddmo', 'olmoommmdddoodmo', '.oo.olmmddmo.oo.', '....olmmddmo....',
      '....olmmddmo....', '....onnnnnno....', '....olmmddmo....', '...ollmmddmmo...', '...olmmmdddmo...', '...olmmmdddmo...', '...oooooooooo...', '................'],
    // 火2 革の胴着（コモン）
    ['................', '................', '..mmm......ddd..', '..NnnN....NnnN..', '..NnnnN..NnnnN..', '...NnnnNNnnnN...', '...NnnnyynnnN...', '...NnnnNNnnnN...',
      '..NnnnnyynnnnN..', '..NnnnnNNnnnnN..', '..ommmmmdddddo..', '..NnnnnNNnnnnN..', '..NnnnnNNnnnnN..', '..NNNNNNNNNNNN..', '................', '................'],
    // 火3 鍛冶の前掛け（コモン）
    ['................', '......NNNN......', '.....N....N.....', '....N......N....', '....oooooooo....', '....olmmddmo....', '....olmmddmo....', '.NNNolmmddmoNNN.',
      'N..oolmmddmoo..N', '...ollmmddmmo...', '..olmmmmddddmo..', '..olmNNNNNNdmo..', '..olmNnnnnNdmo..', '..olmmmmddddmo..', '..oooooooooooo..', '................'],
    // 火4 炎の胸当て（レア）
    ['................', '................', '..ooo......ooo..', '.ollmo....odmmo.', '.olmmmoooodddmo.', '.olmmmmyyddddmo.', '..olmmyyyyddmo..', '..olmmywwyddmo..',
      '..olmyywwyydmo..', '...olmyyyydmo...', '...olmmyyddmo...', '...olmmmdddmo...', '..oollmmddmmoo..', '..olmmmmddddmo..', '..oooooooooooo..', '................'],
    // 火5 火の粉のローブ（レア）
    ['................', '.....oooooo.....', '....olmmddmo....', '...ooolmdmooo...', '..olmmooooddmo..', '.olmmmmmdddddmo.', 'olmmmommddodddmo', 'olmo.olmdmo.odmo',
      'ooo..olmdmo..ooo', '....olmmddmo....', '....oyyyyyyo....', '...olmmmdddmo...', '...olmmmdddmo...', '..olmmymdyddmo..', '.olymyeyyeydymo.', '.oyeyeyeeyeyeyo.'],
    // 火6 赤熱の鎖衣（レア）
    ['................', '................', '..mmm......ddd..', '.ozSzo....ozSzo.', 'ozSzSzmmddzSzSzo', 'ozzSzSzSSzSzSzzo', '.oozSzSzzSzSzoo.', '...ozSzSSzSzo...',
      '...oSzSzzSzSo...', '...ozSeSSeSzo...', '...oSeSzzSeSo...', '...ozezyyzezo...', '...oeyezzeyeo...', '...oyeyeeyeyo...', '...y.e.yy.e.y...', '................'],
    // 火7 溶岩の鎧（エピック）
    ['................', '.TTT........TTT.', 'TtttT.TTTT.TtttT', 'TtetTTttttTTtetT', 'TteetTteetTteetT', 'TTtetTeyyeTtetTT', '.TTTTteyyetTTTT.', '...TttyeeyttT...',
      '...TteyttyetT...', '...TtyetteytT...', '...TteyttyetT...', '...TTteyyetTT...', '..TtTtteettTtT..', '..TtttTttTtttT..', '..TTTTTTTTTTTT..', '................'],
    // 火8 炎肩の鎧（エピック）
    ['.m............d.', '.mm..m....d..dd.', 'mmem.m....d.dedd', 'meyemmooooddeyed', 'meyyeoolmooeyyed', 'omeemolmdmodeedo', '.ooooolmdmooooo.', '...olmmmdddmo...',
      '...olmmmdddmo...', '...olmyyyydmo...', '...olmmmdddmo...', '....olmmddmo....', '....olmmddmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 火9 火竜の鱗鎧（エピック）
    ['................', 'l..............m', 'ml..l......m..md', 'mml.ml....md.mdd', 'ommmmmoooodddddo', 'omlmlmolmodmdmdo', '.oooomdmdddoooo.', '...olmlyymdmo...',
      '...omdywwyddo...', '...olmlyymdmo...', '...omdmdddddo...', '...olmlmdmdmo...', '...omdmdddddo...', '..oolmlmdmdmoo..', '..oooooooooooo..', '................'],
    // 火10 太陽の鎧（レジェンダリー）
    ['y..y........y..y', '.y.y.y....y.y.y.', '.yyyyy....yyyyy.', 'yyeeyy.YY.yyeeyy', 'yeeeeyoyyoyeeeey', '.yyyyoolmooyyyy.', '..oooolmdmoooo..', '...olmyyyydmo...',
      '...olyeeeeymo...', '...olyewweymo...', '...olyeeeeymo...', '...olmyyyydmo...', '...oYYYYYYYYo...', '..oollmmddmmoo..', '..yyyyyyyyyyyy..', '................'],
    // 火11 噴火の鎧（レジェンダリー）
    ['..y..........y..', '.yey........yey.', '..e..........e..', '.TeeT..yy..TeeT.', '.TyeT..YY..TeyT.', 'TtyetT.yy.TteytT', 'TtteytTyyTtyettT', 'TTTTTToyyoTTTTTT',
      '...olmyeeydmo...', '...olmeyyedmo...', '...olyyeeyymo...', '...oYYYYYYYYo...', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 火12 炎帝のマント（レジェンダリー）
    ['................', '....y.y..y.y....', '....yyyyyyyy....', '.ooyYoyyyyoYyoo.', 'ommyoolmdmooyddo', 'omdyolmmddmoyddo', 'omddoyyyyyyodddo', 'omdd.olmdmo.dddo',
      'omdd.olyymo.dddo', 'omddooyyyyoodddo', 'omdd.olmdmo.dddo', 'emdd.olmdmo.ddde', 'yemdoyyyyyyoddey', 'eyem.oooooo.deye', '.yey........yey.', '..y..........y..'],
    // 火13 竜王の鎧（ユニーク）
    ['w..............w', 'sw............ws', 'zsw...y..y...wsz', '.zsw.yyyyyy.wsz.', 'ooosoYyyyyYosooo', 'ollmsoooooosdmmo', 'olmmmollmmodddmo', 'ommmdolmdmoddddo',
      '.ooooomyydooooo.', '..yolmykkydmoy..', '...olmmyyddmo...', '...oyyyyyyyyo...', '..oolmmmdddmoo..', '.oyolmmmdddmoyo.', '.oooooooooooooo.', '................'],
    // 火14 不死鳥の神衣（ユニーク）
    ['m..............d', 'em...m....d...de', 'yem.mem..ded.dey', 'yyemeyemdeyedeyy', 'eyyeyyeooeyyeyye', '.eyyyyolmoyyyye.', 'mmeyyeolmoeyyedd', 'emmeeolmdmoeedde',
      'yemooolmdmooodey', '.yemolmyydmodey.', '..y.olywwymo.y..', '....olmyydmo....', '...oyyyyyyyyo...', '..oemmeooeddeo..', '.oeyoeyooyeoyeo.', '.y.e.y.ee.y.e.y.'],
    // 火15 業火の覇鎧（ユニーク）
    ['......meed......', '.m..mmeyyedd..d.', '.mmmeey..yeeddd.', 'mmeey......yeedd', '.mey.y.yy.y.yed.', 'mmey.yyyyyy.yedd', 'meyooYwyywYooyed', 'meolmoyyyyodmoed',
      'meommdolmodddoed', '.eoooolmdmooooe.', '.m.olmyyyydmo.d.', '...olmywwydmo...', '...olmyyyydmo...', '..oyyyyyyyyyyo..', '.oollmmmdddmmoo.', '.oooooooooooooo.'],
  ],
  water: [
    // 水1 水兵の服（コモン）
    ['................', '................', '..oooo....oooo..', '.olmwwo..owwdmo.', 'olmmmwwoowwdddmo', 'olmommwwwwddodmo', 'olmoolmwwdmoodmo', 'olmoolmmddmoodmo',
      '.oo.olmmddmo.oo.', '....olmmddmo....', '....olmmddmo....', '....olmmddmo....', '...ollmmddmmo...', '...owwwwwwwwo...', '...oooooooooo...', '................'],
    // 水2 漁師の胴着（コモン）
    ['................', '................', '..oo........oo..', '.olmo......odmo.', '.olmmo.oo.oddmo.', '.olmmmomdodddmo.', '..olmmmmddddmo..', '..owlwlwwmwmwo..',
      '..olwlwlmwmwmo..', '..olmmmmddddmo..', '..olmmmmddddmo..', '..onnnnnnnnnno..', '..olmmmmddddmo..', '..oooooooooooo..', '................', '................'],
    // 水3 雨よけの外套（コモン）
    ['................', '................', '......oooo......', '.....ollmmo.....', '.....olmdmo.....', '....ollmdmmo....', '....olmmddmo....', '...owwwwwwwwo...',
      '...olmmmdddmo...', '..ollmmmdddmmo..', '..olmmmmddddmo..', '.owwwwwwwwwwwwo.', '.olmmmmmdddddmo.', 'ollmmmmmdddddmmo', 'oooooooooooooooo', 'c..c..c..c..c..c'],
    // 水4 鱗の胸当て（レア）
    ['................', '................', '..ooo......ooo..', '.ollmo....odmmo.', '.olmmmoooodddmo.', '.oimimimdididio.', '..omomomdododo..', '..oimimiididio..',
      '..oomomoododoo..', '...oimimdidio...', '...oomomdodoo...', '...omimiidido...', '..oomomoododoo..', '..ollmmmdddmmo..', '..oooooooooooo..', '................'],
    // 水5 波のローブ（レア）
    ['................', '................', '....ooo..ooo....', '...olmmooddmo...', '..olmmmmddddmo..', '.olmmmmmdddddmo.', 'olmmmmmmddddddmo', 'olmoolmmddmoodmo',
      'olo.olmmddmo.omo', '.o..obbbbbbo..o.', '...ollmmddmmo...', '...olmmmdddmo...', '..ollmmmdddmmo..', '..owwmmwwddwwo..', '.owmmwwmdwwddwo.', '.owwwwwwwwwwwwo.'],
    // 水6 貝殻の胸当て（レア）
    ['................', '................', '.oo..oo..oo..oo.', 'oiioiiloomiioiio', 'olmdlmmlmddmddmo', 'olmdlmdlmddmddmo', 'olmmdlmdddmdddmo', '.olmdlmdddmddmo.',
      '.olmmdlddmdddmo.', '..olmdlmdmddmo..', '..olmmdmddddmo..', '...olmdmdddmo...', '...oolmmddmoo...', '....olmmddmo....', '....oyyyyyyo....', '................'],
    // 水7 氷柱の鎧（エピック）
    ['.i............i.', '.i..i......i..i.', 'iwi.i......i.iwi', 'iwi.wi.ii.iw.iwi', 'iwiiwi.ii.iwiiwi', 'iwwiwiiooiiwiwwi', '.iiiiiolmoiiiii.', '...oolmmddmoo...',
      '...olmmiiddmo...', '...olmiwwidmo...', '...olmmiiddmo...', '....olmmddmo....', '....olmmddmo....', '...oillmdmmio...', '...oooooooooo...', '................'],
    // 水8 珊瑚の鎧（エピック）
    ['r..r........r..r', 'r.rr.r....r.rr.r', 'rrr..r....r..rrr', '.rr.rr....rr.rr.', '.Rrrr.oooo.rrrR.', 'ooRroolmdmoorRoo', 'olmmmolmdmodddmo', '.oooolmwwdmoooo.',
      '...olmmmdddmo...', '...olmmwwddmo...', '...olmmmdddmo...', '....olmmddmo....', '....olmwwdmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 水9 深海の鎧（エピック）
    ['................', '.cc..........cc.', 'cwwcb......bcwwc', '.cc..b....b..cc.', '.oo..b.oo.b..oo.', 'obbo.boooob.obbo', 'obcboobbbboobcbo', '.ooooobbbbooooo.',
      '...obbbccbbbo...', '...obcbbbbcbo...', '...obbbbbbbbo...', '....obcbbcbo....', '....obbbbbbo....', '...oobbbbbboo...', '...oooooooooo...', '................'],
    // 水10 海神の鎧（レジェンダリー）
    ['................', 'l..............m', 'll.l........m.mm', 'mlmll..yy..mmdmd', 'mmlmlmyyyydmdmdd', 'ommmmoYyyYoddddo', '.ooooolyymooooo.', '...olymyydymo...',
      '...olyyyyyymo...', '...olmmyyddmo...', '...olmmyyddmo...', '...oyyyyyyyyo...', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 水11 氷華の鎧（レジェンダリー）
    ['..i..i.ii.i..i..', 'i.iw.iwiiwi.wi.i', 'wi.iwiwiiwiwi.iw', '.wi.iwiwwiwi.iw.', '..wiiiwwwwiiiw..', '.oooiwyyyywiooo.', 'olllmoyccyodmmmo', 'olmmmolmdmodddmo',
      '.oooolmmddmoooo.', '...olmmiiddmo...', '...olmiwwidmo...', '...oyyyyyyyyo...', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 水12 大波のマント（レジェンダリー）
    ['.ww..........ww.', 'wllww......wwmmw', 'wlmlw..yy..wmdmw', '.wwmlwyyyywmdww.', '..omlooyyoomdo..', '.olmmolmdmoddmo.', 'olmmoolmdmooddmo', 'olmm.olccmo.ddmo',
      'olmm.olmdmo.ddmo', 'olmmoyyyyyyoddmo', 'wlmm.olmdmo.ddmw', 'wwlm.olmdmo.dmww', 'lwwlooyyyyoomwwm', 'wlwwm.oooo.dwwmw', '.wlww......wwmw.', '..ww........ww..'],
    // 水13 海竜の鎧（ユニーク）
    ['l...l......m...m', 'ml..ml....md..md', 'mml.mml..mdd.mdd', 'mmmlmmmyydddmddd', 'ommmmmoyyodddddo', '.ommmooYYoodddo.', 'l.oooolyymoooo.m', 'ml.olmyyyydmo.md',
      'mmloliwyywimomdd', 'ommolmyyyydmoddo', '.oo.olmmddmo.oo.', '....oyyyyyyo....', '...oollmdmmoo...', '..olmolmdmodmo..', '..oooooooooooo..', '................'],
    // 水14 竜宮の神鎧（ユニーク）
    ['................', '.w...y.yy.y...w.', 'wiw..yyyyyy..wiw', '.w.ooyryyryoo.w.', '.oollooyyoommoo.', 'olllmmolmoddmmmo', 'olomomolmododomo', '.ooooolmdmooooo.',
      '...olmywwydmo...', '...olmmyyddmo...', '....oyyyyyyo....', '....olimdimo....', '....oimlmdio....', '..ooolmiidmooo..', '.olmmoliimoddmo.', 'olmmo.oooo.oddmo'],
    // 水15 絶対零度の鎧（ユニーク）
    ['i..............i', 'wi...i....i...iw', 'iwi.iw....wi.iwi', '.iwiiwi..iwiiwi.', '..iwwiwiiwiwwi..', 'i..iwwiooiwwi..i', 'wiiiiwolmowiiiiw', 'iwwwwwolmowwwwwi',
      '.iiiioliimoiiii.', '...oliwccwimo...', '...oliiwwiimo...', '....oyyyyyyo....', '....oliiiimo....', '...oiilmdmiio...', '...oooooooooo...', '................'],
  ],
  thunder: [
    // 雷1 祭りの法被（コモン）
    ['................', '................', '..oooo....oooo..', '.ollmSo..oSdmmo.', 'olmmmmSooSddddmo', 'olmmmmSkkSddddmo', 'ollmlmSkkSdmdmmo', '.ooolmSkkSdmooo.',
      '...olmSkkSdmo...', '...olmSkkSdmo...', '...ozzzzzzzzo...', '...olmSkkSdmo...', '...olmSkkSdmo...', '...oooooooooo...', '................', '................'],
    // 雷2 鋲の革胴着（コモン）
    ['................', '................', '..NN........NN..', '.NnnN......NnnN.', '.NnnnN.NN.NnnnN.', '.NnmnnNnnNnndnN.', '..NnnmnnnndnnN..', '..NmnnnmdnnndN..',
      '..NnnmnnnndnnN..', '..NmnnnmdnnndN..', '..NnnmnnnndnnN..', '..NYYYYyyYYYYN..', '..NnmnnnnnndnN..', '..NNNNNNNNNNNN..', '................', '................'],
    // 雷3 雲の外套（コモン）
    ['................', '................', '...SSS....SSS...', '..SsssSSSSsssS..', '.SssssSssSssssS.', 'SssssSssssSssssS', 'SsssSssssssSsssS', 'SSsSssssssssSsSS',
      '.SSzSzzsszzSzSS.', '..S.zSSzzSSz.S..', '...m..m..d..d...', '..mm.mm..dd.dd..', '..m..m....d..d..', '................', '................', '................'],
    // 雷4 稲妻の胸当て（レア）
    ['................', '................', '..zzz......zzz..', '.zssSz....zSSSz.', '.zsSSSzzzzzSSSz.', '.zsSSSSSmlSSSSz.', '..zsSSSmlSSSSz..', '..zsSSmlSSSSSz..',
      '..zsSmllllSSSz..', '...zsSSSmlSSz...', '...zsSSmlSSSz...', '...zsSmlSSSSz...', '..zzsSmSSSSSzz..', '..zsSSSSSSSSSz..', '..zzzzzzzzzzzz..', '................'],
    // 雷5 雷雲のローブ（レア）
    ['................', '...SS.SSSS.SS...', '..SssSssssSssS..', '.SssssszzsssssS.', 'SsszSzzoozzSzssS', '.SSzoolmdmoozSS.', '..oolmmmdddmoo..', '.olmolmmddmodmo.',
      'olmo.olmdmo.odmo', '.oo..olmdmo..oo.', '....olmmddmo....', '...ollmmddmmo...', '...olmmmdddmo...', '..ollmmmdddmmo..', '..olmmmmddddmo..', '..oooooooooooo..'],
    // 雷6 コイルの鎧（レア）
    ['.ss..........ss.', 'swws.c....c.swws', '.ss.c......c.ss.', '.zz...zzzz...zz.', '.zz.ozSSSSzo.zz.', 'ollommmmddddommo', 'oYYYYYYYYYYYYYYo', '.olmmmmmdddddmo.',
      '.oYYYYYYYYYYYYo.', '.olmmmmmdddddmo.', '.oYYYYYYYYYYYYo.', '.olmmmmmdddddmo.', '.oYYYYYYYYYYYYo.', '.ozzzzzzzzzzzzo.', '..oooooooooooo..', '................'],
    // 雷7 避雷針の鎧（エピック）
    ['.s............s.', '.s...c....c...s.', '.s..c......c..s.', '.s...c....c...s.', 'zsz.c......c.zsz', 'zsz..oooooo..zsz', 'ollooolmdmooommo', 'olmmoolmdmooddmo',
      '.oooolmmddmoooo.', '...olmmmdddmo...', '...ozzzzzzzzo...', '....olmmddmo....', '....olmmddmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 雷8 プラズマの鎧（エピック）
    ['................', '.occo......occo.', 'ocwwco....ocwwco', 'ocwwco.oo.ocwwco', '.occo.olmo.occo.', '..oc.olmdmo.co..', '...ocolmdmoco...', '...olcmccdcmo...',
      '...olmcwwcdmo...', '...olmcwwcdmo...', '...olmmccddmo...', '....olmmddmo....', '....olmmddmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 雷9 雷鼓の鎧（エピック）
    ['................', '.YYY........YYY.', 'YwwwY......YwwwY', 'YwrwY..oo..YwrwY', 'YwwwY.olmo.YwwwY', '.YYYoolmdmooYYY.', '..ooolmmddmooo..', '...olmYYYYdmo...',
      '...olYwwwwYmo...', '...olYwrrwYmo...', '...olYwwwwYmo...', '....olYYYYmo....', '....olmmddmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 雷10 電磁の鎧（レジェンダリー）
    ['s.c.s......s.c.s', 'sc.cs..yy..sc.cs', 'r...r.yyyy.r...r', 'rr.rroYyyYorr.rr', '.rrrooyyyyoorrr.', '.ooooylyymyoooo.', 'olmmmolyymodddmo', '.oooolmyydmoooo.',
      '...olmmmdddmo...', '...olmyyyydmo...', '...oYYYYYYYYo...', '....olmmddmo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 雷11 雷鳥の鎧（レジェンダリー）
    ['................', 'yyyyyyy..yyyyyyy', 'mlmlmlmyydmdmdmd', 'mlmlmlmoodmdmdmd', 'm.mlmloooomdmd.d', 'm...m.olmo.d...d', '....oolmdmoo....', '...olmmccddmo...',
      '...olmcwwcdmo...', '...olmmccddmo...', '...oyyyyyyyyo...', '....olmmddmo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 雷12 嵐のマント（レジェンダリー）
    ['................', '....yy.yy.yy....', '.SS.yyyyyyyy.SS.', 'SssSoYyyyyYoSssS', 'SsssSolmdmoSsssS', 'SszsSolmdmoSszsS', '.SzSoyyyyyyoSzS.', '.SsS.olccmo.SsS.',
      'SssS.olmdmo.SssS', 'SszSooyyyyooSzsS', '.SzS.olmdmo.SzS.', '.mS..olmdmo..Sd.', 'mm..oyyyyyyo..dd', '.mm..oooooo..dd.', '.m............d.', 'm..............d'],
    // 雷13 雷神の鎧（ユニーク）
    ['....YYYzzYYY....', '....YwY..YwY....', '...zYYY..YYYz...', '.YYY........YYY.', '.YwY..y..y..YwY.', '.YYY.yyyyyy.YYY.', '.z..oYcyycYo..z.', 'YYYollyyyymmoYYY',
      'YwYolmoooodmoYwY', 'YYYooolmdmoooYYY', '...olmmyyddmo...', '...olmywwydmo...', '...olmmyyddmo...', '...oyyyyyyyyo...', '..oooooooooooo..', '................'],
    // 雷14 雷帝の覇鎧（ユニーク）
    ['l.....y..y.....m', 'yl...yyyyyy...my', '.yl..YcyycY..my.', '.yyyl.yyyy.myyy.', '...yyooooooyy...', '..ooyyolmoyyoo..', '.ollmoolmoodmmo.', '.olmmdolmodddmo.',
      '..oooolyymoooo..', '..yolmyccydmoy..', '.yyolmcwwcdmoyy.', 'yy.olmyccydmo.yy', 'y..oYYYYYYYYo..y', '..yyolmmddmoyy..', '..oooooooooooo..', '................'],
    // 雷15 天雷の神鎧（ユニーク）
    ['c..c........c..c', 'wc.c..c..c..c.cw', '.wcc.c....c.ccw.', '..wwcc.yy.ccww..', 'c..wwcyyyycww..c', 'wccwwwoyyowwwccw', '.wwwwoolmoowwww.', 'c..wcolmdmocw..c',
      'wccw.olccmo.wccw', '.ww.olcwwcmo.ww.', '...oyyyyyyyyo...', '....olmmddmo....', '...oolmmddmoo...', '..oyyyyyyyyyyo..', '..oooooooooooo..', '................'],
  ],
  earth: [
    // 土1 麻の服（コモン）
    ['................', '................', '...ooo....ooo...', '.oollmo..odmmoo.', 'olmmmmmoodddddmo', '.oolmmmmddddmoo.', '..olmmmmddddmo..', '..olmmmmddddmo..',
      '..oNTNTNNTNTNo..', '..olmmmmddddmo..', '..olmTTmdTTdmo..', '..olmTTmdTTdmo..', '..olmmmmddddmo..', '..o.oo.oo.oo.o..', '................', '................'],
    // 土2 木板の胴着（コモン）
    ['................', '................', '.NN.NN....NN.NN.', '.NnNnnNNNNnnNnN.', '.NnNnnNnnNnnNnN.', '.NnNnnNnnNnnNnN.', 'tttttttttttttttt', '.NnNnnNnnNnnNnN.',
      '.NnNnnNnnNnnNnN.', '.NnNnnNnnNnnNnN.', 'tttttttttttttttt', '.NnNnnNnnNnnNnN.', '.NnNNnNnnNnNNnN.', '.NN.NnNNNNnN.NN.', '.....NN..NN.....', '................'],
    // 土3 葉っぱの蓑（コモン）
    ['................', '................', '......GGGG......', '.....GggggG.....', '....GggGGggG....', '...GgGggggGgG...', '...gGgGggGgGg...', '..GggGggggGggG..',
      '..GgGgGggGgGgG..', '..g.g.gGGg.g.g..', '.GggGggGGggGggG.', '.GgGgGggggGgGgG.', 'GggGggGggGggGggG', 'g.g.g.g..g.g.g.g', '................', '................'],
    // 土4 石板の胸当て（レア）
    ['................', '................', '..nn........nn..', '..nN........Nn..', '..nN........Nn..', '.TTTTT....TTTTT.', '.TtttTTTTTTtttT.', '.TttTTTttTTTttT.',
      '.TttTttttttTttT.', '.TttTtTTTTtTttT.', '.TttTttttttTttT.', '.TtttTTTTTTtttT.', '.TttttttttttttT.', '.TTTTTTTTTTTTTT.', '................', '................'],
    // 土5 亀甲の鎧（レア）
    ['................', '................', '....NNN..NNN....', '..NNgggNNgggNN..', '.NgGgggGGgggGgN.', '.NgGGGGGGGGGGgN.', 'NgggGggggggGgggN', 'NgggGggggggGgggN',
      'NGGGGGGGGGGGGGGN', 'NgGgggGggGgggGgN', 'NgGgggGggGgggGgN', '.NGGGGGGGGGGGGN.', '.NggGggggggGggN.', '..NNGggggggGNN..', '....NNNNNNNN....', '................'],
    // 土6 骨の鎧（レア）
    ['................', '.ss..........ss.', 'swws..ssss..swws', 'swwsssswwsssswws', '.ss...swws...ss.', '..ssssswwsssss..', '.s....swws....s.', '.sssssswwssssss.',
      '......swws......', '..ssssswwsssss..', '..s...swws...s..', '...sssswwssss...', '......swws......', '....sswwwwss....', '.....ssssss.....', '................'],
    // 土7 翠晶の鎧（エピック）
    ['................', 'GG............GG', 'GwgG........GgwG', 'GggwG.GGGG.GwggG', '.GgggGgwwgGgggG.', '..GggGggggGggG..', '.ooGGoGGGGoGGoo.', 'olmmoolmdmooddmo',
      '.oooolmggdmoooo.', '...olmgwwgdmo...', '...olmggggdmo...', '....olmmddmo....', '....olmmddmo....', '...oGGGGGGGGo...', '...oooooooooo...', '................'],
    // 土8 砂岩の鎧（エピック）
    ['................', '.ooooo....ooooo.', 'olllllo..ommmmmo', 'ommmmmoooodddddo', 'odddddolmodddddo', 'olllloomdoommmmo', '.ooooolyymooooo.', '...olmyccydmo...',
      '...olyyccyymo...', '...ommmyydddo...', '...olllmdmmmo...', '....omdddddo....', '....olllmmmo....', '...oommmdddoo...', '...oooooooooo...', '................'],
    // 土9 晶洞の鎧（エピック）
    ['................', '................', '.TTT..TTTT..TTT.', 'TtttTTttttTTtttT', 'TttTTttTTttTTttT', '.TTttTTppTTttTT.', '..TtTpcppcpTtT..', '..TtTcwppwcTtT..',
      '..TtTpcwwcpTtT..', '..TtTcpccpcTtT..', '..TttTppppTttT..', '...TttTTTTttT...', '...TttttttttT...', '..TTttttttttTT..', '..TTTTTTTTTTTT..', '................'],
    // 土10 琥珀の鎧（レジェンダリー）
    ['................', '................', 'YYYY........YYYY', 'YywyY..YY..YywyY', 'YyeeYYYyyYYYeeyY', 'YYeeYyyyyyyYeeYY', '..YYYyyyyyyYYY..', '...YyyywwyyyY...',
      '...YyyweewyyY...', '...YyyeeeeyyY...', '...YyyyeeyyyY...', '....YyyyyyyY....', '....YYYYYYYY....', '...YyyeeeeyyY...', '...YYYYYYYYYY...', '................'],
    // 土11 山岳の鎧（レジェンダリー）
    ['..w..........w..', '.www........www.', '.wtww......wwtw.', 'wtttww.yy.wwtttw', 'ttTtttwYYwtttTtt', 'tTTttTtyytTttTTt', 'TTTTTTTooTTTTTTT', '...olmmggddmo...',
      '...olmgGGgdmo...', '...olgGggGgmo...', '...oyyyyyyyyo...', '....olmmddmo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 土12 森の王の鎧（レジェンダリー）
    ['s..s........s..s', 's..s.s....s.s..s', 'ss.s.s....s.s.ss', '.sssss....sssss.', '...ss..yy..ss...', '..gSsgyyyygsSg..', '.gGggGoyyoGggGg.', 'gGggGgolmogGggGg',
      '.gGgGolmdmoGgGg.', '..g.olmyydmo.g..', '...olmyggydmo...', '...olmmyyddmo...', '...oyyyyyyyyo...', '..ogGgmmddgGgo..', '..oooooooooooo..', '................'],
    // 土13 巨人の岩鎧（ユニーク）
    ['.TTTT......TTTT.', 'TttttT....TttttT', 'TtgtttT..TtttgtT', 'TtttTtT..TtTtttT', 'TttTtttTTtttTttT', 'TtttttTttTtttttT', 'TTttTTttttTTttTT', '.TTTTtteettTTTT.',
      '...TtteyyettT...', '...TtteyyettT...', '...TTtteettTT...', '..TtTTttttTTtT..', '.TttTtTttTtTttT.', '.TtttTttttTtttT.', '.TTTTTTTTTTTTTT.', '................'],
    // 土14 世界樹の神鎧（ユニーク）
    ['..gggg....gggg..', '.ggGggg..gggGgg.', 'ggygGggggggGgygg', 'gGgggGggggGgggGg', 'gggGgggGGgggGggg', '.GgggNGggGNgggG.', '..GGNnNNNNnNGG..', '...NNnNnnNnNN...',
      '....NnnNNnnN....', '....NnyyyynN....', '....NnnNNnnN....', '....NnNnnNnN....', '...NNnNnnNnNN...', '.NNnNNnnnnNNnNN.', 'NN.NN.NnnN.NN.NN', 'N..N...NN...N..N'],
    // 土15 大地の覇鎧（ユニーク）
    ['.g...G.yy.G...g.', '.gG.Gg.yy.gG.Gg.', 'GgG.GgyyyygG.GgG', 'GggGGgYyyYgGGggG', 'yyyyyGgoogGyyyyy', 'YtttyyoYYoyytttY', 'yyyyytoyyotyyyyy', 'YttttyolmoyttttY',
      'yyyyyolggmoyyyyy', '...yolgwwgmoy...', '...olmggggdmo...', '...oyyyyyyyyo...', '..oolmmmdddmoo..', '.oyyyyyyyyyyyyo.', '.oooooooooooooo.', '................'],
  ],
  light: [
    // 光1 白の貫頭衣（コモン）
    ['................', '................', '...SS......SS...', '...SwS....SwS...', '...SwwSSSSwwS...', '...SwwwwwwwwS...', '...SwwwwwwwwS...', '...SwwwwwwwwS...',
      '..YYYYYYYYYYYY..', '...SwwwYYwwwS...', '...SwwwYYwwwS...', '...SwwwwwwwwS...', '...SwwwwwwwwS...', '...Swww..wwwS...', '...SSS....SSS...', '................'],
    // 光2 見習いの法衣（コモン）
    ['................', '................', '....ooo..ooo....', '...ollmoodmmo...', '..ollmYmdYdmmo..', '.ollmmYmdYddmmo.', 'ollmmmYmdYdddmmo', 'olmoomYmdYdoodmo',
      '.oo.omYmdYdo.oo.', '....omYmdYdo....', '...olmYmdYdmo...', '...olmmmdddmo...', '..ollmmmdddmmo..', '..olmmmmddddmo..', '.ollmmmmddddmmo.', '.oooooooooooooo.'],
    // 光3 巡礼の外套（コモン）
    ['.....oooooo.....', '....olllmmmo....', '...olmkkkkdmo...', '...olmkkkkdmo...', '...oolmkkdmoo...', '..olloooooommo..', '..olmmmyydddmo..', '.ollmmmmddddmmo.',
      '.olmmmmmdddddmo.', '.olmmmmmdddddmo.', 'ollmmmmmdddddmmo', 'olmmmmmmddddddmo', 'olmmmmmmddddddmo', 'olmmmmmmddddddmo', 'oooooooooooooooo', '................'],
    // 光4 聖印の胸当て（レア）
    ['................', '................', '..ooo......ooo..', '.ollmo....odmmo.', '.olmmmoooodddmo.', '.ollmmmYYdddmmo.', '..olmmmYYdddmo..', '..olmYYYYYYdmo..',
      '..olmmmYYdddmo..', '...olmmYYddmo...', '...olmmYYddmo...', '...olmmmdddmo...', '..oollmmddmmoo..', '..olmmmmddddmo..', '..oooooooooooo..', '................'],
    // 光5 星のローブ（レア）
    ['................', '.......yy.......', '......yyyy......', 'yyy..yyyyyy..yyy', '.yyyyyyYYyyyyyy.', '..yyyyYwwYyyyy..', '..yyyyyYYyyyyy..', '.yyyoyyyyyyoyyy.',
      'yy.obbbyybbbo.yy', 'y.obbbbbbbbbbo.y', '..obbwbbbbwbbo..', '.obbbbbbbbbbbbo.', '.obbbbybbybbbbo.', 'obbbbbbbbbbbbbbo', 'obbwbbbbbbbbwbbo', 'llllllllmmmmmmmm'],
    // 光6 三日月の鎧（レア）
    ['................', 'w..............w', 'wl............mw', 'wll..........mmw', '.wll........mmw.', '.wwlllllmmmmmww.', '..wwwwwwwwwwww..', '...oooooooooo...',
      '...olmmmdddmo...', '...olmmmdddmo...', '...olmmYYddmo...', '....olmmddmo....', '....olmmddmo....', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 光7 羽衣の鎧（エピック）
    ['................', '................', '...www....www...', '.wwlwlwwwwmwmww.', 'wlwlwlwlmwmwmwmw', 'wlwwlwwlmwwmwwmw', 'w.wlw.woow.wmw.w', '..w.wolmdmow.w..',
      '...oolmmddmoo...', '...olmmyyddmo...', '...olmywwydmo...', '....olmyydmo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 光8 光輪の鎧（エピック）
    ['....yyyyyyyy....', '...y........y...', '....yyyyyyyy....', '................', '..oo..oooo..oo..', '.olloollmmoommo.', 'olmmmolmdmodddmo', 'ommmdolmdmoddddo',
      '.oooolmmddmoooo.', '...olmyyyydmo...', '...olmywwydmo...', '....olyyyymo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 光9 聖騎士の鎧（エピック）
    ['................', '.yyy........yyy.', 'yllly.yyyy.ymmmy', 'ylmmmyYyyYydddmy', 'ylmmmyoyyoydddmy', '.yyyyollmmoyyyy.', '...oolmbbdmoo...', '...olmbbbbdmo...',
      '...olmbyybdmo...', '...olbyyyybmo...', '...olmbyybdmo...', '....oyyyyyyo....', '....olbbbbmo....', '...olmbbbbdmo...', '...oooybbyooo...', '......bbbb......'],
    // 光10 天使の鎧（レジェンダリー）
    ['w..............w', 'ww............ww', 'wlw..w....w..wmw', 'wllw.ww..ww.wmmw', 'wlllwwlwwmwwmmmw', '.wllwlwoowmwmmw.', '.wlllwoooowmmmw.', '..wllwolmowmmw..',
      '..wwwoolmoowww..', '...w.olyymo.w...', '...olmywwydmo...', '...olmmyyddmo...', '...oyyyyyyyyo...', '...ollmmddmmo...', '...oooooooooo...', '................'],
    // 光11 虹の鎧（レジェンダリー）
    ['...rrrrrrrrrr...', '.rreeeeeeeeeerr.', 'rreeyyyyyyyyeerr', 'reeyyggggggyyeer', 'reyyg......gyyer', 'reygoo.oo.oogyer', 'reygololmomogyer', '.ooooolmdmooooo.',
      '...olmmwwddmo...', '...olmwwwwdmo...', '...olmmwwddmo...', '....oyyyyyyo....', '....olmmddmo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 光12 星の王鎧（レジェンダリー）
    ['..y..........y..', '..y..........y..', '.yyy...yy...yyy.', 'yywyyyYyyYyyywyy', '.yyy.oyyyyo.yyy.', '..y.oollmmoo.y..', '..yoolmmddmooy..', '...olmmYYddmo...',
      '...olmYYYYdmo...', '...olYYwwYYmo...', '...olmYYYYdmo...', '...olmmYYddmo...', '....oyyyyyyo....', '...oolmmddmoo...', '...oooooooooo...', '................'],
    // 光13 熾天使の鎧（ユニーク）
    ['w...w......w...w', 'ww..ww....ww..ww', 'wlw.wlw..wmw.wmw', '.wlwwlwyywmwwmw.', '..wllwyyyywmmw..', 'wwwwlwoyyowmwwww', 'wlllwoolmoowmmmw', '.wwwwolmdmowwww.',
      '..wlwolyymowmw..', '.wllwoywwyowmmw.', 'wllw.olyymo.wmmw', 'wlw.oyyyyyyo.wmw', 'ww..olmmddmo..ww', 'w..oyyyyyyyyo..w', '...oooooooooo...', '................'],
    // 光14 天帝の覇鎧（ユニーク）
    ['y...y..yy..y...y', '.y..y.yyyy.y..y.', '..y.yyyyyyyy.y..', '...yyyYYYYyyy...', 'yyyyyYwwwwYyyyyy', '...yyyYYYYyyy...', '..yoooyyyyoooy..', '.yollmoooodmmoy.',
      'y.olmmolmoddmo.y', '..oooolyymoooo..', '...olmyccydmo...', '...olmyyyydmo...', '...oYYYYYYYYo...', '..yyolmmddmoyy..', '..oooooooooooo..', '................'],
    // 光15 月と星の神衣（ユニーク）
    ['....wwww........', '..wwll......w...', '.wll.......www..', '.wl.........w...', 'wll...yyyy......', 'wl...oyYYyo..w..', 'wl..ollyyllo....', 'wll.olmmmmdo..w.',
      'wll.oomyymoo.www', '.wll.olywdo...w.', '.wlllolyydo.....', '..wwlloyyoo.w...', '....wwlmmdo.....', '....oyyyyyyo....', '....oooooooo....', '................'],
  ],
  dark: [
    // 闇1 黒布の服（コモン）
    ['................', '................', '..oooo....oooo..', '.omddmo..oddddo.', 'omdddddooddddddo', 'omdoomdddddooddo', '.oo.omdddddo.oo.', '....omdkkddo....',
      '....omdddddo....', '....ovvvvvvo....', '....omdddddo....', '...omdddddddo...', '...omkddddkdo...', '...omdoddoddo...', '...o.o.oo.o.o...', '................'],
    // 闇2 盗賊の胴着（コモン）
    ['................', '................', '..oo........oo..', '..omo......odo..', '..omdo.oo.oddo..', '..ondmoddoddno..', '..omnddddddndo..', '..omdnddddnddo..',
      '..omddnddndddo..', '..omdddssddddo..', '..omddnddndddo..', '..omdnddddnddo..', '..omnddddddndo..', '..oooooooooooo..', '................', '................'],
    // 闇3 呪いの包帯（コモン）
    ['................', '..Ss........sS..', '..sS........Ss..', '...SSSSSSSSSS...', '..SsssSSSSsssS..', '..SSSssssssSSS..', '..sssSSSSSSsss..', '..SSssssssssSS..',
      's.SssSSssSSssS.s', '.sSSSssssssSSSs.', '..sssSSppSSsss..', '..SSsspvvpssSS..', '..SssSSppSSssS..', '..SSSSssssSSSS..', '................', '................'],
    // 闇4 髑髏の胸当て（レア）
    ['................', '................', '..ooo......ooo..', '.omddo....odddo.', '.omdddooooddddo.', '.omddwwwwwwdddo.', '..omwwwwwwwwdo..', '..omwkkwwkkwdo..',
      '..omwwwkkwwwdo..', '...omwwwwwwdo...', '...omkwkkwkdo...', '...omdddddddo...', '..oomdddddddoo..', '..omdddddddddo..', '..oooooooooooo..', '................'],
    // 闇5 邪眼のローブ（レア）
    ['......oooo......', '.....omdddo.....', '....omdkkddo....', '....omkkkkdo....', '...oomdkkddoo...', '..omddoooodddo..', '.omddwwwwwwdddo.', 'omddwwrkkrwwdddo',
      'omdodwwwwwwdoddo', '.oo.omdddddo.oo.', '....omdddddo....', '...omdddddddo...', '...omdddddddo...', '..omdoddddoddo..', '..od.omoodo.do..', '..o...o..o...o..'],
    // 闇6 棘の鎧（レア）
    ['................', 's...s......s...s', 's...s..ss..s...s', 'Ss.sS..ss..Ss.sS', 'SsoSsooSSoosSosS', 'omdmddoddodddddo', 'oddddoddddoddddo', '.oooomdddddoooo.',
      '.s.omdddddddo.s.', '..somdddddddos..', '...omddssdddo...', '....omdddddo....', '....omdddddo....', '...oomdddddoo...', '...oooooooooo...', '................'],
    // 闇7 影の鎧（エピック）
    ['.v...d....d...v.', 'd..v........v..d', '.d.d..v..v..d.d.', 'vdd.d......d.ddv', 'dmdddv.oo.vddddd', 'mmdmddoddodddddd', 'dmmmdoddddoddddd', '.ddddoddddodddd.',
      '...omwddddwdo...', '...omdddddddo...', '...omdddddddo...', '....omdddddo....', '...dodd..ddod...', '..d.od.dd.do.d..', '.v..d.d..d.d..v.', '....v......v....'],
    // 闇8 血の鎧（エピック）
    ['................', '................', '.rrr..oooo..rrr.', 'rrrrroomdoorrrrr', 'rRrrRomdddoRrrRr', 'rRRrRodrrdoRrRRr', '.R.RRodrrdoRR.R.', '.r..omdrrddo..r.',
      '....odrrrrdo....', '.r..odrrrrdo..r.', '....odrRRrdo....', '....omdrrddo....', '...oomdrrddoo...', '...orRrRRrRro...', '...r.R.rr.R.r...', '.....r....r.....'],
    // 闇9 骸骨の鎧（エピック）
    ['................', '.www........www.', 'wwwww......wwwww', 'wkwkw..oo..wkwkw', 'wwwww.omdo.wwwww', '.wkw.omdddo.wkw.', '..oooodwwdoooo..', '...omdswwsddo...',
      '...odsswwssdo...', '...omdswwsddo...', '...odsswwssdo...', '....odswwsdo....', '....oddwwddo....', '...oomdddddoo...', '...oooooooooo...', '................'],
    // 闇10 吸血鬼の外套（レジェンダリー）
    ['................', '.m............d.', '.mm..........dd.', '.mrm........drd.', '.mrrm..oo..drrd.', '.mdrrmowwodrrdd.', 'omddrRowwoRrdddo', 'omddrRoddoRrdddo',
      'omddrRoyyoRrdddo', 'omddrRoddoRrdddo', 'omddrRoddoRrdddo', 'omddrRooooRrdddo', 'omddrR....Rrdddo', 'omdorR....Rroddo', 'om.odR....Rdo.do', 'o...o......o...o'],
    // 闇11 月蝕の鎧（レジェンダリー）
    ['l..............m', 'll............mm', 'mll..........mmd', 'mml..........mdd', '.mmll..oo..mmdd.', '..mmmooddooddd..', '...ooowwwwooo...', '...odwkkkkwdo...',
      '...odlkkkkmdo...', '...odlkkkkmdo...', '...odwkkkkwdo...', '....odllmmdo....', '....oddddddo....', '...oyyyyyyyyo...', '...oooooooooo...', '................'],
    // 闇12 いばらの鎧（レジェンダリー）
    ['..G.G......G.G..', '.G..GG....GG..G.', 'GG...G....G...GG', '.Grr.G.oo.G.rrG.', '.rRrrGoddoGrrRr.', '.rrRroddddorRrr.', '..rrooddddoorr..', '..G.omdGGddo.G..',
      '.GG.odGddGdo.GG.', '..G.oGddddGo.G..', '...GGdrrrrdGG...', '....odrRRrdo....', '....omdrrddo....', '...oomdddddoo...', '...oooooooooo...', '................'],
    // 闇13 魔王の鎧（ユニーク）
    ['...ss......ss...', '.sSS........SSs.', 'sSS....rr....SSs', 'sS....oooo....Ss', 'sSS..omdddo..SSs', '.sSSoomdddooSSs.', '.oooodwwwwdoooo.', 'omdddwkwwkwddddo',
      'omddowwwwwwodddo', '.ooo.dwkkwd.ooo.', '...omdrrrrddo...', '...omddrrdddo...', '..oomdddddddoo..', '.omdoddddddoddo.', '.oooooooooooooo.', '................'],
    // 闇14 冥竜の鎧（ユニーク）
    ['m..............d', 'mm............dd', 'mdm..m....d..ddd', 'mddm.mm..dd.dddd', 'mdddmmdmdddddddd', 'mdddmddooddddddd', 'mddmdddooddddddd', 'mddmddoooodddddd',
      'md.md.omdo.dd.dd', 'm..m.omrrdo.d..d', '....omdddddo....', '...somrrrrdos...', '...oomdddddoo...', '..soyyyyyyyyos..', '..oooooooooooo..', '................'],
    // 闇15 深淵の覇鎧（ユニーク）
    ['..o....rr....o..', '.om.o.oooo.o.do.', '.omoomoddodoodo.', 'omddmoddddoddddo', 'omwwddooooddwwdo', 'owrkwdoddodwkrwo', 'omwwddoddoddwwdo', '.ooooowrrwooooo.',
      'm..omwrkkrwdo..d', 'md.omdwrrwddo.dd', '.mdoyyyyyyyyodd.', '..oomdddddddoo..', '.mdoomrddrdoodd.', 'md.omdddddddo.dd', 'm..oooooooooo..d', '................'],
  ],
}
